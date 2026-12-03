"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { canUnsendMessage } from "@/lib/utils/automated-message";
import { removeMessageAction } from "@/app/actions/messaging-delete";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ChatMessageItem, ChatRoomCache } from "@/types/messaging";

interface RemoveMessageDialogProps {
  message: ChatMessageItem | null;
  openedAtMs: number;
  conversationId: string;
  currentUserId: string;
  onClose: () => void;
}

export function RemoveMessageDialog({
  message,
  openedAtMs,
  conversationId,
  currentUserId,
  onClose,
}: RemoveMessageDialogProps) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const isMine = Boolean(message && message.senderId === currentUserId);
  const withinWindow = Boolean(message && canUnsendMessage(message.createdAt, openedAtMs));
  const canUnsend = Boolean(isMine && message && !message.unsent && withinWindow);
  const unsendExpired = Boolean(isMine && message && !message.unsent && !withinWindow);

  async function handleRemove(mode: "FOR_ME" | "FOR_EVERYONE") {
    if (!message || busy) return;
    setBusy(true);
    const res = await removeMessageAction({ messageId: message.id, mode });
    setBusy(false);
    if ("error" in res && res.error) { toast.error(res.error); return; }

    queryClient.setQueryData<ChatRoomCache>(queryKeys.chat(conversationId), (old) => {
      if (!old) return old;
      if (mode === "FOR_ME") {
        return { ...old, messages: old.messages.filter((m) => m.id !== message.id) };
      }
      return {
        ...old,
        messages: old.messages.map((m) =>
          m.id === message.id ? { ...m, body: "Message unsent", unsent: true } : m,
        ),
      };
    });
    void queryClient.invalidateQueries({ queryKey: queryKeys.conversations(currentUserId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.transactions(currentUserId) });
    toast.success(mode === "FOR_EVERYONE" ? "Message unsent for everyone." : "Message removed for you.");
    onClose();
  }

  return (
    <Dialog open={Boolean(message)} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Remove Message</DialogTitle>
          <DialogDescription>
            {canUnsend
              ? "Unsend for everyone (available within 15 minutes), or permanently remove this message for yourself anytime."
              : unsendExpired
                ? "The 15-minute window to unsend for everyone has passed. You can still permanently remove this message for yourself anytime."
                : "This message will be permanently removed from your view only. Other participants can still see it."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 pt-2">
          {canUnsend && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={busy}
              onClick={() => handleRemove("FOR_EVERYONE")}
              className="w-full"
            >
              Unsend for everyone
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => handleRemove("FOR_ME")}
            className="w-full"
          >
            Remove for you
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onClose} className="w-full">
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
