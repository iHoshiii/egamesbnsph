"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Gamepad2, ShieldCheck, Star, Wallet } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { getGameConfig } from "@/lib/constants/games";
import { ChatAvatar } from "@/components/messaging/chat-avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface MidmanProfileData {
  id: string;
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  ratingAverage: string;
  completedCount: number;
  feeDescription: string;
  supportedGames: string[];
  feeTiers: { id: string; minAmountCentavos: number; maxAmountCentavos: number | null; flatFeeCentavos: number | null; percentBps: number | null }[];
  paymentMethods: { id: string; methodName: string; accountNumberMasked: string }[];
  socials: { id: string; platform: string; handle: string | null; url: string }[];
  reviews: { id: string; rating: number; comment: string; reviewerName: string }[];
}

async function fetchMidmanProfile(id: string): Promise<MidmanProfileData> {
  const res = await fetch(`/api/midmen/${id}`);
  if (!res.ok) throw new Error("Failed to load midman profile.");
  return (await res.json()) as MidmanProfileData;
}

export function MidmanProfileDialog({ midmanId, onOpenChange }: { midmanId: string | null; onOpenChange: (open: boolean) => void }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["midman-profile", midmanId],
    queryFn: () => fetchMidmanProfile(midmanId!),
    enabled: Boolean(midmanId),
    staleTime: 60_000,
  });

  return (
    <Dialog open={Boolean(midmanId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto p-5 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />Midman Profile
          </DialogTitle>
        </DialogHeader>

        {isLoading && <div className="h-56 animate-pulse rounded-lg bg-muted/50" />}
        {isError && <p className="py-8 text-center text-xs text-destructive">Failed to load profile.</p>}

        {data && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <ChatAvatar id={data.userId} name={data.displayName} avatarUrl={data.avatarUrl} />
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  {data.displayName}<ShieldCheck className="h-4 w-4 text-emerald-500" />
                </p>
                <p className="text-muted-foreground">@{data.username}</p>
              </div>
            </div>

            {data.bio && <p className="text-muted-foreground">{data.bio}</p>}

            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1 font-semibold">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{data.ratingAverage}
              </span>
              <span className="text-muted-foreground">{data.completedCount} completed trades</span>
            </div>

            {data.supportedGames.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <Gamepad2 className="h-3.5 w-3.5 text-muted-foreground" />
                {data.supportedGames.map((g) => (
                  <Badge key={g} variant="secondary" className="text-[11px]">{getGameConfig(g).label}</Badge>
                ))}
              </div>
            )}

            <div className="space-y-1.5 rounded-lg border bg-muted/20 p-3">
              <p className="font-semibold text-foreground">Fee Schedule</p>
              {data.feeTiers.length > 0 ? (
                data.feeTiers.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-muted-foreground">
                    <span>
                      {t.maxAmountCentavos === null
                        ? `${formatPhpFromCentavos(t.minAmountCentavos)}+`
                        : `${formatPhpFromCentavos(t.minAmountCentavos)} to ${formatPhpFromCentavos(t.maxAmountCentavos)}`}
                    </span>
                    <span className="font-semibold text-cta">
                      {t.percentBps && t.percentBps > 0 ? `${t.percentBps / 100}%` : formatPhpFromCentavos(t.flatFeeCentavos ?? 0)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground">{data.feeDescription}</p>
              )}
            </div>

            {data.paymentMethods.length > 0 && (
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Wallet className="h-3.5 w-3.5" />Payment Channels
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {data.paymentMethods.map((pm) => (
                    <Badge key={pm.id} variant="outline" className="font-normal">
                      {pm.methodName} ({pm.accountNumberMasked})
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {data.socials.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-semibold text-foreground">Official Socials</p>
                <div className="flex flex-wrap gap-3">
                  {data.socials.map((s) => (
                    <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                      {s.platform}{s.handle ? ` (${s.handle})` : ""}<ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5 border-t pt-3">
              <p className="font-semibold text-foreground">Recent Vouches</p>
              {data.reviews.length === 0 ? (
                <p className="text-muted-foreground">No vouches yet.</p>
              ) : (
                data.reviews.map((rev) => (
                  <div key={rev.id} className="rounded-md border p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{rev.reviewerName}</span>
                      <span className="inline-flex items-center gap-0.5"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{rev.rating}/5</span>
                    </div>
                    <p className="mt-0.5 text-muted-foreground">{rev.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
