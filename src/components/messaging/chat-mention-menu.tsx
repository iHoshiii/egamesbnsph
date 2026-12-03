"use client";

import { Users } from "lucide-react";
import { ChatAvatar } from "./chat-avatar";
import type { ChatParticipant } from "./chat-sync";

export interface MentionOption extends ChatParticipant {
  isEveryone?: boolean;
  subtitle?: string;
}

interface ChatMentionMenuProps {
  candidates: MentionOption[];
  activeIdx: number;
  onSelect: (option: MentionOption) => void;
}

export function ChatMentionMenu({ candidates, activeIdx, onSelect }: ChatMentionMenuProps) {
  return (
    <div className="absolute bottom-full left-3 right-14 z-20 mb-1.5 overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-lg">
      {candidates.map((person, idx) => (
        <button
          key={person.id}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onSelect(person);
          }}
          className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
            idx === activeIdx
              ? "bg-muted font-semibold text-foreground"
              : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
          }`}
        >
          {person.isEveryone ? (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cta/15 text-cta">
              <Users className="h-3 w-3" />
            </span>
          ) : (
            <ChatAvatar id={person.id} name={person.name} avatarUrl={person.avatarUrl} size="xs" />
          )}
          <span className="truncate">{person.isEveryone ? "@everyone" : person.name}</span>
          {person.subtitle && (
            <span className="ml-auto truncate text-[10px] font-normal text-muted-foreground">
              {person.subtitle}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
