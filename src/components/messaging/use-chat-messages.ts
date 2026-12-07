"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  getActiveConversationId,
  setActiveConversationId,
  type ChatMessageItem,
  type ChatParticipant,
} from "./chat-sync";
import {
  applyReadTimestamp,
  clearListUnreadCache,
  extractInitialReads,
  fetchChatRoom,
  mergeIncomingMessage,
  postMarkRead,
  type ChatRoomCache,
} from "./chat-message-helpers";
import { writeLocalChatCache } from "./chat-local-cache";
import { getParticipantLabel, subscribeChatRoomDb } from "./chat-realtime-db";
import { useSendChatMessage } from "./use-send-chat-message";

export type { ChatMessageItem, ChatParticipant };

export function useChatMessages(
  conversationId: string,
  currentUserId: string,
  initialMessages?: ChatMessageItem[],
  participants: Record<string, ChatParticipant> = {},
  onIncomingSender?: (userId: string) => void,
  onLocalRead?: (lastReadAt: string) => void,
  initialCache?: ChatRoomCache | null,
) {
  const queryClient = useQueryClient();
  const participantsRef = useRef(participants);
  const incomingRef = useRef(onIncomingSender);
  const localReadRef = useRef(onLocalRead);

  const { data, isPending, isFetching, isFetchedAfterMount } = useQuery({
    queryKey: queryKeys.chat(conversationId),
    queryFn: () => fetchChatRoom(conversationId),
    initialData: initialCache
      ? () => initialCache
      : initialMessages
        ? () => ({ messages: initialMessages, readByUser: extractInitialReads(participants), participants })
        : undefined,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });

  const resolvedParticipants = data?.participants ?? participants;
  const sendMessage = useSendChatMessage(conversationId, currentUserId);
  const lastIncomingId =
    [...(data?.messages ?? [])].reverse().find((m) => m.senderId !== currentUserId && !m.id.startsWith("temp-"))?.id ?? null;
  const syncedIncomingRef = useRef<string | null>(null);

  useEffect(() => {
    participantsRef.current = resolvedParticipants;
    incomingRef.current = onIncomingSender;
    localReadRef.current = onLocalRead;
  }, [resolvedParticipants, onIncomingSender, onLocalRead]);

  // Persist latest messages in browser localStorage so reopening any chat shows old messages in 0ms
  useEffect(() => {
    if (data && data.messages.length > 0) {
      writeLocalChatCache(currentUserId, conversationId, data);
    }
  }, [currentUserId, conversationId, data]);

  const applyReadUpdate = useCallback(
    (userId: string, lastReadAt: string) => {
      queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) => {
        const base = old ?? { messages: [], readByUser: {} };
        const nextReads = applyReadTimestamp(base.readByUser, userId, lastReadAt);
        return nextReads === base.readByUser ? base : { ...base, readByUser: nextReads };
      });
    },
    [conversationId, queryClient],
  );

  const syncRead = useCallback(async () => {
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    await Promise.all([
      queryClient.cancelQueries({ queryKey: queryKeys.conversations(currentUserId) }),
      queryClient.cancelQueries({ queryKey: queryKeys.transactions(currentUserId) }),
    ]);
    clearListUnreadCache(queryClient, currentUserId, conversationId);
    const { lastReadAt, counts } = await postMarkRead(conversationId);
    clearListUnreadCache(queryClient, currentUserId, conversationId);
    if (counts) queryClient.setQueryData(queryKeys.unreadMessages(currentUserId), counts);
    if (lastReadAt) localReadRef.current?.(lastReadAt);
    void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(currentUserId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(currentUserId) });
  }, [conversationId, currentUserId, queryClient]);

  useEffect(() => {
    setActiveConversationId(conversationId);
    void syncRead();

    const handleVisible = () => {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey: queryKeys.chat(conversationId) });
        void syncRead();
      }
    };
    document.addEventListener("visibilitychange", handleVisible);

    const unsubscribe = subscribeChatRoomDb({
      conversationId,
      currentUserId,
      getParticipantName: (uid) => getParticipantLabel(participantsRef.current, uid),
      onSubscribed: () => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.chat(conversationId) });
      },
      onMessage: (incoming) => {
        queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) => {
          const base = old ?? { messages: [], readByUser: {} };
          return { ...base, messages: mergeIncomingMessage(base.messages, incoming, currentUserId) };
        });
        if (incoming.senderId !== currentUserId) {
          incomingRef.current?.(incoming.senderId);
          void syncRead();
        }
      },
      onMemberRead: applyReadUpdate,
    });

    return () => {
      document.removeEventListener("visibilitychange", handleVisible);
      if (getActiveConversationId() === conversationId) setActiveConversationId(null);
      unsubscribe();
    };
  }, [conversationId, currentUserId, queryClient, applyReadUpdate, syncRead]);

  // Mark read again whenever a newer message from another user arrives via HTTP refetch while room is open
  useEffect(() => {
    if (!lastIncomingId || syncedIncomingRef.current === lastIncomingId) return;
    syncedIncomingRef.current = lastIncomingId;
    void syncRead();
  }, [lastIncomingId, syncRead]);

  const messages = data?.messages ?? [];
  return {
    messages,
    readByUser: data?.readByUser ?? {},
    participants: resolvedParticipants,
    isLoading: isPending && !data,
    isSyncing: isFetching && !isFetchedAfterMount && messages.length > 0,
    sendMessage,
    applyReadUpdate,
  };
}
