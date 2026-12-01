export interface PaymentBrand {
  src: string;
  alt: string;
  isSquare?: boolean;
  includesWordmark?: boolean;
}

export type TransactionTypeValue = "DIRECT_BUY" | "ACCOUNT_SWAP" | "SWAP_WITH_CASH";
export type FeePayerValue = "BUYER" | "SELLER" | "SPLIT";
export type SellerFeeModeValue = "PAY_DIRECT" | "DEDUCT_FROM_PAYMENT";

export interface FeeTierInput {
  minAmountCentavos: number;
  maxAmountCentavos: number | null;
  flatFeeCentavos: number | null;
  percentBps: number | null;
}

export interface PaymentBreakdown {
  itemPriceCentavos: number;
  midmanFeeCentavos: number;
  buyerTotalCentavos: number;
  sellerFeeDueCentavos: number;
  sellerPayoutCentavos: number;
}

export interface PaymentMethodSummary {
  methodName: string;
  accountName: string;
  accountNumberMasked: string;
  qrCodeUrl: string | null;
}

export interface PaymentMethodRowData extends PaymentMethodSummary {
  isActive: boolean;
}

export interface PaymentMethodItem extends PaymentMethodSummary {
  id: string;
  isActive?: boolean;
}

export interface PaymentItem {
  id: string;
  purpose: "ESCROW" | "SELLER_FEE";
  payerName?: string;
  paymentMethodLabel: string | null;
  amountCentavos: number;
  status: string;
  referenceNumber: string | null;
  signedReceiptUrl: string | null;
}
