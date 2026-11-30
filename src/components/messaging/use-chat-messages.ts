"use client";

import { useCallback, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  getActiveConversationId,
  setActiveConversationId,
  type ChatMessageItem,
  type ChatParticipant,
} from "./chat-sync";
import {
  applyReadTimestamp,
  extractInitialReads,
  fetchChatRoom,
  mergeConfirmedMessage,
  mergeIncomingMessage,
  postChatMessage,
  postMarkRead,
  type ChatRoomCache,
} from "./chat-message-helpers";
import { getParticipantLabel, subscribeChatRoomDb } from "./chat-realtime-db";

export type { ChatMessageItem, ChatParticipant };

export function useChatMessages(
  conversationId: string,
  currentUserId: string,
  initialMessages: ChatMessageItem[],
  participants: Record<string, ChatParticipant>,
  onIncomingSender?: (userId: string) => void,
  onLocalRead?: (lastReadAt: string) => void,
) {
  const queryClient = useQueryClient();
  const participantsRef = useRef(participants);
  const incomingRef = useRef(onIncomingSender);
  const localReadRef = useRef(onLocalRead);

  useEffect(() => {
    participantsRef.current = participants;
    incomingRef.current = onIncomingSender;
    localReadRef.current = onLocalRead;
  }, [participants, onIncomingSender, onLocalRead]);

  const { data } = useQuery({
    queryKey: queryKeys.chat(conversationId),
    queryFn: () => fetchChatRoom(conversationId),
    initialData: () => ({
      messages: initialMessages,
      readByUser: extractInitialReads(participants),
    }),
    staleTime: 60_000,
  });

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

  const sendMutation = useMutation({
    mutationFn: (body: string) => postChatMessage(conversationId, body),
    onMutate: (body) => {
      const tempId = `temp-${crypto.randomUUID()}`;
      queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) => {
        const base = old ?? { messages: [], readByUser: {} };
        return {
          ...base,
          messages: [
            ...base.messages,
            { id: tempId, senderId: currentUserId, senderName: "You", body, createdAt: new Date().toISOString(), status: "sending" },
          ],
        };
      });
      return { tempId };
    },
    onSuccess: (confirmed, _body, ctx) => {
      if (!ctx?.tempId) return;
      queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) => {
        if (!old) return { messages: [confirmed], readByUser: {} };
        return { ...old, messages: mergeConfirmedMessage(old.messages, ctx.tempId, confirmed) };
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(currentUserId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(currentUserId) });
    },
    onError: (_err, _body, ctx) => {
      if (!ctx?.tempId) return;
      queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) => {
        if (!old) return old;
        return { ...old, messages: old.messages.map((m) => (m.id === ctx.tempId ? { ...m, status: "failed" } : m)) };
      });
    },
  });

  const sendMessage = useCallback(
    async (body: string): Promise<{ error?: string }> => {
      try {
        await sendMutation.mutateAsync(body);
        return {};
      } catch (err) {
        return { error: err instanceof Error ? err.message : "Failed to send message." };
      }
    },
    [sendMutation],
  );

  useEffect(() => {
    let active = true;
    setActiveConversationId(conversationId);

    const syncRead = async () => {
      const { lastReadAt, counts } = await postMarkRead(conversationId);
      if (!active) return;
      if (counts) queryClient.setQueryData(queryKeys.unreadMessages(currentUserId), counts);
      if (lastReadAt) localReadRef.current?.(lastReadAt);
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(currentUserId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(currentUserId) });
    };
    void syncRead();

    const unsubscribe = subscribeChatRoomDb({
      conversationId,
      currentUserId,
      getParticipantName: (uid) => getParticipantLabel(participantsRef.current, uid),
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
      active = false;
      if (getActiveConversationId() === conversationId) setActiveConversationId(null);
      unsubscribe();
    };
  }, [conversationId, currentUserId, queryClient, applyReadUpdate]);

  return { messages: data.messages, readByUser: data.readByUser, sendMessage, applyReadUpdate };
}
