import Link from "next/link";
import { Clock, ImageIcon, ShieldCheck, Sparkles, Trophy, User, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getGameConfig } from "@/lib/constants/games";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatListingAge } from "@/lib/utils/relative-time";

interface ListingCardMedia {
  id: string;
  mediaType: "IMAGE" | "VIDEO";
  publicUrl: string;
}

export interface ListingCardProps {
  id: string;
  game?: string;
  title: string;
  priceCentavos: number;
  skinsCount: number | null;
  collectorLevel: string | null;
  highestRank: string | null;
  midmanPreference: string | null;
  categoryName: string;
  sellerName: string;
  sellerIsMidman?: boolean;
  sellerSoldCount?: number;
  createdAt?: Date | string;
  media: ListingCardMedia[];
}

export function ListingCard({
  id,
  game,
  title,
  priceCentavos,
  skinsCount,
  collectorLevel,
  highestRank,
  categoryName,
  sellerName,
  sellerIsMidman = false,
  sellerSoldCount = 0,
  createdAt,
  media,
}: ListingCardProps) {
  const gameCfg = getGameConfig(game);
  const postedLabel = createdAt ? formatListingAge(createdAt) : "";
  const coverImage = media.find((m) => m.mediaType === "IMAGE");
  const hasVideo = media.some((m) => m.mediaType === "VIDEO");
  const imageCount = media.filter((m) => m.mediaType === "IMAGE").length;

  return (
    <Link
      href={`/listings/${id}`}
      className="group flex h-full flex-col rounded-2xl border bg-card p-4 shadow-xs transition-all hover:border-foreground/20 hover:shadow-md"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="line-clamp-1 text-base font-semibold tracking-tight group-hover:text-foreground">
            {title}
          </h3>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="truncate">{categoryName}</span>
            {postedLabel && (
              <>
                <span>·</span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {postedLabel}
                </span>
              </>
            )}
          </p>
        </div>
        <Badge variant="secondary" className="shrink-0 rounded-full text-[11px]">
          {gameCfg.shortLabel}
        </Badge>
      </div>

      <div className="relative mb-3 aspect-video w-full overflow-hidden rounded-xl bg-muted/60">
        {coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverImage.publicUrl}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground">
            <ImageIcon className="h-7 w-7 opacity-40" />
            <span className="text-xs">No preview image</span>
          </div>
        )}
        {(imageCount > 0 || hasVideo) && (
          <div className="absolute bottom-2 right-2 flex gap-1.5">
            {imageCount > 0 && (
              <Badge variant="secondary" className="gap-1 bg-background/90 text-[11px]">
                <ImageIcon className="h-3 w-3" />
                {imageCount}
              </Badge>
            )}
            {hasVideo && (
              <Badge variant="secondary" className="gap-1 bg-background/90 text-[11px]">
                <Video className="h-3 w-3" />
                Video
              </Badge>
            )}
          </div>
        )}
      </div>

      <div className="mb-3 flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex min-w-0 items-center gap-1.5 text-muted-foreground">
          <User className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{sellerName}</span>
          {sellerIsMidman && (
            <Badge variant="secondary" className="shrink-0 gap-1 border border-emerald-500/30 bg-emerald-500/10 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3" />Midman
            </Badge>
          )}
          {sellerSoldCount > 0 && (
            <Badge variant="outline" className="shrink-0 text-[10px] font-medium">
              {sellerSoldCount} sold
            </Badge>
          )}
        </span>
        <span className="shrink-0 text-base font-bold text-foreground">
          {formatPhpFromCentavos(priceCentavos)}
        </span>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {skinsCount !== null && (
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            {skinsCount} Skins
          </span>
        )}
        {highestRank && (
          <span className="inline-flex items-center gap-1">
            <Trophy className="h-3.5 w-3.5" />
            {highestRank}
          </span>
        )}
        {collectorLevel && <span className="truncate">{collectorLevel}</span>}
      </div>

      <span className="mt-auto inline-flex h-10 w-full items-center justify-center rounded-xl bg-cta text-sm font-semibold text-cta-foreground shadow-xs transition-colors group-hover:bg-cta/85">
        View Listing
      </span>
    </Link>
  );
}
