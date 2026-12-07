"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { createListingAction } from "@/app/actions/listing";
import { GAME_CONFIGS, type GameValue } from "@/lib/constants/games";
import { createListingSchema, type ListingMediaInput } from "@/lib/validations/listing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListingMedia } from "./use-listing-media";
import { MediaUploadSection } from "./media-upload-section";
import { ListingFields } from "./listing-fields";
import { buildPreviewMedia, getMediaSignature, uploadMediaFiles } from "./listing-media-upload";

interface CategoryOption { id: string; slug: string; name: string }

const EMPTY_FORM = { title: "", pricePesos: "", skinsCount: "", collectorLevel: "", highestRank: "", description: "" };
const GAME: GameValue = "MOBILE_LEGENDS";

export function ListingForm({ userId, categories }: { userId: string; categories: CategoryOption[] }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [categoryId, setCategoryId] = useState(
    categories.find((c) => c.slug === "mlbb-accounts")?.id ?? categories[0]?.id ?? "",
  );
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const media = useListingMedia();

  // Guards against rapid double-clicks, network retries, and duplicate uploads
  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const uploadedCacheRef = useRef<{ sig: string; media: ListingMediaInput[] } | null>(null);

  function setField<K extends keyof typeof EMPTY_FORM>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetSubmission(clearFields: boolean) {
    submittingRef.current = false;
    setSubmitting(false);
    if (clearFields) {
      setForm(EMPTY_FORM);
      media.resetMedia();
      idempotencyKeyRef.current = crypto.randomUUID();
      uploadedCacheRef.current = null;
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!idempotencyKeyRef.current) idempotencyKeyRef.current = crypto.randomUUID();

    const parsed = createListingSchema.safeParse({
      game: GAME,
      categoryId,
      title: form.title,
      description: form.description,
      pricePesos: form.pricePesos.trim() === "" ? Number.NaN : Number(form.pricePesos),
      skinsCount: form.skinsCount.trim() === "" ? null : Number(form.skinsCount),
      collectorLevel: form.collectorLevel || null,
      highestRank: form.highestRank || null,
      idempotencyKey: idempotencyKeyRef.current,
      media: buildPreviewMedia(media.images, media.video),
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      toast.error(parsed.error.issues[0]?.message ?? "Please check required fields.");
      return;
    }

    setErrors({});
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const sig = getMediaSignature(media.images, media.video);
      const uploadedMedia =
        uploadedCacheRef.current?.sig === sig
          ? uploadedCacheRef.current.media
          : await uploadMediaFiles(userId, media.images, media.video);
      uploadedCacheRef.current = { sig, media: uploadedMedia };

      const result = await createListingAction({ ...parsed.data, media: uploadedMedia });
      if (result.error) { toast.error(result.error); resetSubmission(false); return; }
      toast.success("Listing published!");
      resetSubmission(true);
      router.replace(`/listings/${result.listingId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error. Click Publish again to safely retry.");
      resetSubmission(false);
    }
  }

  const gameCfg = GAME_CONFIGS.MOBILE_LEGENDS;

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>Create {gameCfg.label} Listing</CardTitle>
          <Badge>{gameCfg.shortLabel}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={handleSubmit} className="space-y-6">
          <ListingFields
            game={GAME} title={form.title} setTitle={(v) => setField("title", v)}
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
            {submitting ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Publishing Listing...</>) : "Publish Listing"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
