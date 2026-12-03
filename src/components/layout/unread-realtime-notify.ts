import type { QueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { queryKeys } from "@/lib/query-keys";
import { formatChatPreview, parseChatImageMessage } from "@/lib/utils/chat-image";
import { isAutomatedMessage } from "@/lib/utils/automated-message";
import type { ChatRoomCache } from "@/components/messaging/chat-message-helpers";
import type { TransactionListItem } from "@/types/transaction";
import { showNavToast } from "./realtime-toast";

const nameCache = new Map<string, string>();
const midmanCache = new Map<string, string>();

export async function resolveActorTag(
  supabase: SupabaseClient,
  queryClient: QueryClient,
  actorUserId?: string | null,
  conversationId?: string,
): Promise<string> {
  if (!actorUserId) return "Someone";
  const cachedName = nameCache.get(actorUserId);
  if (cachedName) return `@${cachedName}`;
  if (conversationId) {
    const room = queryClient.getQueryData<ChatRoomCache>(queryKeys.chat(conversationId));
    const localName = room?.participants?.[actorUserId]?.name;
    if (localName) {
      nameCache.set(actorUserId, localName);
      return `@${localName}`;
    }
  }
  const { data } = await supabase
    .from("user_profiles")
    .select("display_name, username")
    .eq("user_id", actorUserId)
    .maybeSingle();
  const resolved = data?.display_name || data?.username || "User";
  nameCache.set(actorUserId, resolved);
  return `@${resolved}`;
}

export async function resolveMidmanTag(
  supabase: SupabaseClient,
  midmanProfileId?: string | null,
): Promise<string> {
  if (!midmanProfileId) return "Midman";
  const cached = midmanCache.get(midmanProfileId);
  if (cached) return `@${cached}`;
  const { data } = await supabase
    .from("midman_profiles")
    .select("display_name")
    .eq("id", midmanProfileId)
    .maybeSingle();
  const resolved = data?.display_name || "Midman";
  midmanCache.set(midmanProfileId, resolved);
  return `@${resolved}`;
}

const EVENT_TEXT: Record<string, { kind: "info" | "success" | "error"; verb: string }> = {
  FLOW_ACKNOWLEDGED: { kind: "info", verb: "confirmed the transaction process." },
  FEE_PAYER_CONFIRMED: { kind: "info", verb: "confirmed the midman fee split." },
  PAYMENT_VERIFIED: { kind: "success", verb: "verified the payment." },
  PAYMENT_REJECTED: { kind: "error", verb: "rejected the payment receipt." },
  SWAP_HOLD_AGREED: { kind: "info", verb: "confirmed whose account will be held." },
  SWAP_MIDMAN_EMAIL: { kind: "info", verb: "sent the hold email address." },
  SWAP_T1_REBIND_REQUESTED: { kind: "info", verb: "confirmed rebind requested." },
  SWAP_MIDMAN_HOLD_CONFIRMED: { kind: "success", verb: "confirmed the account is on hold." },
  SWAP_T2_SURRENDERED: { kind: "info", verb: "confirmed the account is bound." },
  SWAP_T1_CONFIRMED: { kind: "success", verb: "confirmed account received." },
  SWAP_T2_EMAIL: { kind: "info", verb: "sent their email address for release." },
  SWAP_MIDMAN_RELEASED: { kind: "success", verb: "released the held account." },
  BOTH_CONFIRMED_DONE: { kind: "success", verb: "confirmed the transaction as done." },
  SWAP_ACCOUNTS_DONE: { kind: "success", verb: "confirmed receiving the swapped account." },
  SELLER_PAYOUT_SUBMITTED: { kind: "info", verb: "submitted payout details." },
  PAYOUT_SENT: { kind: "success", verb: "sent the payout receipt." },
  COMPLETED: { kind: "success", verb: "confirmed payout and completed the transaction." },
  TRANSACTION_COMPLETED: { kind: "success", verb: "confirmed and completed the transaction." },
};

export async function notifyIncomingMessage(params: {
  supabase: SupabaseClient;
  queryClient: QueryClient;
  userId: string;
  conversationId: string;
  senderId: string;
  body: string;
  go: (url: string) => void;
}) {
  if (isAutomatedMessage(params.body)) return;
  const tag = await resolveActorTag(params.supabase, params.queryClient, params.senderId, params.conversationId);
  const txs = params.queryClient.getQueryData<TransactionListItem[]>(queryKeys.transactions(params.userId));
  const matchTx = txs?.find((t) => t.conversationId === params.conversationId);
  const href = matchTx ? `/transactions/${matchTx.id}` : `/messages/${params.conversationId}`;
  const img = parseChatImageMessage(params.body);
  const preview = img ? (img.caption ? `sent a photo: ${img.caption}` : "sent a photo.") : `sent a message: ${formatChatPreview(params.body)}`;
  const clipped = preview.length > 72 ? `${preview.slice(0, 69)}...` : preview;
  showNavToast("info", `${tag} ${clipped}`, href, params.go);
}

export async function notifyTransactionEvent(params: {
  supabase: SupabaseClient;
  queryClient: QueryClient;
  userId: string;
  transactionId?: string;
  actorId?: string | null;
  eventType?: string;
  summary?: string | null;
  go: (url: string) => void;
}) {
  if (!params.transactionId || !params.actorId || params.actorId === params.userId || !params.eventType) return;
  const meta = EVENT_TEXT[params.eventType];
  if (!meta) return;
  const tag = await resolveActorTag(params.supabase, params.queryClient, params.actorId);

  if (params.eventType === "PAYMENT_VERIFIED" || params.eventType === "PAYMENT_REJECTED") {
    const match = params.summary?.match(/^Payment from @(.+?) has been (?:verified|rejected)/i);
    const payerName = match?.[1]?.trim();
    if (payerName) {
      const myTag = await resolveActorTag(params.supabase, params.queryClient, params.userId);
      const isMine = myTag.slice(1).trim().toLowerCase() === payerName.toLowerCase();
      const action = params.eventType === "PAYMENT_VERIFIED" ? "verified" : "rejected";
      const text = isMine
        ? `Your payment was ${action} by ${tag}.`
        : `The payment of @${payerName} was ${action} by ${tag}.`;
      showNavToast(meta.kind, text, `/transactions/${params.transactionId}`, params.go);
      return;
    }
  }

  showNavToast(meta.kind, `${tag} ${meta.verb}`, `/transactions/${params.transactionId}`, params.go);
}
