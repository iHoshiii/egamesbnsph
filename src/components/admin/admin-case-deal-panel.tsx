import { ExternalLink, ReceiptText, Clock } from "lucide-react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { formatTransactionTypeLabel } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DealPaymentItem {
  id: string;
  purpose: string;
  amountCentavos: number;
  status: string;
  paymentMethodLabel: string | null;
  referenceNumber: string | null;
  payerName: string;
  signedReceiptUrl: string | null;
  createdAt: string;
}

interface DealEventItem {
  id: string;
  eventType: string;
  summary: string;
  createdAt: string;
}

interface AdminCaseDealPanelProps {
  deal: {
    id: string;
    status: string;
    transactionType: "DIRECT_BUY" | "ACCOUNT_SWAP" | "SWAP_WITH_CASH";
    listingTitle: string;
    agreedAmountCentavos: number;
    midmanFeeCentavos: number;
    buyerName: string;
    sellerName: string;
    midmanName: string;
    payments: DealPaymentItem[];
    events: DealEventItem[];
  };
}

export function AdminCaseDealPanel({ deal }: AdminCaseDealPanelProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-1.5 text-base">
            <ReceiptText className="h-4 w-4 text-primary" />
            Linked Transaction &amp; Receipts
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{formatTransactionTypeLabel(deal.transactionType)}</Badge>
            <Badge variant="outline">{deal.status}</Badge>
          </div>
          <div className="space-y-1 text-muted-foreground">
            <p><strong className="text-foreground">Listing:</strong> {deal.listingTitle}</p>
            <p><strong className="text-foreground">Parties:</strong> {deal.buyerName}, {deal.sellerName}</p>
            <p><strong className="text-foreground">Midman:</strong> {deal.midmanName}</p>
            <p><strong className="text-foreground">Amount:</strong> {formatPhpFromCentavos(deal.agreedAmountCentavos)} (Fee: {formatPhpFromCentavos(deal.midmanFeeCentavos)})</p>
          </div>
          <div className="space-y-2 border-t pt-2">
            <p className="font-semibold text-foreground">Payment Receipts ({deal.payments.length})</p>
            {deal.payments.length === 0 ? (
              <p className="text-muted-foreground">No payments uploaded.</p>
            ) : (
              deal.payments.map((p) => (
                <div key={p.id} className="space-y-1 rounded-md border p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{formatPhpFromCentavos(p.amountCentavos)} by {p.payerName}</span>
                    <Badge variant="outline" className="text-[10px]">{p.status}</Badge>
                  </div>
                  {p.paymentMethodLabel && <p className="text-muted-foreground">Method: {p.paymentMethodLabel}</p>}
                  {p.referenceNumber && <p className="text-muted-foreground">Ref: {p.referenceNumber}</p>}
                  {p.signedReceiptUrl && (
                    <a href={p.signedReceiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                      View Private Receipt <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-1.5 text-base">
            <Clock className="h-4 w-4 text-primary" />
            Transaction Events ({deal.events.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="max-h-72 space-y-2 overflow-y-auto text-xs">
          {deal.events.length === 0 ? (
            <p className="text-muted-foreground">No transaction events recorded.</p>
          ) : (
            deal.events.map((ev) => (
              <div key={ev.id} className="border-b pb-1.5 last:border-0">
                <p className="font-medium text-foreground">{ev.summary}</p>
                <p className="text-[11px] text-muted-foreground">
                  {ev.eventType} · {new Date(ev.createdAt).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
