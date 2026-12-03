"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ChevronRight, Handshake } from "lucide-react";
import { pesosToCentavos } from "@/lib/utils/currency";
import { calculateTransactionFeeCentavos, type TransactionTypeValue } from "@/lib/utils/midman-fee";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MidmanProfileDialog } from "@/components/midman/midman-profile-dialog";
import { MidmanPickerDialog } from "./midman-picker-dialog";
import { SelectedMidmanCard, type VerifiedMidmanOption } from "./selected-midman-card";
import { TransactionTypeSelector } from "./transaction-type-selector";
import type { ProposePayload } from "./use-midman-proposal";

export type { VerifiedMidmanOption };

interface ChooseMidmanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listingPriceCentavos: number;
  defaultRole: "BUYER" | "SELLER";
  originalRole?: "BUYER" | "SELLER";
  initialMidmanId?: string;
  initialType?: TransactionTypeValue;
  initialFocus?: "midman" | "price" | "role" | "type" | null;
  midmen: VerifiedMidmanOption[];
  busy: boolean;
  isUpdating: boolean;
  onBack?: () => void;
  onPropose: (payload: ProposePayload) => Promise<unknown>;
}

const FOCUS_TITLE = { price: "Request Price Change", midman: "Request Midman Change", role: "Request Role Change", type: "Request Type Change" } as const;

