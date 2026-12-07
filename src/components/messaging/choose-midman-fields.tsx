"use client";

import { ChevronRight, Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectedMidmanCard, type VerifiedMidmanOption } from "./selected-midman-card";
import type { TransactionTypeValue } from "@/types/payment";

interface ChooseMidmanFieldsProps {
  txType: TransactionTypeValue;
  role: "BUYER" | "SELLER" | null;
  roleLocked: boolean;
  pricePesos: string;
  numericPrice: number;
  priceLocked: boolean;
  selectedMidman: VerifiedMidmanOption | null;
  calculatedFee: number;
  midmanLocked: boolean;
  initialFocus?: "midman" | "price" | "role" | "type" | null;
  onRoleChange: (next: "BUYER" | "SELLER") => void;
  onPriceChange: (next: string) => void;
  onOpenPicker: () => void;
  onViewProfile: (id: string) => void;
}

export function ChooseMidmanFields({
  txType, role, roleLocked, pricePesos, numericPrice, priceLocked, selectedMidman, calculatedFee, midmanLocked, initialFocus, onRoleChange, onPriceChange, onOpenPicker, onViewProfile,
}: ChooseMidmanFieldsProps) {
  const isSwapOnly = txType === "ACCOUNT_SWAP";

  return (
    <>
      {txType === "SWAP_WITH_CASH" && (
        <div className="space-y-1.5">
          <Label className="text-xs">Choose your role{!role && <span className="text-destructive"> *</span>}</Label>
          <div className="grid grid-cols-2 gap-1.5">
            <Button type="button" size="sm" disabled={roleLocked} variant={role === "BUYER" ? "default" : "outline"} onClick={() => onRoleChange("BUYER")}>Adding Cash</Button>
            <Button type="button" size="sm" disabled={roleLocked} variant={role === "SELLER" ? "default" : "outline"} onClick={() => onRoleChange("SELLER")}>Receiving Cash</Button>
          </div>
        </div>
      )}

      {!isSwapOnly && (
        <div className="space-y-1.5">
          <Label className="text-xs">
            {txType === "SWAP_WITH_CASH" ? "Add Cash (PHP)" : "Agreed Price (PHP)"}
            {numericPrice < 50 && <span className="text-destructive"> *</span>}
          </Label>
          <Input
            type="text" inputMode="numeric" pattern="[0-9]*" maxLength={7}
            autoFocus={initialFocus === "price"} disabled={priceLocked} value={pricePesos}
            onChange={(e) => onPriceChange(e.target.value.replace(/\D/g, "").slice(0, 7))}
            placeholder={txType === "SWAP_WITH_CASH" ? "e.g. 500" : "e.g. 1500"} required
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs">Midman{!selectedMidman && <span className="text-destructive"> *</span>}</Label>
        {selectedMidman ? (
          <SelectedMidmanCard
            midman={selectedMidman} calculatedFee={calculatedFee} locked={midmanLocked}
            onViewProfile={() => onViewProfile(selectedMidman.id)} onChangeMidman={onOpenPicker}
          />
        ) : (
          <Button type="button" variant="outline" disabled={midmanLocked} onClick={onOpenPicker} className="flex h-11 w-full items-center justify-between px-3 text-sm">
            <span className="inline-flex items-center gap-2">
              <Handshake className="h-4 w-4 text-cta" />
              {initialFocus === "midman" ? "Choose a Different Midman" : "Choose a Midman"}
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </Button>
        )}
      </div>
    </>
  );
}
