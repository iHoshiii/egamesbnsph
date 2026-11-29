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
}

let activeConversationId: string | null = null;

export function setActiveConversationId(id: string | null) {
  activeConversationId = id;
}

export function getActiveConversationId() {
  return activeConversationId;
}
