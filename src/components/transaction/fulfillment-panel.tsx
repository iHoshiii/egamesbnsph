"use client";

interface FulfillmentPanelProps {
  transactionId: string;
  status: string;
  isMidman: boolean;
  isSeller: boolean;
  isBuyer: boolean;
  fulfillmentNotes: string | null;
  onMutated: () => void;
}

// Fulfillment and payout release are now handled inline above the chatbox.
export function FulfillmentPanel(_props: FulfillmentPanelProps) {
  void _props;
  return null;
}
