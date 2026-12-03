import { parseChatImageMessage } from "./chat-image";
import { isSystemMessage } from "./transaction-messages";

const AUTOMATED_PREFIXES = [
  "Payment from ",
  "Midman verified ",
  "Midman rejected ",
  "Uploaded payment receipt",
  "Uploaded midman fee payment receipt",
  "Transaction started!\n",
  "Both parties confirmed!\n",
  "Both accounts are swapped and confirmed!\n",
  "Payout Details (",
  "Accepted the midman proposal. Transaction room is ready.",
  "Declined the midman proposal.",
];

const AUTOMATED_SNIPPETS = [
  "payment is now on hold. You can now release the account",
  "please rebind your account to this email address:",
  "please rebind the held account to my email address:",
  "I have sent your payment. Please confirm once you receive it.",
  "and egamesbnsph! Consider rating and leaving a comment here:",
  ". Click Check above to ",
];

export const MESSAGE_UNSEND_WINDOW_MS = 15 * 60 * 1000;

export function canUnsendMessage(createdAt: Date | string, nowMs: number = Date.now()): boolean {
  const sentMs = typeof createdAt === "string" ? Date.parse(createdAt) : createdAt.getTime();
  if (Number.isNaN(sentMs)) return false;
  return nowMs - sentMs <= MESSAGE_UNSEND_WINDOW_MS;
}

export function isAutomatedMessage(body: string): boolean {
  if (isSystemMessage(body)) return true;
  const img = parseChatImageMessage(body);
  const text = img ? img.caption : body;
  if (!text) return false;
  return (
    AUTOMATED_PREFIXES.some((prefix) => text.startsWith(prefix)) ||
    AUTOMATED_SNIPPETS.some((snippet) => text.includes(snippet))
  );
}
