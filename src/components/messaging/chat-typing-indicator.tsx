"use client";

import type { ChatParticipant } from "./chat-sync";
import { ChatAvatar } from "./chat-avatar";

export function ChatTypingIndicator({ users }: { users: ChatParticipant[] }) {
  if (users.length === 0) return null;

  return (
    <div className="flex items-end gap-2 pt-2.5">
      <div className="flex -space-x-2">
        {users.map((p) => (
          <ChatAvatar key={p.id} id={p.id} name={p.name} avatarUrl={p.avatarUrl} />
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-2xl bg-muted px-3.5 py-2 text-xs text-muted-foreground">
        <span>
          {users.map((p) => p.name).join(", ")} {users.length > 1 ? "are" : "is"} typing
        </span>
        <span className="inline-flex items-center gap-0.5">
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
        </span>
      </div>
    </div>
  );
}
