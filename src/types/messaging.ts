import type { GameValue } from "./game";
import type {
  FeePayerValue,
  FeeTierInput,
  SellerFeeModeValue,
  TransactionTypeValue,
} from "./payment";

export interface UnreadCounts {
  direct: number;
  transaction: number;
}

export interface ChatParticipant {
  id: string;
  name: string;
  avatarUrl?: string | null;
  lastReadAt?: string | null;
}

export type MessageDeliveryStatus = "sending" | "delivered" | "failed";

export interface ChatMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
  status?: MessageDeliveryStatus;
  unsent?: boolean;
}

export interface ActiveProposalView {
  id: string;
  status: string;
  transactionType: TransactionTypeValue;
  midmanProfileId: string;
  midmanName: string;
  midmanFee: string;
  agreedPriceCentavos: number | null;
  midmanFeeCentavos: number | null;
  feePayer: FeePayerValue;
  sellerFeeMode: SellerFeeModeValue | null;
  buyerId: string;
  sellerId: string;
  buyerName: string;
  sellerName: string;
  buyerAccepted: boolean;
  sellerAccepted: boolean;
  proposedById: string;
  transactionId: string | null;
}

export interface ProposePayload {
  midmanProfileId: string;
  transactionType: TransactionTypeValue;
  agreedPricePesos: number;
  proposerRole: "BUYER" | "SELLER";
}

export interface ProposeMidmanInput {
  conversationId: string;
  proposedById: string;
  midmanProfileId: string;
  transactionType: TransactionTypeValue;
  agreedPriceCentavos: number;
  proposerRole: "BUYER" | "SELLER";
}

export type ProposalChangeFocus = "midman" | "price" | "role" | "type";

export interface ChatRoomCache {
  messages: ChatMessageItem[];
  readByUser: Record<string, string>;
  participants?: Record<string, ChatParticipant>;
  isBuyer?: boolean;
  listing?: { id: string; title: string; priceCentavos: number } | null;
  latestProposal?: ActiveProposalView | null;
}

export interface ChatFooterAction {
  label: string;
  note: string;
  busy?: boolean;
  onClick: () => void;
  secondaryLabel?: string;
  onSecondaryClick?: () => void;
}

export type ConversationReadStatus =
  | "none"
  | "unread_by_me"
  | "read_by_me"
  | "seen_by_other"
  | "sent_unread";

export interface ConversationListItem {
  id: string;
  otherId: string;
  otherName: string;
  otherAvatarUrl: string | null;
  listingId: string | null;
  listingTitle: string | null;
  listingPriceCentavos: number | null;
  lastMessageBody: string | null;
  lastMessageAt: string;
  unreadCount: number;
  readStatus: ConversationReadStatus;
}

export interface VerifiedMidmanOption {
  id: string;
  displayName: string;
  feeDescription: string;
  availabilityStatus: string;
  supportedGames: GameValue[];
  feeTiers: FeeTierInput[];
  swapFeeCentavos: number;
  swapWithCashFeeCentavos: number;
}
