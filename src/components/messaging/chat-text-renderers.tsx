"use client";

import { Fragment } from "react";
import Link from "next/link";
import { NON_EMPHASIS_ACRONYMS, SYSTEM_TERM_PATTERN } from "@/lib/constants/system-highlight";

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderSystemTerms(segment: string, boldClass: string) {
  const parts = segment.split(SYSTEM_TERM_PATTERN);
  if (parts.length === 1) return segment;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? <strong key={idx} className={boldClass}>{part}</strong> : <Fragment key={idx}>{part}</Fragment>,
  );
}

function renderPlain(segment: string, onYellowBubble: boolean, boldAllCaps: boolean) {
  if (!boldAllCaps) return segment;
  const boldClass = onYellowBubble ? "font-bold text-cta-foreground" : "font-bold text-foreground";
  const parts = segment.split(/\b([A-Z]{2,}(?:\s+[A-Z]{2,})*)\b/g);
  if (parts.length === 1) return renderSystemTerms(segment, boldClass);
  return parts.map((part, idx) =>
    idx % 2 === 1 && !NON_EMPHASIS_ACRONYMS.has(part) ? (
      <strong key={idx} className={boldClass}>{part}</strong>
    ) : (
      <Fragment key={idx}>{renderSystemTerms(part, boldClass)}</Fragment>
    ),
  );
}

function renderLinks(
  segment: string,
  onYellowBubble: boolean,
  boldAllCaps: boolean,
  onOpenGuide: (sectionId: string | null) => void,
) {
  if (!segment.includes("/midmen/") && !segment.includes("](/")) {
    return renderPlain(segment, onYellowBubble, boldAllCaps);
  }
  const parts = segment.split(/(\[[^\]]+\]\(\/[a-zA-Z0-9/_#-]+\)|\/midmen\/[a-zA-Z0-9-]+(?:#[a-zA-Z0-9-]+)?)/g);
  return parts.map((part, idx) => {
    if (idx % 2 !== 1) return <Fragment key={idx}>{renderPlain(part, onYellowBubble, boldAllCaps)}</Fragment>;
    const md = part.match(/^\[([^\]]+)\]\((\/[a-zA-Z0-9/_#-]+)\)$/);
    const href = md ? md[2] : part;
    const label = md ? md[1] : part;
    const cls = onYellowBubble ? "font-bold underline" : "font-semibold text-cta underline";
    if (href.startsWith("/guides/binding")) {
      const hashIdx = href.indexOf("#");
      const sectionId = hashIdx >= 0 ? href.slice(hashIdx + 1) : null;
      return (
        <span
          key={idx}
          role="button"
          tabIndex={0}
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); onOpenGuide(sectionId); }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.stopPropagation(); e.preventDefault(); onOpenGuide(sectionId);
            }
          }}
          className={`cursor-pointer ${cls}`}
        >
          {label}
        </span>
      );
    }
    return (
      <Link key={idx} href={href} onClick={(e) => e.stopPropagation()} className={cls}>
        {label}
      </Link>
    );
  });
}

export function renderMentions(
  segment: string,
  pattern: RegExp | null,
  onYellowBubble: boolean,
  meKey: string | null,
  boldAllCaps: boolean,
  onOpenGuide: (sectionId: string | null) => void,
) {
  if (!pattern || !segment.includes("@")) return renderLinks(segment, onYellowBubble, boldAllCaps, onOpenGuide);
  const parts = segment.split(pattern);
  return parts.map((part, idx) => {
    if (idx % 2 !== 1) return <Fragment key={idx}>{renderLinks(part, onYellowBubble, boldAllCaps, onOpenGuide)}</Fragment>;
    const mentionName = part.slice(1).trim().toLowerCase();
    const isMe = Boolean(
      (!onYellowBubble && mentionName === "everyone") || (meKey && mentionName === meKey),
    );
    const mentionClass = onYellowBubble
      ? "rounded bg-black/15 px-1 font-bold"
      : isMe
        ? "rounded bg-cta/15 px-1 font-semibold text-cta"
        : "font-semibold text-foreground";
    return <span key={idx} className={mentionClass}>{part}</span>;
  });
}
