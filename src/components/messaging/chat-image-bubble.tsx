"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChatMentionText } from "./chat-mention-text";

interface ChatImageBubbleProps {
  imageUrl: string;
  caption: string;
  participantNames: string[];
  currentUserName?: string | null;
  isMine: boolean;
  sending?: boolean;
}

export function ChatImageBubble({
  imageUrl,
  caption,
  participantNames,
  currentUserName,
  isMine,
  sending = false,
}: ChatImageBubbleProps) {
  const [open, setOpen] = useState(false);

  // eslint-disable-next-line @next/next/no-img-element
  const thumb = <img src={imageUrl} alt="Chat photo" className="max-h-60 w-full rounded-xl object-cover" />;
  // eslint-disable-next-line @next/next/no-img-element
  const fullImg = <img src={imageUrl} alt="Chat photo" className="max-h-[80vh] w-full rounded-lg bg-black/40 object-contain" />;

  return (
    <>
      <div
        className={`max-w-[78%] overflow-hidden rounded-2xl ${
          caption ? (isMine ? "bg-cta text-cta-foreground" : "bg-muted text-foreground") : "bg-transparent"
        } ${sending ? "opacity-75" : ""}`}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="block w-full cursor-pointer overflow-hidden transition-opacity hover:opacity-90"
        >
          {thumb}
        </button>
        {caption && (
          <p className="whitespace-pre-wrap break-words px-3 py-1.5 text-left text-sm">
            <ChatMentionText text={caption} participantNames={participantNames} currentUserName={currentUserName} onYellowBubble={isMine} />
          </p>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-base">Photo</DialogTitle>
          </DialogHeader>
          {fullImg}
        </DialogContent>
      </Dialog>
    </>
  );
}
