"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { queryKeys } from "@/lib/query-keys";
import { deleteConversationAction } from "@/app/actions/messaging-delete";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ConversationListItem } from "@/types/messaging";

interface DeleteConversationButtonProps {
  conversationId: string;
  currentUserId: string;
  onDeleted: () => void;
}

export function DeleteConversationButton({
  conversationId,
  currentUserId,
  onDeleted,
}: DeleteConversationButtonProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    const res = await deleteConversationAction(conversationId);
    setBusy(false);
    if ("error" in res && res.error) { toast.error(res.error); return; }
    queryClient.setQueryData<ConversationListItem[]>(
      queryKeys.conversations(currentUserId),
      (old) => old?.filter((c) => c.id !== conversationId) ?? [],
    );
    void queryClient.invalidateQueries({ queryKey: queryKeys.unreadMessages(currentUserId) });
    toast.success("Conversation deleted.");
    setOpen(false);
    onDeleted();
    router.refresh();
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        title="Delete conversation"
        aria-label="Delete conversation"
        className="h-8 w-8 text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="h-4 w-4" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Conversation?</DialogTitle>
            <DialogDescription>
              This removes the conversation and its messages from your inbox. The other person will still keep their copy.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" size="sm" disabled={busy} onClick={handleConfirm}>
              {busy ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
