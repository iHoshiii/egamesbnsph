"use client";

import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import { isSurrenderBlockingProgress } from "@/lib/utils/surrender-flow";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";
import { BuyerPaymentBar } from "./buyer-payment-bar";
import { FeePayerVoteBar } from "./fee-payer-vote-bar";
import { MidmanPayoutBar } from "./midman-payout-bar";
import { MidmanVerifyBar } from "./midman-verify-bar";
import { SellerConfirmPayoutBar } from "./seller-confirm-payout-bar";
import { SellerPayoutBar } from "./seller-payout-bar";
import { SurrenderMidmanBar } from "./surrender-midman-bar";
import { SurrenderSubmitBar } from "./surrender-submit-bar";
import { SurrenderVoteBar } from "./surrender-vote-bar";
import { SwapFlowBar } from "./swap-flow-bar";
import { TransactionDoneBar } from "./transaction-done-bar";

interface TransactionAboveFooterProps {
  room: TransactionRoomState | null;
  currentUserId: string;
  onMutated: () => void;
}

function hasMidmanPayoutReceipt(raw: string | null): boolean {
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw) as { payoutReceiptUrl?: string | null };
    return Boolean(parsed.payoutReceiptUrl);
  } catch {
    return false;
  }
}

export function TransactionAboveFooter({ room, currentUserId, onMutated }: TransactionAboveFooterProps) {
  if (!room) return null;

  if (room.setupStage === "FEE_PAYER_VOTE") {
    return <FeePayerVoteBar room={room} currentUserId={currentUserId} onMutated={onMutated} />;
  }

  const breakdown = calculatePaymentBreakdown({
    itemPriceCentavos: room.agreedAmountCentavos ?? room.listingPriceCentavos,
    midmanFeeCentavos: room.midmanFeeCentavos ?? 0,
    feePayer: room.feePayer,
    sellerFeeMode: room.sellerFeeMode,
  });

  const awaitingPayment = ["PAYMENT_PENDING", "PAYMENT_SUBMITTED"].includes(room.status);
  const buyerNeedsPayment =
    room.isBuyer &&
    awaitingPayment &&
    breakdown.buyerTotalCentavos > 0 &&
    !room.payments.some((p) => p.purpose === "ESCROW" && p.status !== "REJECTED");
  const sellerNeedsPayment =
    room.isSeller &&
    awaitingPayment &&
    breakdown.sellerFeeDueCentavos > 0 &&
    !room.payments.some((p) => p.purpose === "SELLER_FEE" && p.status !== "REJECTED");

  if (buyerNeedsPayment || sellerNeedsPayment) {
    return (
      <BuyerPaymentBar
        transactionId={room.id}
        currentUserId={currentUserId}
        expectedAmountCentavos={buyerNeedsPayment ? breakdown.buyerTotalCentavos : breakdown.sellerFeeDueCentavos}
        purpose={buyerNeedsPayment ? "ESCROW" : "SELLER_FEE"}
        methods={room.paymentMethods}
        onSubmitted={onMutated}
      />
    );
  }

  if (room.status === "PAYMENT_VERIFIED" && isSurrenderBlockingProgress(room.surrender.stage)) {
    if (room.surrender.stage === "PENDING_VOTE") {
      return <SurrenderVoteBar room={room} currentUserId={currentUserId} onMutated={onMutated} />;
    }
    const mySubmission = room.surrender.submissions.find((s) => s.userId === currentUserId);
    const mustSubmit =
      room.surrender.requiredUserIds.includes(currentUserId) &&
      (!mySubmission || mySubmission.status === "REJECTED");
    if (mustSubmit) {
      return (
        <SurrenderSubmitBar
          transactionId={room.id}
          currentUserId={currentUserId}
          midmanName={room.midmanName}
          existingSubmission={mySubmission}
          onSubmitted={onMutated}
        />
      );
    }
    if (room.isMidman) {
      return <SurrenderMidmanBar submissions={room.surrender.submissions} onReviewed={onMutated} />;
    }
    return null;
  }

  if (room.status === "PAYMENT_VERIFIED" && room.transactionType !== "DIRECT_BUY") {
    return <SwapFlowBar room={room} currentUserId={currentUserId} onMutated={onMutated} />;
  }

  if ((room.isBuyer || room.isSeller) && room.status === "PAYMENT_VERIFIED") {
    return (
      <TransactionDoneBar
        transactionId={room.id}
        isBuyer={room.isBuyer}
        buyerApproved={room.buyerApproved}
        sellerApproved={room.sellerApproved}
        onMutated={onMutated}
      />
    );
  }

  const payoutSent = hasMidmanPayoutReceipt(room.fulfillmentNotes);

  if (room.isSeller && room.status === "FULFILLMENT_PENDING" && !room.fulfillmentNotes) {
    return (
      <SellerPayoutBar
        transactionId={room.id}
        currentUserId={currentUserId}
        payoutCentavos={breakdown.sellerPayoutCentavos}
        onSubmitted={onMutated}
      />
    );
  }

  if (room.isSeller && room.status === "FULFILLMENT_PENDING" && payoutSent) {
    return (
      <SellerConfirmPayoutBar
        transactionId={room.id}
        payoutCentavos={breakdown.sellerPayoutCentavos}
        onConfirmed={onMutated}
      />
    );
  }

  if (room.isMidman && room.status === "FULFILLMENT_PENDING" && room.fulfillmentNotes && !payoutSent) {
    return (
      <MidmanPayoutBar
        transactionId={room.id}
        currentUserId={currentUserId}
        fulfillmentNotes={room.fulfillmentNotes}
        payoutCentavos={breakdown.sellerPayoutCentavos}
        onCompleted={onMutated}
      />
    );
  }

  if (room.isMidman) {
    return <MidmanVerifyBar payments={room.payments} onMutated={onMutated} />;
  }

  return null;
}
