"use client";

import { calculatePaymentBreakdown } from "@/lib/utils/midman-fee";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";
import { BuyerPaymentBar } from "./buyer-payment-bar";
import { FeePayerVoteBar } from "./fee-payer-vote-bar";
import { MidmanPayoutBar } from "./midman-payout-bar";
import { MidmanVerifyBar } from "./midman-verify-bar";
import { SellerConfirmPayoutBar } from "./seller-confirm-payout-bar";
import { SellerPayoutBar } from "./seller-payout-bar";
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

  const buyerNeedsPayment =
    room.isBuyer &&
    ["PAYMENT_PENDING", "PAYMENT_SUBMITTED"].includes(room.status) &&
    !room.payments.some((p) => p.purpose === "ESCROW" && p.status !== "REJECTED");

  if (buyerNeedsPayment) {
    return (
      <BuyerPaymentBar
        transactionId={room.id}
        currentUserId={currentUserId}
        expectedAmountCentavos={breakdown.buyerTotalCentavos}
        methods={room.paymentMethods}
        onSubmitted={onMutated}
      />
    );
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
