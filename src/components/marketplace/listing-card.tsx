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
      className="group flex h-full flex-col rounded-xl border bg-card p-2.5 shadow-xs transition-all hover:border-foreground/20 hover:shadow-md sm:rounded-2xl sm:p-3.5"
    >
      <div className="mb-2 flex items-start justify-between gap-1.5">
        <div className="min-w-0">
          <h3 className="line-clamp-1 text-xs font-semibold tracking-tight group-hover:text-foreground sm:text-sm">
            {title}
          </h3>
          <p className="flex items-center gap-1 text-[10px] text-muted-foreground sm:text-xs">
            <span className="truncate">{categoryName}</span>
            {postedLabel && (
              <>
                <span>·</span>
                <span className="inline-flex shrink-0 items-center gap-0.5">
                  <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                  {postedLabel}
                </span>
              </>
            )}
          </p>
        </div>
        <Badge variant="secondary" className="shrink-0 rounded-full px-1.5 py-0 text-[9px] sm:px-2 sm:py-0.5 sm:text-[10px]">
          {gameCfg.shortLabel}
        </Badge>
      </div>

      <div className="relative mb-2 aspect-video w-full overflow-hidden rounded-lg bg-muted/60 sm:mb-2.5 sm:rounded-xl">
        {coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverImage.publicUrl}
            alt={title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground">
            <ImageIcon className="h-5 w-5 opacity-40 sm:h-6 sm:w-6" />
            <span className="text-[10px] sm:text-xs">No image</span>
          </div>
        )}
        {(imageCount > 0 || hasVideo) && (
          <div className="absolute bottom-1.5 right-1.5 flex gap-1">
            {imageCount > 0 && (
              <Badge variant="secondary" className="gap-0.5 bg-background/90 px-1.5 py-0 text-[9px] sm:text-[10px]">
                <ImageIcon className="h-2.5 w-2.5" />
                {imageCount}
              </Badge>
            )}
            {hasVideo && (
              <Badge variant="secondary" className="gap-0.5 bg-background/90 px-1.5 py-0 text-[9px] sm:text-[10px]">
                <Video className="h-2.5 w-2.5" />
                <span className="hidden sm:inline">Video</span>
              </Badge>
            )}
          </div>
        )}
      </div>

      <div className="mb-1.5 flex items-center justify-between gap-1.5 text-[10px] sm:mb-2 sm:text-xs">
        <span className="inline-flex min-w-0 items-center gap-1 text-muted-foreground">
          <User className="h-3 w-3 shrink-0" />
          <span className="truncate">{sellerName}</span>
          {sellerIsMidman && (
            <Badge variant="secondary" className="hidden shrink-0 gap-0.5 border border-emerald-500/30 bg-emerald-500/10 px-1 text-[9px] font-medium text-emerald-600 sm:inline-flex dark:text-emerald-400">
              <ShieldCheck className="h-2.5 w-2.5" />Midman
            </Badge>
          )}
          {sellerSoldCount > 0 && (
            <Badge variant="outline" className="hidden shrink-0 px-1 text-[9px] font-medium sm:inline-flex">
              {sellerSoldCount} sold
            </Badge>
          )}
        </span>
        <span className="shrink-0 text-xs font-bold text-foreground sm:text-sm">
          {formatPhpFromCentavos(priceCentavos)}
        </span>
      </div>

      <div className="mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground sm:mb-3 sm:text-xs">
        {skinsCount !== null && (
          <span className="inline-flex items-center gap-0.5">
            <Sparkles className="h-3 w-3" />
            {skinsCount}
          </span>
        )}
        {highestRank && (
          <span className="inline-flex items-center gap-0.5 truncate">
            <Trophy className="h-3 w-3 shrink-0" />
            <span className="truncate">{highestRank}</span>
          </span>
        )}
        {collectorLevel && <span className="hidden truncate sm:inline">{collectorLevel}</span>}
      </div>

      <span className="mt-auto inline-flex h-8 w-full items-center justify-center rounded-lg bg-cta text-[11px] font-semibold text-cta-foreground shadow-xs transition-colors group-hover:bg-cta/85 sm:h-9 sm:rounded-xl sm:text-xs">
        View Listing
      </span>
    </Link>
  );
}
