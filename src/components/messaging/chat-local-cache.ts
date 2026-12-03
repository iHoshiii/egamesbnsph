import type { ChatRoomCache } from "./chat-message-helpers";
import type { TransactionRoomState } from "@/services/transaction-room-view.service";

const MAX_CACHED_MESSAGES = 60;

function chatKey(userId: string, conversationId: string) {
  return `egamesbnsph:chat:v1:${userId}:${conversationId}`;
}

function txKey(userId: string, transactionId: string) {
  return `egamesbnsph:tx:v1:${userId}:${transactionId}`;
}

export function readLocalChatCache(
  userId: string,
  conversationId: string,
): ChatRoomCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(chatKey(userId, conversationId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ChatRoomCache;
    return Array.isArray(parsed?.messages) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLocalChatCache(
  userId: string,
  conversationId: string,
  cache: ChatRoomCache,
) {
  if (typeof window === "undefined") return;
  try {
    const trimmed: ChatRoomCache = {
      ...cache,
      messages: cache.messages
        .filter((m) => m.status !== "sending" && m.status !== "failed")
        .slice(-MAX_CACHED_MESSAGES),
    };
    window.localStorage.setItem(chatKey(userId, conversationId), JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function readLocalTxCache(
  userId: string,
  transactionId: string,
): TransactionRoomState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(txKey(userId, transactionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TransactionRoomState;
    return parsed?.id === transactionId ? parsed : null;
  } catch {
    return null;
  }
}

export function writeLocalTxCache(
  userId: string,
  transactionId: string,
  room: TransactionRoomState,
) {
  if (typeof window === "undefined") return;
  try {
    const trimmed: TransactionRoomState = {
      ...room,
      initialMessages: room.initialMessages.slice(-MAX_CACHED_MESSAGES),
    };
    window.localStorage.setItem(txKey(userId, transactionId), JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
