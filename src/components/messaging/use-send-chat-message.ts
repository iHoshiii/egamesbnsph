"use client";

import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
  mergeConfirmedMessage,
  postChatMessage,
  type ChatRoomCache,
} from "./chat-message-helpers";

export function useSendChatMessage(conversationId: string, currentUserId: string) {
  const queryClient = useQueryClient();

  const sendMutation = useMutation({
    mutationFn: (body: string) => postChatMessage(conversationId, body),
    onMutate: (body) => {
      const tempId = `temp-${crypto.randomUUID()}`;
      queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) => ({
        ...(old ?? { messages: [], readByUser: {} }),
        messages: [
          ...(old?.messages ?? []),
          { id: tempId, senderId: currentUserId, senderName: "You", body, createdAt: new Date().toISOString(), status: "sending" },
        ],
      }));
      return { tempId };
    },
    onSuccess: (confirmed, _body, ctx) => {
      if (!ctx?.tempId) return;
      queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) =>
        old ? { ...old, messages: mergeConfirmedMessage(old.messages, ctx.tempId, confirmed) } : { messages: [confirmed], readByUser: {} },
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(currentUserId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(currentUserId) });
    },
    onError: (_err, _body, ctx) => {
      if (!ctx?.tempId) return;
      queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) =>
        old ? { ...old, messages: old.messages.map((m) => (m.id === ctx.tempId ? { ...m, status: "failed" } : m)) } : old,
      );
    },
  });

  return useCallback(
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
}
