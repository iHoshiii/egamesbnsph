import { formatPhpFromCentavos } from "./currency";
import {
  calculatePaymentBreakdown,
  type FeePayerValue,
  type SellerFeeModeValue,
} from "./midman-fee";

export interface PaymentMethodSummary {
  methodName: string;
  accountName: string;
  accountNumberMasked: string;
  qrCodeUrl: string | null;
}

export function buildPaymentStartMessage(params: {
  buyerName: string;
  sellerName: string;
  itemPriceCentavos: number;
  midmanFeeCentavos: number;
  feePayer: FeePayerValue;
  sellerFeeMode: SellerFeeModeValue | null;
  methods: PaymentMethodSummary[];
}): string {
  const bd = calculatePaymentBreakdown({
    itemPriceCentavos: params.itemPriceCentavos,
    midmanFeeCentavos: params.midmanFeeCentavos,
    feePayer: params.feePayer,
    sellerFeeMode: params.sellerFeeMode,
  });

  const amountLine =
    params.feePayer === "BUYER"
      ? `Transaction started! ${params.buyerName}, please send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} (${formatPhpFromCentavos(bd.itemPriceCentavos)} item + ${formatPhpFromCentavos(bd.midmanFeeCentavos)} midman fee).`
      : params.sellerFeeMode === "PAY_DIRECT"
        ? `Transaction started! ${params.buyerName}, please send ${formatPhpFromCentavos(bd.buyerTotalCentavos)} (item price). ${params.sellerName}, please send ${formatPhpFromCentavos(bd.sellerFeeDueCentavos)} (midman fee).`
        : `Transaction started! ${params.buyerName}, please send ${formatPhpFromCentavos(bd.buyerTotalCentavos)}. Midman will deduct the ${formatPhpFromCentavos(bd.midmanFeeCentavos)} fee and release ${formatPhpFromCentavos(bd.sellerPayoutCentavos)} to ${params.sellerName}.`;

  if (params.methods.length === 0) {
    return `${amountLine} Upload your payment receipt in the Manual Payment panel for midman verification.`;
  }

  const lines = params.methods.map((pm) => {
    const qrTag = pm.qrCodeUrl ? " [QR available]" : "";
    return `${pm.methodName}${qrTag} (${pm.accountName}: ${pm.accountNumberMasked})`;
  });

  return `${amountLine}\n\nMidman payment methods:\n${lines.join("\n")}\n\nChoose a payment method in Manual Payment to display its QR code and manual number, then upload your receipt for verification.`;
}
