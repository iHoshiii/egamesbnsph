export const queryKeys = {
  unreadMessages: (userId: string) => ["unread-messages", userId] as const,
  conversations: (userId: string) => ["conversations", userId] as const,
  transactions: (userId: string) => ["transactions", userId] as const,
  chat: (conversationId: string) => ["chat", conversationId] as const,
  chatMeta: (conversationId: string) => ["chat-meta", conversationId] as const,
  proposal: (conversationId: string) => ["proposal", conversationId] as const,
  transaction: (transactionId: string) => ["transaction", transactionId] as const,
  adminOpenReports: () => ["admin-open-reports"] as const,
};
