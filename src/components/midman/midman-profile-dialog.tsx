"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, ExternalLink, Gamepad2, Star, Wallet } from "lucide-react";
import { getGameConfig } from "@/lib/constants/games";
import { summarizePaymentChannels } from "@/lib/constants/payment-brands";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatFeeTierLine } from "@/lib/utils/midman-fee";
import { ChatAvatar } from "@/components/messaging/chat-avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SocialBrandIcon } from "./social-brand-icon";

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
  swapFeeCentavos: number;
  swapWithCashFeeCentavos: number;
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
          <DialogTitle className="text-base">Midman Profile</DialogTitle>
        </DialogHeader>

        {isLoading && <div className="h-56 animate-pulse rounded-lg bg-muted/50" />}
        {isError && <p className="py-8 text-center text-xs text-destructive">Failed to load profile.</p>}

        {data && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <ChatAvatar id={data.userId} name={data.displayName} avatarUrl={data.avatarUrl} />
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                  {data.displayName}<BadgeCheck className="h-4 w-4 text-emerald-500" />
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
                <ul className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
                  {data.feeTiers.map((t) => (<li key={t.id} className="truncate">{formatFeeTierLine(t)}</li>))}
                </ul>
              ) : (<p className="text-muted-foreground">{data.feeDescription}</p>)}
              <div className="flex flex-wrap justify-between gap-2 border-t border-border/60 pt-2 font-mono text-[11px] text-muted-foreground">
                <span>Swap = {formatPhpFromCentavos(data.swapFeeCentavos)}</span>
                <span>Swap+Cash = {formatPhpFromCentavos(data.swapFeeCentavos)} + 50% Buy fee</span>
              </div>
            </div>

            {data.paymentMethods.length > 0 && (
              <div className="space-y-1.5">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Wallet className="h-3.5 w-3.5" />Payment Methods
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {summarizePaymentChannels(data.paymentMethods).map((channel) => (
                    <Badge key={channel} variant="outline" className="justify-center py-1 font-normal">
                      {channel}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 border-t pt-3">
              <p className="font-semibold text-foreground">Social Links</p>
              {data.socials.length === 0 ? (
                <p className="text-muted-foreground">No social links added yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {data.socials.map((s) => (
                    <a
                      key={s.id}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-2.5 py-2 text-xs font-medium text-foreground transition hover:border-cta hover:bg-muted/60"
                    >
                      <SocialBrandIcon platform={s.platform} size="sm" />
                      <span className="truncate">{s.handle || s.platform}</span>
                      <ExternalLink className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" />
                    </a>
                  ))}
                </div>
              )}
            </div>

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
