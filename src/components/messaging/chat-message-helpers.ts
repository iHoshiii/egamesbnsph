import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type {
  ChatMessageItem,
  ChatParticipant,
  UnreadCounts,
} from "./chat-sync";
import type { ActiveProposalView } from "./use-midman-proposal";
import type { ConversationListItem } from "./conversation-read-badge";
import type { TransactionListItem } from "@/services/transaction-list.service";

export interface ChatRoomCache {
  messages: ChatMessageItem[];
  readByUser: Record<string, string>;
  participants?: Record<string, ChatParticipant>;
  isBuyer?: boolean;
  listing?: { id: string; title: string; priceCentavos: number } | null;
  latestProposal?: ActiveProposalView | null;
}

export async function fetchChatRoom(conversationId: string): Promise<ChatRoomCache> {
  const res = await fetch(`/api/messages/${conversationId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load messages.");
  return (await res.json()) as ChatRoomCache;
}

export async function postChatMessage(
  conversationId: string,
  body: string,
): Promise<ChatMessageItem> {
  const res = await fetch("/api/messages/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ conversationId, body }),
    cache: "no-store",
  });
  const data = (await res.json()) as { message?: ChatMessageItem; error?: string };
  if (!res.ok || !data.message) {
    throw new Error(data.error ?? "Failed to send message.");
  }
  return { ...data.message, status: "delivered" };
}

export async function postMarkRead(
  conversationId: string,
): Promise<{ lastReadAt: string | null; counts: UnreadCounts | null }> {
  try {
    const res = await fetch("/api/messages/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId }),
      cache: "no-store",
    });
    if (!res.ok) return { lastReadAt: null, counts: null };
    const data = (await res.json()) as Partial<UnreadCounts> & {
      lastReadAt?: string | null;
    };
    const counts =
      typeof data.direct === "number" && typeof data.transaction === "number"
        ? { direct: data.direct, transaction: data.transaction }
        : null;
    return { lastReadAt: data.lastReadAt ?? null, counts };
  } catch {
    return { lastReadAt: null, counts: null };
  }
}

export function mergeIncomingMessage(
  prev: ChatMessageItem[],
  incoming: ChatMessageItem,
  currentUserId: string,
): ChatMessageItem[] {
  if (prev.some((m) => m.id === incoming.id)) return prev;
  // Swap matching optimistic bubble if Realtime arrives before HTTP response
  if (incoming.senderId === currentUserId) {
    const tempIdx = prev.findIndex(
      (m) => m.status === "sending" && m.body === incoming.body,
    );
    if (tempIdx >= 0) return prev.map((m, i) => (i === tempIdx ? incoming : m));
  }
  return [...prev, incoming];
}

export function mergeConfirmedMessage(
  prev: ChatMessageItem[],
  tempId: string,
  confirmed: ChatMessageItem,
): ChatMessageItem[] {
  if (prev.some((m) => m.id === confirmed.id)) {
    return prev.filter((m) => m.id !== tempId);
  }
  return prev.map((m) => (m.id === tempId ? confirmed : m));
}

export function applyReadTimestamp(
  prev: Record<string, string>,
  userId: string,
  lastReadAt: string,
): Record<string, string> {
  const prevMs = prev[userId] ? Date.parse(prev[userId]) : 0;
  const nextMs = Date.parse(lastReadAt);
  if (Number.isNaN(nextMs) || nextMs <= prevMs) return prev;
  return { ...prev, [userId]: lastReadAt };
}

export function extractInitialReads(
  participants: Record<string, ChatParticipant>,
): Record<string, string> {
  const reads: Record<string, string> = {};
  for (const p of Object.values(participants)) {
    if (p.lastReadAt) reads[p.id] = p.lastReadAt;
  }
  return reads;
}

export function computeSeenByMessage(
  messages: ChatMessageItem[],
  currentUserId: string,
  participants: Record<string, ChatParticipant>,
  readByUser: Record<string, string>,
): Record<string, ChatParticipant[]> {
  const map: Record<string, ChatParticipant[]> = {};
  const others = Object.values(participants).filter((p) => p.id !== currentUserId);

  for (const person of others) {
    const readAt = readByUser[person.id];
    if (!readAt) continue;
    const readMs = Date.parse(readAt);
    if (Number.isNaN(readMs)) continue;

    let latestSeen: ChatMessageItem | null = null;
    for (const msg of messages) {
      if (msg.status === "sending" || msg.status === "failed") continue;
      if (Date.parse(msg.createdAt) <= readMs) latestSeen = msg;
    }
    if (latestSeen && latestSeen.senderId !== person.id) {
      map[latestSeen.id] = [...(map[latestSeen.id] ?? []), person];
    }
  }
  return map;
}

export function clearListUnreadCache(
  queryClient: QueryClient,
  userId: string,
  conversationId: string,
) {
  queryClient.setQueryData<ConversationListItem[]>(queryKeys.conversations(userId), (old) =>
    old?.map((c) =>
      c.id === conversationId
        ? { ...c, unreadCount: 0, readStatus: c.readStatus === "unread_by_me" ? "read_by_me" : c.readStatus }
        : c,
    ),
  );
  queryClient.setQueryData<TransactionListItem[]>(queryKeys.transactions(userId), (old) =>
    old?.map((t) => (t.conversationId === conversationId ? { ...t, unreadCount: 0 } : t)),
  );
}
