import type { ChatMessageItem, ChatParticipant } from "./messaging";
import type { FeePayerValue, SellerFeeModeValue, TransactionTypeValue } from "./payment";
import type { RoomSurrenderState } from "./surrender";

export type SetupStageValue =
  | "WAITING_MIDMAN"
  | "ACKNOWLEDGE_FLOW"
  | "ROLE_VOTE"
  | "FEE_PAYER_VOTE"
  | "READY_TO_PROCEED"
  | "STARTED";

export type RoleVoteChoice = "BUYER" | "SELLER";
export type FeeVoteChoice = "BUYER" | "SELLER_PAY_DIRECT" | "SELLER_DEDUCT" | "SPLIT";

export type SwapStep =
  | "HOLD_VOTE"
  | "MIDMAN_EMAIL"
  | "T1_REBIND"
  | "MIDMAN_HOLD"
  | "T2_SURRENDER"
  | "T1_CONFIRM"
  | "T2_EMAIL"
  | "MIDMAN_RELEASE"
  | "T2_CONFIRM";

export interface SwapFlowState {
  kind: "SWAP_FLOW";
  step: SwapStep;
  holdVotes: Record<string, string>;
  trader1Id: string | null;
  trader2Id: string | null;
  midmanEmail: string | null;
  trader2Email: string | null;
}

export interface TransactionListItem {
  id: string;
  conversationId: string;
  transactionType: TransactionTypeValue;
  roomTitle: string;
  listingTitle: string;
  role: string;
  queuePosition: number | null;
  midmanName: string;
  status: string;
  priceCentavos: number;
  lastMessageBody: string | null;
  lastMessageAt: string;
  unreadCount: number;
}

export interface SellerPayoutDetails {
  methodName: string;
  accountName: string;
  accountNumber: string;
  qrCodeUrl: string | null;
  payoutReceiptUrl?: string | null;
}

export interface TransactionRoomState {
  id: string;
  conversationId: string;
  directConversationId: string | null;
  transactionType: TransactionTypeValue;
  status: string;
  setupStage: SetupStageValue;
  buyerId: string;
  sellerId: string;
  midmanUserId: string;
  roleVotes: Record<string, RoleVoteChoice>;
  feeVotes: Record<string, FeeVoteChoice>;
  listingTitle: string;
  listingPriceCentavos: number;
  buyerName: string;
  sellerName: string;
  midmanName: string;
  isBuyer: boolean;
  isSeller: boolean;
  isMidman: boolean;
  queuePosition: number | null;
  fulfillmentNotes: string | null;
  agreedAmountCentavos: number | null;
  midmanFeeCentavos: number | null;
  feePayer: FeePayerValue;
  sellerFeeMode: SellerFeeModeValue | null;
  termsNotes: string | null;
  buyerApproved: boolean;
  sellerApproved: boolean;
  updatedAt: string;
  paymentMethods: { id: string; methodName: string; accountName: string; accountNumberMasked: string; qrCodeUrl: string | null; isActive: boolean }[];
  payments: { id: string; purpose: "ESCROW" | "SELLER_FEE"; payerName?: string; paymentMethodLabel: string | null; amountCentavos: number; status: string; referenceNumber: string | null; signedReceiptUrl: string | null }[];
  reviews: { id: string; reviewerId: string; reviewerName: string; vouchSlug: string; rating: number; comment: string }[];
  dispute: { id: string; status: string; reason: string; evidence: { id: string; notes: string | null; signedUrl: string | null }[] } | null;
  surrender: RoomSurrenderState;
  events: { id: string; summary: string; createdAt: string }[];
  participants: Record<string, ChatParticipant>;
  initialMessages: ChatMessageItem[];
}
