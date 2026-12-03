"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Clock, Loader2 } from "lucide-react";
import { updateListingAction } from "@/app/actions/listing";
import { getGameConfig, type GameValue } from "@/lib/constants/games";
import { updateListingSchema, type ListingMediaInput } from "@/lib/validations/listing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListingFields } from "./listing-fields";
import { MediaUploadSection } from "./media-upload-section";
import { useEditListingMedia } from "./use-edit-listing-media";

interface CategoryOption { id: string; slug: string; name: string }

interface InitialListing {
  id: string;
  game: GameValue;
  title: string;
  categoryId: string;
  pricePesos: string;
  skinsCount: string;
  collectorLevel: string;
  highestRank: string;
  description: string;
  media: ListingMediaInput[];
}

export function ListingEditForm({
  userId,
  listing,
  categories,
  remainingMinutes,
}: {
  userId: string;
  listing: InitialListing;
  categories: CategoryOption[];
  remainingMinutes: number;
}) {
  const router = useRouter();
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [categoryId, setCategoryId] = useState(listing.categoryId);
  const [form, setForm] = useState({
    title: listing.title,
    pricePesos: listing.pricePesos,
    skinsCount: listing.skinsCount,
    collectorLevel: listing.collectorLevel,
    highestRank: listing.highestRank,
    description: listing.description,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const media = useEditListingMedia(listing.media);
  const gameCfg = getGameConfig(listing.game);

  function setField<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;

    const parsed = updateListingSchema.safeParse({
      categoryId,
      title: form.title,
      description: form.description,
      pricePesos: form.pricePesos.trim() === "" ? Number.NaN : Number(form.pricePesos),
      skinsCount: form.skinsCount.trim() === "" ? null : Number(form.skinsCount),
      collectorLevel: form.collectorLevel || null,
      highestRank: form.highestRank || null,
      media: media.buildPreviewList(),
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      toast.error(parsed.error.issues[0]?.message ?? "Please check your inputs.");
      return;
    }

    setErrors({});
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const finalMedia = await media.resolveUploadedMedia(userId);
      const result = await updateListingAction(listing.id, { ...parsed.data, media: finalMedia });
      if (result.error) {
        toast.error(result.error);
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }
      toast.success("Listing updated!");
      router.replace(`/listings/${listing.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save changes.");
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CardTitle>Edit {gameCfg.label} Listing</CardTitle>
            <Badge variant="outline" className="gap-1">
              <Clock className="h-3 w-3" />
              {remainingMinutes} min left
            </Badge>
          </div>
          <Link href={`/listings/${listing.id}`}>
            <Button type="button" variant="outline" size="sm" className="gap-1">
              <ArrowLeft className="h-3.5 w-3.5" />
              Cancel
            </Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          <ListingFields
            game={listing.game}
            title={form.title} setTitle={(v) => setField("title", v)}
            categoryId={categoryId} setCategoryId={setCategoryId} categories={categories}
            pricePesos={form.pricePesos} setPricePesos={(v) => setField("pricePesos", v)}
            skinsCount={form.skinsCount} setSkinsCount={(v) => setField("skinsCount", v)}
            collectorLevel={form.collectorLevel} setCollectorLevel={(v) => setField("collectorLevel", v)}
            highestRank={form.highestRank} setHighestRank={(v) => setField("highestRank", v)}
            description={form.description} setDescription={(v) => setField("description", v)}
            errors={errors}
          />
          <MediaUploadSection
            images={media.images} video={media.video}
            onImageSelect={media.handleImageSelect} onVideoSelect={media.handleVideoSelect}
            onRemoveImage={media.removeImage} onRemoveVideo={media.removeVideo}
            onReorderImages={media.reorderImages}
            error={errors.media}
          />
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving Changes...</>) : "Save Changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
