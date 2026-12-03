"use client";

import { Info } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import {
  calculatePaymentBreakdown,
  formatFeePayerLabel,
  type FeePayerValue,
  type SellerFeeModeValue,
} from "@/lib/utils/midman-fee";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PaymentMethodItem } from "@/types/payment";
import { PaymentRecordCard, type PaymentItem } from "./payment-record-card";

interface PaymentPanelProps {
  transactionId: string;
  currentUserId: string;
  status: string;
  isBuyer: boolean;
  isSeller: boolean;
  isMidman: boolean;
  agreedAmountCentavos: number;
  midmanFeeCentavos: number;
  feePayer: FeePayerValue;
  sellerFeeMode: SellerFeeModeValue | null;
  paymentMethods: PaymentMethodItem[];
  payments: PaymentItem[];
  onMutated: () => void;
}

export function PaymentPanel(props: PaymentPanelProps) {
  const breakdown = calculatePaymentBreakdown({
    itemPriceCentavos: props.agreedAmountCentavos,
    midmanFeeCentavos: props.midmanFeeCentavos,
    feePayer: props.feePayer,
    sellerFeeMode: props.sellerFeeMode,
  });

  // Show only completed/resolved payment records in Informations; pending actions live above the chatbox
  const finishedPayments = props.payments.filter((p) => p.status !== "SUBMITTED");

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Info className="h-4 w-4" />Informations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="space-y-1.5 rounded-lg bg-muted/40 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Amount of the Transaction:</span>
            <strong className="text-foreground">{formatPhpFromCentavos(breakdown.itemPriceCentavos)}</strong>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Midman Fee:</span>
            <strong className="text-foreground">{formatPhpFromCentavos(breakdown.midmanFeeCentavos)}</strong>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Who will pay the Fee:</span>
            <strong className="text-right text-foreground">
              {formatFeePayerLabel(props.feePayer, props.sellerFeeMode)}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-2 border-t pt-1.5">
            <span className="text-muted-foreground">Buyer pays:</span>
            <strong className="text-foreground">{formatPhpFromCentavos(breakdown.buyerTotalCentavos)}</strong>
          </div>
          {breakdown.sellerFeeDueCentavos > 0 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Seller pays fee:</span>
              <strong className="text-foreground">{formatPhpFromCentavos(breakdown.sellerFeeDueCentavos)}</strong>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Seller receives:</span>
            <strong className="text-foreground">{formatPhpFromCentavos(breakdown.sellerPayoutCentavos)}</strong>
          </div>
        </div>

        {finishedPayments.map((p) => (
          <PaymentRecordCard
            key={p.id}
            payment={p}
            isMidman={false}
            onMutated={props.onMutated}
          />
        ))}
      </CardContent>
    </Card>
  );
}
