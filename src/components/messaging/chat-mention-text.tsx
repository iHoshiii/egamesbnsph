"use client";

import { Fragment } from "react";
import Link from "next/link";

interface ChatMentionTextProps {
  text: string;
  participantNames: string[];
  currentUserName?: string | null;
  onYellowBubble?: boolean;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderLinks(segment: string, onYellowBubble: boolean) {
  if (!segment.includes("/midmen/") && !segment.includes("](/")) return segment;
  const parts = segment.split(/(\[[^\]]+\]\(\/[a-zA-Z0-9/_#-]+\)|\/midmen\/[a-zA-Z0-9-]+(?:#[a-zA-Z0-9-]+)?)/g);
  return parts.map((part, idx) => {
    if (idx % 2 !== 1) return <Fragment key={idx}>{part}</Fragment>;
    const md = part.match(/^\[([^\]]+)\]\((\/[a-zA-Z0-9/_#-]+)\)$/);
    const href = md ? md[2] : part;
    const label = md ? md[1] : part;
    return (
      <Link
        key={idx}
        href={href}
        onClick={(e) => e.stopPropagation()}
        className={onYellowBubble ? "font-bold underline" : "font-semibold text-cta underline"}
      >
        {label}
      </Link>
    );
  });
}

function renderMentions(
  segment: string,
  pattern: RegExp | null,
  onYellowBubble: boolean,
  meKey: string | null,
) {
  if (!pattern || !segment.includes("@")) return renderLinks(segment, onYellowBubble);
  const parts = segment.split(pattern);
  return parts.map((part, idx) => {
    if (idx % 2 !== 1) return <Fragment key={idx}>{renderLinks(part, onYellowBubble)}</Fragment>;
    const isMe = Boolean(meKey && part.slice(1).trim().toLowerCase() === meKey);
    const mentionClass = onYellowBubble
      ? "rounded bg-black/15 px-1 font-bold"
      : isMe
        ? "rounded bg-cta/15 px-1 font-semibold text-cta"
        : "font-semibold text-foreground";
    return <span key={idx} className={mentionClass}>{part}</span>;
  });
}

export function ChatMentionText({
  text,
  participantNames,
  currentUserName,
  onYellowBubble = false,
}: ChatMentionTextProps) {
  const meKey = currentUserName?.trim().toLowerCase() || null;
  const uniqueNames = [...new Set(participantNames.map((n) => n.trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length);
  const mentionPattern =
    uniqueNames.length > 0
      ? new RegExp(`(@(?:${uniqueNames.map(escapeRegex).join("|")}))(?=$|[\\s.,!?:;)])`, "gi")
      : null;

  if (!text.includes("**")) {
    return <>{renderMentions(text, mentionPattern, onYellowBubble, meKey)}</>;
  }

  const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {boldParts.map((part, idx) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={idx} className={onYellowBubble ? "font-bold text-cta-foreground" : "font-bold text-foreground"}>
            {renderMentions(part.slice(2, -2), mentionPattern, onYellowBubble, meKey)}
          </strong>
        ) : (
          <Fragment key={idx}>{renderMentions(part, mentionPattern, onYellowBubble, meKey)}</Fragment>
        ),
      )}
    </>
  );
}
