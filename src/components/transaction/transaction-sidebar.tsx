import { FulfillmentPanel } from "@/components/transaction/fulfillment-panel";
import { PaymentPanel } from "@/components/transaction/payment-panel";
import { ReviewPanel } from "@/components/transaction/review-panel";
import { DisputePanel } from "@/components/transaction/dispute-panel";
import { SurrenderSidebarPanel } from "@/components/transaction/surrender-sidebar-panel";
import type { FeePayerValue, SellerFeeModeValue } from "@/lib/utils/midman-fee";
import type { RoomSurrenderItem } from "@/types/surrender";

interface TransactionSidebarProps {
  transactionId: string;
  currentUserId: string;
  status: string;
  isBuyer: boolean;
  isSeller: boolean;
  isMidman: boolean;
  fulfillmentNotes: string | null;
  agreedAmountCentavos: number | null;
  midmanFeeCentavos: number | null;
  feePayer: FeePayerValue;
  sellerFeeMode: SellerFeeModeValue | null;
  paymentMethods: { id: string; methodName: string; accountName: string; accountNumberMasked: string; qrCodeUrl: string | null }[];
  payments: { id: string; purpose: "ESCROW" | "SELLER_FEE"; payerName?: string; paymentMethodLabel: string | null; amountCentavos: number; status: string; referenceNumber: string | null; signedReceiptUrl: string | null }[];
  reviews: { id: string; reviewerId: string; reviewerName: string; vouchSlug: string; rating: number; comment: string }[];
  dispute: { id: string; status: string; reason: string; evidence: { id: string; notes: string | null; signedUrl: string | null }[] } | null;
  surrenderSubmissions: RoomSurrenderItem[];
  onMutated: () => void;
}

export function TransactionSidebar(props: TransactionSidebarProps) {
  return (
    <div className="space-y-6">
      <FulfillmentPanel
        transactionId={props.transactionId}
        status={props.status}
        isMidman={props.isMidman}
        isSeller={props.isSeller}
        isBuyer={props.isBuyer}
        fulfillmentNotes={props.fulfillmentNotes}
        onMutated={props.onMutated}
      />
      <PaymentPanel
        transactionId={props.transactionId}
        currentUserId={props.currentUserId}
        status={props.status}
        isBuyer={props.isBuyer}
        isSeller={props.isSeller}
        isMidman={props.isMidman}
        agreedAmountCentavos={props.agreedAmountCentavos ?? 0}
        midmanFeeCentavos={props.midmanFeeCentavos ?? 0}
        feePayer={props.feePayer}
        sellerFeeMode={props.sellerFeeMode}
        paymentMethods={props.paymentMethods}
        payments={props.payments}
        onMutated={props.onMutated}
      />
      {props.status === "COMPLETED" && (
        <ReviewPanel
          transactionId={props.transactionId}
          currentUserId={props.currentUserId}
          canReview={props.isBuyer || props.isSeller}
          reviews={props.reviews}
          onMutated={props.onMutated}
        />
      )}
      <SurrenderSidebarPanel isMidman={props.isMidman} submissions={props.surrenderSubmissions} />
      <DisputePanel
        transactionId={props.transactionId}
        currentUserId={props.currentUserId}
        txStatus={props.status}
        isBuyerOrSeller={props.isBuyer || props.isSeller}
        dispute={props.dispute}
        onMutated={props.onMutated}
      />
    </div>
  );
}
