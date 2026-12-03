import type {
  ChatMessageItem,
  ChatParticipant,
  MessageDeliveryStatus,
  UnreadCounts,
} from "@/types/messaging";
export type {
  ChatMessageItem,
  ChatParticipant,
  MessageDeliveryStatus,
  UnreadCounts,
};

let activeConversationId: string | null = null;

export function setActiveConversationId(id: string | null) {
  activeConversationId = id;
}

export function getActiveConversationId() {
  return activeConversationId;
}