export function ChooseMidmanDialog({
  open, onOpenChange, listingPriceCentavos, defaultRole, originalRole, initialMidmanId, initialType = "DIRECT_BUY", initialFocus, midmen, busy, isUpdating, onBack, onPropose,
}: ChooseMidmanDialogProps) {
  const defaultPrice = listingPriceCentavos > 0 ? String(Math.round(listingPriceCentavos / 100)) : "";
  const [txType, setTxType] = useState<TransactionTypeValue>(initialType);
  const [selectedId, setSelectedId] = useState(initialFocus === "midman" ? "" : (initialMidmanId ?? ""));
  const [pickerOpen, setPickerOpen] = useState(initialFocus === "midman");
  const [profileMidmanId, setProfileMidmanId] = useState<string | null>(null);
  const [pricePesos, setPricePesos] = useState(defaultPrice);
  const [role, setRole] = useState<"BUYER" | "SELLER" | null>(initialFocus ? defaultRole : null);
  const typeLocked = Boolean(initialFocus && initialFocus !== "type");
  const priceLocked = Boolean(initialFocus && initialFocus !== "price" && initialFocus !== "type");
  const midmanLocked = Boolean(initialFocus && initialFocus !== "midman");
  const roleLocked = Boolean(initialFocus && initialFocus !== "role" && initialFocus !== "type");
  const isSwapOnly = txType === "ACCOUNT_SWAP";
  const missingSwapRole = txType === "SWAP_WITH_CASH" && !role;
  const numericPrice = isSwapOnly ? 0 : Math.max(0, Number(pricePesos) || 0);
  const priceCentavos = pesosToCentavos(numericPrice);
  const selectedMidman = midmen.find((m) => m.id === selectedId) ?? null;
  const calculatedFee = selectedMidman
    ? calculateTransactionFeeCentavos({
        transactionType: txType,
        priceCentavos,
        tiers: selectedMidman.feeTiers,
        swapFeeCentavos: selectedMidman.swapFeeCentavos,
        swapWithCashFeeCentavos: selectedMidman.swapWithCashFeeCentavos,
      })
    : 0;
  const hasValidChange =
    initialFocus === "price" ? priceCentavos !== listingPriceCentavos
      : initialFocus === "midman" ? Boolean(selectedMidman && selectedMidman.id !== initialMidmanId)
        : initialFocus === "role" ? Boolean(!originalRole || role !== originalRole)
          : initialFocus === "type" ? txType !== initialType
            : true;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMidman || busy || (!isSwapOnly && numericPrice < 50) || missingSwapRole || !hasValidChange) return;
    try {
      const submittedRole = txType === "SWAP_WITH_CASH" ? role! : defaultRole;
      await onPropose({ midmanProfileId: selectedMidman.id, transactionType: txType, agreedPricePesos: numericPrice, proposerRole: submittedRole });
      toast.success(initialFocus ? "Change request sent. Waiting for the other party." : "Midman proposed. Waiting for the other party.");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to propose midman.");
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto p-5 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {onBack && (
                <Button type="button" variant="ghost" size="icon-xs" onClick={onBack} aria-label="Back to proposal" className="-ml-1 cursor-pointer">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              {initialFocus ? FOCUS_TITLE[initialFocus] : "Midman Proposal"}
            </DialogTitle>
            <DialogDescription>
              {initialFocus
                ? "Only the requested field can be changed. Other fields stay locked."
                : txType === "SWAP_WITH_CASH"
                  ? "Enter the add cash amount, choose a midman, and select who is adding cash."
                  : "Enter the agreed price and choose an available midman."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <TransactionTypeSelector value={txType} disabled={typeLocked} onChange={(next) => { setTxType(next); if (next === "SWAP_WITH_CASH") setRole(null); }} />

            {txType === "SWAP_WITH_CASH" && (
              <div className="space-y-1.5">
                <Label className="text-xs">Choose your role{!role && <span className="text-destructive"> *</span>}</Label>
                <div className="grid grid-cols-2 gap-1.5">
                  <Button type="button" size="sm" disabled={roleLocked} variant={role === "BUYER" ? "default" : "outline"} onClick={() => setRole("BUYER")}>Adding Cash</Button>
                  <Button type="button" size="sm" disabled={roleLocked} variant={role === "SELLER" ? "default" : "outline"} onClick={() => setRole("SELLER")}>Receiving Cash</Button>
                </div>
              </div>
            )}

            {!isSwapOnly && (
              <div className="space-y-1.5">
                <Label className="text-xs">
                  {txType === "SWAP_WITH_CASH" ? "Add Cash (PHP)" : "Agreed Price (PHP)"}
                  {numericPrice < 50 && <span className="text-destructive"> *</span>}
                </Label>
                <Input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={7} autoFocus={initialFocus === "price"} disabled={priceLocked} value={pricePesos} onChange={(e) => setPricePesos(e.target.value.replace(/\D/g, "").slice(0, 7))} placeholder={txType === "SWAP_WITH_CASH" ? "e.g. 500" : "e.g. 1500"} required />
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs">Midman{!selectedMidman && <span className="text-destructive"> *</span>}</Label>
              {selectedMidman ? (
                <SelectedMidmanCard midman={selectedMidman} calculatedFee={calculatedFee} locked={midmanLocked} onViewProfile={() => setProfileMidmanId(selectedMidman.id)} onChangeMidman={() => setPickerOpen(true)} />
              ) : (
                <Button type="button" variant="outline" disabled={midmanLocked} onClick={() => setPickerOpen(true)} className="flex h-11 w-full items-center justify-between px-3 text-sm">
                  <span className="inline-flex items-center gap-2"><Handshake className="h-4 w-4 text-cta" />{initialFocus === "midman" ? "Choose a Different Midman" : "Choose a Midman"}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Button>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={busy || !selectedMidman || (!isSwapOnly && numericPrice < 50) || missingSwapRole || !hasValidChange}>
              {isUpdating ? "Send Change Request" : "Propose Midman"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <MidmanPickerDialog
        open={pickerOpen} onOpenChange={setPickerOpen} midmen={midmen}
        selectedId={selectedId} excludedMidmanId={initialFocus === "midman" ? initialMidmanId : undefined}
        transactionType={txType} priceCentavos={priceCentavos} onSelect={setSelectedId}
      />
      <MidmanProfileDialog midmanId={profileMidmanId} onOpenChange={(next) => { if (!next) setProfileMidmanId(null); }} />
    </>
  );
}
