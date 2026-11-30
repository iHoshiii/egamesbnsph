"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatMentionInput } from "./chat-mention-input";
import type { ChatParticipant } from "./chat-sync";

export interface ChatFooterAction {
  label: string;
  note: string;
  busy?: boolean;
  onClick: () => void;
  secondaryLabel?: string;
  onSecondaryClick?: () => void;
}

interface ChatRoomFooterProps {
  body: string;
  mentionable?: ChatParticipant[];
  photoPreviewUrl?: string | null;
  uploadingPhoto?: boolean;
  onSelectPhoto?: (file: File | null) => void;
  lockedRedirect?: { href: string; label: string; note?: string } | null;
  footerAction?: ChatFooterAction | null;
  onChange: (value: string) => void;
  onBlur: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ChatRoomFooter({
  body,
  mentionable = [],
  photoPreviewUrl = null,
  uploadingPhoto = false,
  onSelectPhoto,
  lockedRedirect,
  footerAction,
  onChange,
  onBlur,
  onSubmit,
}: ChatRoomFooterProps) {
  if (lockedRedirect) {
    return (
      <div className="space-y-2 border-t bg-muted/30 p-3 text-center">
        <p className="text-xs text-muted-foreground">
          {lockedRedirect.note ?? "Transaction confirmed. Direct chat is now locked so all communication continues with your midman."}
        </p>
        <Link href={lockedRedirect.href} className="block">
          <Button type="button" className="w-full gap-1.5">
            <ShieldCheck className="h-4 w-4" />
            {lockedRedirect.label}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    );
  }

  if (footerAction) {
    return (
      <div className="space-y-2 border-t bg-muted/30 p-3 text-center">
        <p className="text-xs text-muted-foreground">{footerAction.note}</p>
        <div className="flex gap-2">
          <Button
            type="button"
            className="flex-1 gap-1.5"
            disabled={footerAction.busy}
            onClick={footerAction.onClick}
          >
            <CheckCircle2 className="h-4 w-4" />
            {footerAction.label}
          </Button>
          {footerAction.secondaryLabel && footerAction.onSecondaryClick && (
            <Button
              type="button"
              variant="outline"
              className="flex-1 gap-1.5"
              disabled={footerAction.busy}
              onClick={footerAction.onSecondaryClick}
            >
              <XCircle className="h-4 w-4" />
              {footerAction.secondaryLabel}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <ChatMentionInput
      body={body}
      mentionable={mentionable}
      photoPreviewUrl={photoPreviewUrl}
      uploadingPhoto={uploadingPhoto}
      onSelectPhoto={onSelectPhoto}
      onChange={onChange}
      onBlur={onBlur}
      onSubmit={onSubmit}
    />
  );
}
