import { FulfillmentPanel } from "@/components/transaction/fulfillment-panel";
import { TermsPanel } from "@/components/transaction/terms-panel";
import { PaymentPanel } from "@/components/transaction/payment-panel";
import { ReviewPanel } from "@/components/transaction/review-panel";
import { DisputePanel } from "@/components/transaction/dispute-panel";
import type { FeePayerValue, SellerFeeModeValue } from "@/lib/utils/midman-fee";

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
  termsNotes: string | null;
  buyerApproved: boolean;
  sellerApproved: boolean;
  paymentMethods: { id: string; methodName: string; accountName: string; accountNumberMasked: string; qrCodeUrl: string | null }[];
  payments: { id: string; purpose: "ESCROW" | "SELLER_FEE"; paymentMethodLabel: string | null; amountCentavos: number; status: string; referenceNumber: string | null; signedReceiptUrl: string | null }[];
  review: { vouchSlug: string; rating: number; comment: string } | null;
  dispute: { id: string; status: string; reason: string; evidence: { id: string; notes: string | null; signedUrl: string | null }[] } | null;
  onMutated: () => void;
}

export function TransactionSidebar(props: TransactionSidebarProps) {
  const inPayment = ["PAYMENT_PENDING", "PAYMENT_SUBMITTED"].includes(props.status);
  const paymentPanel = (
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
  );
  const termsPanel = (
    <TermsPanel
      transactionId={props.transactionId}
      status={props.status}
      isMidman={props.isMidman}
      isBuyer={props.isBuyer}
      isSeller={props.isSeller}
      agreedAmountCentavos={props.agreedAmountCentavos}
      midmanFeeCentavos={props.midmanFeeCentavos}
      feePayer={props.feePayer}
      sellerFeeMode={props.sellerFeeMode}
      termsNotes={props.termsNotes}
      buyerApproved={props.buyerApproved}
      sellerApproved={props.sellerApproved}
      onMutated={props.onMutated}
    />
  );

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
      {inPayment ? paymentPanel : termsPanel}
      {inPayment ? termsPanel : paymentPanel}
      {props.status === "COMPLETED" && (
        <ReviewPanel
          transactionId={props.transactionId}
          isBuyer={props.isBuyer}
          existingVouchSlug={props.review?.vouchSlug ?? null}
          existingRating={props.review?.rating ?? null}
          existingComment={props.review?.comment ?? null}
          onMutated={props.onMutated}
        />
      )}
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
