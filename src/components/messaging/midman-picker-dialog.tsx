"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Gamepad2, Search, User } from "lucide-react";
import { getGameConfig } from "@/lib/constants/games";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { calculateTransactionFeeCentavos, formatTransactionTypeLabel, type TransactionTypeValue } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MidmanProfileDialog } from "@/components/midman/midman-profile-dialog";
import type { VerifiedMidmanOption } from "./choose-midman-dialog";

const PAGE_SIZE = 5;

interface MidmanPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  midmen: VerifiedMidmanOption[];
  selectedId: string;
  excludedMidmanId?: string;
  transactionType: TransactionTypeValue;
  priceCentavos: number;
  onSelect: (midmanId: string) => void;
}

export function MidmanPickerDialog({
  open, onOpenChange, midmen, selectedId, excludedMidmanId, transactionType, priceCentavos, onSelect,
}: MidmanPickerDialogProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [profileMidmanId, setProfileMidmanId] = useState<string | null>(null);
  const query = search.trim().toLowerCase();
  const availableMidmen = midmen.filter((mm) => mm.availabilityStatus === "AVAILABLE");
  const filtered = availableMidmen.filter((mm) => {
    if (!query) return true;
    const matchesName = mm.displayName.toLowerCase().includes(query);
    const matchesGame = (mm.supportedGames ?? []).some((g) => {
      const cfg = getGameConfig(g);
      return cfg.label.toLowerCase().includes(query) || cfg.shortLabel.toLowerCase().includes(query);
    });
    return matchesName || matchesGame;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Available Midman ({availableMidmen.length})</DialogTitle>
          <DialogDescription>
            {transactionType === "ACCOUNT_SWAP"
              ? "Account Swap fixed rates for each available midman."
              : `${formatTransactionTypeLabel(transactionType)} rates for ${formatPhpFromCentavos(priceCentavos)}.`}
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search midman or game..."
            className="h-9 pl-8 text-xs"
          />
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {visible.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">No available midman found.</p>
          ) : (
            visible.map((mm) => {
              const rate = calculateTransactionFeeCentavos({
                transactionType,
                priceCentavos,
                tiers: mm.feeTiers,
                swapFeeCentavos: mm.swapFeeCentavos,
                swapWithCashFeeCentavos: mm.swapWithCashFeeCentavos,
              });
              const isSelected = mm.id === selectedId;
              const isExcluded = Boolean(excludedMidmanId && mm.id === excludedMidmanId);
              return (
                <div
                  key={mm.id}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                    isExcluded ? "border-border bg-muted/30 opacity-60" : isSelected ? "border-cta bg-cta/10" : "border-border hover:bg-muted/60"
                  }`}
                >
                  <button
                    type="button" disabled={isExcluded}
                    onClick={() => { onSelect(mm.id); onOpenChange(false); }}
                    className="min-w-0 flex-1 space-y-1 text-left disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-semibold text-foreground">{mm.displayName}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-cta" />}
                      {isExcluded && <Badge variant="outline" className="text-[10px]">Current</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <Gamepad2 className="h-3 w-3 shrink-0 text-muted-foreground" />
                      {(mm.supportedGames ?? []).map((g) => (
                        <Badge key={g} variant="secondary" className="text-[10px]">{getGameConfig(g).label}</Badge>
                      ))}
                    </div>
                  </button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setProfileMidmanId(mm.id)} className="h-7 shrink-0 gap-1 px-2 text-[11px]">
                    <User className="h-3 w-3" />View Profile
                  </Button>
                  <button type="button" disabled={isExcluded} onClick={() => { onSelect(mm.id); onOpenChange(false); }} className="min-w-14 shrink-0 text-right disabled:cursor-not-allowed">
                    <p className="text-sm font-bold leading-tight text-cta">{formatPhpFromCentavos(rate)}</p>
                    <p className="text-[10px] text-muted-foreground">fee</p>
                  </button>
                </div>
              );
            })
          )}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs text-muted-foreground">
            <span>Page {safePage} of {totalPages}</span>
            <div className="flex items-center gap-1.5">
              <Button type="button" variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="h-7 px-2 text-xs">
                <ChevronLeft className="h-3.5 w-3.5" />Prev
              </Button>
              <Button type="button" variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="h-7 px-2 text-xs">
                Next<ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
    <MidmanProfileDialog
      midmanId={profileMidmanId}
      onOpenChange={(next) => { if (!next) setProfileMidmanId(null); }}
    />
    </>
  );
}
