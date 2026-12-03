"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Save, Settings, Trash2 } from "lucide-react";
import { updateMidmanPricingAction } from "@/app/actions/midman";
import type { FeeTierInput } from "@/lib/utils/midman-fee";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface TierRow {
  minPesos: string;
  maxPesos: string;
  feeType: "FLAT" | "PERCENT";
  value: string;
}

function toRows(tiers: FeeTierInput[]): TierRow[] {
  if (tiers.length === 0) {
    return [{ minPesos: "0", maxPesos: "1000", feeType: "FLAT", value: "50" }];
  }
  return tiers.map((t) => ({
    minPesos: String(t.minAmountCentavos / 100),
    maxPesos: t.maxAmountCentavos === null ? "" : String(t.maxAmountCentavos / 100),
    feeType: t.percentBps && t.percentBps > 0 ? "PERCENT" : "FLAT",
    value:
      t.percentBps && t.percentBps > 0
        ? String(t.percentBps / 100)
        : String((t.flatFeeCentavos ?? 0) / 100),
  }));
}

export function MidmanPricingSettings({
  initialTiers,
  initialSwapFeeCentavos = 15000,
  initialSwapWithCashFeeCentavos = 20000,
}: {
  initialTiers: FeeTierInput[];
  initialDescription?: string;
  initialSwapFeeCentavos?: number;
  initialSwapWithCashFeeCentavos?: number;
}) {
  const [rows, setRows] = useState<TierRow[]>(() => toRows(initialTiers));
  const [swapFeePesos, setSwapFeePesos] = useState(() => String(Math.round(initialSwapFeeCentavos / 100)));
  const [swapCashFeePesos, setSwapCashFeePesos] = useState(() => String(Math.round(initialSwapWithCashFeeCentavos / 100)));
  const [saving, setSaving] = useState(false);

  function updateRow(idx: number, patch: Partial<TierRow>) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function addRow() {
    const last = rows[rows.length - 1];
    const nextMin = last && last.maxPesos ? String(Number(last.maxPesos) + 1) : "0";
    setRows((prev) => [...prev, { minPesos: nextMin, maxPesos: "", feeType: "FLAT", value: "100" }]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const tiers = rows.map((r) => ({
      minPesos: Number(r.minPesos || 0),
      maxPesos: r.maxPesos.trim() === "" ? null : Number(r.maxPesos),
      feeType: r.feeType,
      value: Number(r.value || 0),
    }));
    setSaving(true);
    const res = await updateMidmanPricingAction({
      tiers,
      swapFeePesos: Number(swapFeePesos || 0),
      swapWithCashFeePesos: Number(swapCashFeePesos || 0),
    });
    setSaving(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Midman pricing saved.");
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Settings className="h-4 w-4 text-cta" />
          Midman Pricing Settings
        </CardTitle>
        <CardDescription>
          Customize your rates by price range. Buyers and sellers see your calculated fee automatically.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-3 rounded-lg border border-border bg-muted/20 p-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Account Swap Fee (₱)</label>
              <Input type="number" min={0} step="1" value={swapFeePesos} onChange={(e) => setSwapFeePesos(e.target.value)} placeholder="e.g. 150" className="h-9 text-xs" required />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Swap + Add Cash Fee (₱)</label>
              <Input type="number" min={0} step="1" value={swapCashFeePesos} onChange={(e) => setSwapCashFeePesos(e.target.value)} placeholder="e.g. 200" className="h-9 text-xs" required />
            </div>
          </div>

          <div className="space-y-2.5 sm:space-y-2">
            <div className="hidden grid-cols-12 gap-2 px-1 text-[11px] font-medium text-muted-foreground sm:grid">
              <span className="col-span-3">Min (₱)</span>
              <span className="col-span-3">Max (₱ / blank=UP)</span>
              <span className="col-span-3">Type</span>
              <span className="col-span-2">Fee</span>
            </div>
            {rows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-2 items-center gap-2 rounded-lg border border-border p-2.5 sm:grid-cols-12 sm:rounded-none sm:border-0 sm:p-0">
                <Input
                  type="number" min={0} step="1" value={row.minPesos}
                  onChange={(e) => updateRow(idx, { minPesos: e.target.value })}
                  placeholder="Min ₱" aria-label="Min price" className="h-9 text-xs sm:col-span-3" required
                />
                <Input
                  type="number" min={0} step="1" value={row.maxPesos}
                  onChange={(e) => updateRow(idx, { maxPesos: e.target.value })}
                  placeholder="Max ₱ (blank = +)" aria-label="Max price" className="h-9 text-xs sm:col-span-3"
                />
                <select
                  value={row.feeType}
                  onChange={(e) => updateRow(idx, { feeType: e.target.value as "FLAT" | "PERCENT" })}
                  className="h-9 rounded-md border border-input bg-card px-2 text-xs sm:col-span-3"
                >
                  <option value="FLAT">Fixed (₱)</option>
                  <option value="PERCENT">Percent (%)</option>
                </select>
                <div className="flex items-center gap-1.5 sm:col-span-3 sm:grid sm:grid-cols-3 sm:gap-2">
                  <Input
                    type="number" min={0} step="0.01" value={row.value}
                    onChange={(e) => updateRow(idx, { value: e.target.value })}
                    placeholder={row.feeType === "PERCENT" ? "%" : "₱"} aria-label="Rate value"
                    className="h-9 flex-1 text-xs sm:col-span-2" required
                  />
                  <Button
                    type="button" variant="ghost" size="icon"
                    className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive sm:col-span-1"
                    disabled={rows.length <= 1}
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={addRow} disabled={rows.length >= 10} className="gap-1">
              <Plus className="h-3.5 w-3.5" />Add Pricing
            </Button>
            <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Pricing"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
