"use client";

import { Fragment, useState } from "react";
import { BindingGuideDialog } from "./binding-guide-dialog";
import { escapeRegex, renderMentions } from "./chat-text-renderers";

interface ChatMentionTextProps {
  text: string;
  participantNames: string[];
  currentUserName?: string | null;
  onYellowBubble?: boolean;
  boldAllCaps?: boolean;
}

export function ChatMentionText({
  text,
  participantNames,
  currentUserName,
  onYellowBubble = false,
  boldAllCaps = false,
}: ChatMentionTextProps) {
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideSection, setGuideSection] = useState<string | null>(null);
  const openGuide = (sectionId: string | null) => {
    setGuideSection(sectionId);
    setGuideOpen(true);
  };
  const meKey = currentUserName?.trim().toLowerCase() || null;
  const uniqueNames = [...new Set([...participantNames.map((n) => n.trim()).filter(Boolean), "everyone"])]
    .sort((a, b) => b.length - a.length);
  const mentionPattern = new RegExp(
    `(@(?:${uniqueNames.map(escapeRegex).join("|")}))(?=$|'s|[\\s.,!?:;)])`,
    "gi",
  );

  const hasGuideLink = text.includes("/guides/binding");
  const content = !text.includes("**")
    ? renderMentions(text, mentionPattern, onYellowBubble, meKey, boldAllCaps, openGuide)
    : text.split(/(\*\*[^*]+\*\*)/g).map((part, idx, boldParts) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={idx} className={onYellowBubble ? "font-bold text-cta-foreground" : "font-bold text-foreground"}>
              {renderMentions(part.slice(2, -2), mentionPattern, onYellowBubble, meKey, false, openGuide)}
            </strong>
          );
        }
        // Keep the body line immediately after **NOTE:** plain so only NOTE: is bolded
        if (boldAllCaps && boldParts[idx - 1] === "**NOTE:**") {
          const nl = part.indexOf("\n");
          const noteLine = nl === -1 ? part : part.slice(0, nl);
          const rest = nl === -1 ? "" : part.slice(nl);
          return (
            <Fragment key={idx}>
              {renderMentions(noteLine, mentionPattern, onYellowBubble, meKey, false, openGuide)}
              {rest && renderMentions(rest, mentionPattern, onYellowBubble, meKey, true, openGuide)}
            </Fragment>
          );
        }
        return (
          <Fragment key={idx}>
            {renderMentions(part, mentionPattern, onYellowBubble, meKey, boldAllCaps, openGuide)}
          </Fragment>
        );
      });

  return (
    <>
      {content}
      {hasGuideLink && (
        <BindingGuideDialog open={guideOpen} sectionId={guideSection} onOpenChange={setGuideOpen} />
      )}
    </>
  );
}
