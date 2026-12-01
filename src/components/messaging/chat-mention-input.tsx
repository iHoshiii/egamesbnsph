"use client";

import { useRef, useState } from "react";
import { Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChatMentionMenu, type MentionOption } from "./chat-mention-menu";
import { ChatPhotoButtons } from "./chat-photo-buttons";
import type { ChatParticipant } from "./chat-sync";

interface ChatMentionInputProps {
  body: string;
  mentionable: ChatParticipant[];
  photoPreviewUrl?: string | null;
  uploadingPhoto?: boolean;
  onSelectPhoto?: (file: File | null) => void;
  onChange: (value: string) => void;
  onBlur: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

interface MentionMatch {
  start: number;
  end: number;
  query: string;
}

function findActiveMention(text: string, cursor: number): MentionMatch | null {
  const before = text.slice(0, cursor);
  const match = before.match(/(?:^|\s)@([^\s@]*)$/);
  if (!match) return null;
  const query = match[1] ?? "";
  return { start: cursor - query.length - 1, end: cursor, query };
}

export function ChatMentionInput({
  body, mentionable, photoPreviewUrl = null, uploadingPhoto = false, onSelectPhoto, onChange, onBlur, onSubmit,
}: ChatMentionInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [mention, setMention] = useState<MentionMatch | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  // Include @everyone in multi-party rooms (mentionable already excludes the current user)
  const allOptions: MentionOption[] =
    mentionable.length >= 2
      ? [
          {
            id: "__everyone__",
            name: "everyone",
            avatarUrl: null,
            isEveryone: true,
            subtitle: mentionable.map((p) => p.name).join(", "),
          },
          ...mentionable,
        ]
      : mentionable;

  const candidates = mention
    ? allOptions.filter((p) => p.name.toLowerCase().includes(mention.query.toLowerCase()))
    : [];
  const showMenu = Boolean(mention && candidates.length > 0);
  const safeIdx = candidates.length > 0 ? activeIdx % candidates.length : 0;

  function handleTextChange(value: string, cursor: number) {
    onChange(value);
    const next = findActiveMention(value, cursor);
    setMention(next);
    setActiveIdx(0);
  }

  function insertMention(person: ChatParticipant) {
    if (!mention) return;
    const inserted = `@${person.name} `;
    const nextValue = body.slice(0, mention.start) + inserted + body.slice(mention.end);
    const nextCursor = mention.start + inserted.length;
    onChange(nextValue);
    setMention(null);
    setActiveIdx(0);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(nextCursor, nextCursor);
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showMenu) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((prev) => (prev + 1) % candidates.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((prev) => (prev - 1 + candidates.length) % candidates.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      insertMention(candidates[safeIdx]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setMention(null);
    }
  }

  const previewImg = photoPreviewUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photoPreviewUrl} alt="Selected photo" className="h-14 w-14 rounded-lg border object-cover" />
  ) : null;

  return (
    <div className="border-t">
      {previewImg && (
        <div className="flex items-center gap-2 border-b bg-muted/20 px-3 py-2">
          <div className="relative">
            {previewImg}
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => onSelectPhoto?.(null)}
              className="absolute -top-1.5 -right-1.5 rounded-full bg-destructive p-0.5 text-white shadow"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
          <span className="text-xs text-muted-foreground">
            {uploadingPhoto ? "Uploading photo..." : "Ready to send (add optional caption)"}
          </span>
        </div>
      )}

      <form onSubmit={onSubmit} className="relative flex items-center gap-1.5 p-3">
        {showMenu && (
          <ChatMentionMenu candidates={candidates} activeIdx={safeIdx} onSelect={insertMention} />
        )}

        {onSelectPhoto && <ChatPhotoButtons disabled={uploadingPhoto} onSelectPhoto={onSelectPhoto} />}

        <Input
          ref={inputRef}
          value={body}
          onChange={(e) => handleTextChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
          onKeyDown={handleKeyDown}
          onBlur={() => { setMention(null); onBlur(); }}
          placeholder="Aa (type @ to mention)"
          disabled={uploadingPhoto}
        />
        <Button type="submit" size="icon" disabled={uploadingPhoto || (!body.trim() && !photoPreviewUrl)}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
