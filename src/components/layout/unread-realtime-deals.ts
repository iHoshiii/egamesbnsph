import type { QueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { showNavToast } from "./realtime-toast";
import { resolveActorTag, resolveMidmanTag } from "./unread-realtime-notify";

interface DealNotifyCtx {
  supabase: SupabaseClient;
  queryClient: QueryClient;
  userId: string;
  go: (url: string) => void;
}

export async function notifyProposalInsert(
  ctx: DealNotifyCtx,
  row: { conversation_id?: string; proposed_by_id?: string; status?: string },
) {
  if (row.status !== "PENDING" || row.proposed_by_id === ctx.userId) return;
  const href = row.conversation_id ? `/messages/${row.conversation_id}` : "/messages";
  const tag = await resolveActorTag(ctx.supabase, ctx.queryClient, row.proposed_by_id, row.conversation_id);
  showNavToast("info", `${tag} sent a midman proposal. Click to review.`, href, ctx.go);
}

export async function notifyProposalUpdate(
  ctx: DealNotifyCtx,
  row: { conversation_id?: string; proposed_by_id?: string; buyer_id?: string; seller_id?: string; status?: string },
) {
  if (row.proposed_by_id !== ctx.userId) return;
  const responderId = row.buyer_id === ctx.userId ? row.seller_id : row.buyer_id;
  if (row.status === "ACCEPTED") {
    const tag = await resolveActorTag(ctx.supabase, ctx.queryClient, responderId, row.conversation_id);
    showNavToast("success", `${tag} accepted your midman proposal! Your transaction room is ready.`, "/transactions", ctx.go);
  } else if (row.status === "REJECTED") {
    const href = row.conversation_id ? `/messages/${row.conversation_id}` : "/messages";
    const tag = await resolveActorTag(ctx.supabase, ctx.queryClient, responderId, row.conversation_id);
    showNavToast("info", `${tag} declined your midman proposal.`, href, ctx.go);
  }
}

export async function notifyTransactionInsert(
  ctx: DealNotifyCtx,
  row: { id?: string; buyer_id?: string; seller_id?: string },
) {
  if (row.buyer_id === ctx.userId || row.seller_id === ctx.userId) return;
  const href = row.id ? `/transactions/${row.id}` : "/transactions";
  const [bTag, sTag] = await Promise.all([
    resolveActorTag(ctx.supabase, ctx.queryClient, row.buyer_id),
    resolveActorTag(ctx.supabase, ctx.queryClient, row.seller_id),
  ]);
  showNavToast("info", `${bTag} and ${sTag} assigned you a new transaction. Click to review.`, href, ctx.go);
}

export async function notifyTransactionCancelled(
  ctx: DealNotifyCtx,
  row: { id?: string; status?: string; buyer_id?: string; seller_id?: string; midman_profile_id?: string },
) {
  if (row.status !== "CANCELLED" || (row.buyer_id !== ctx.userId && row.seller_id !== ctx.userId)) return;
  const href = row.id ? `/transactions/${row.id}` : "/transactions";
  const mmTag = await resolveMidmanTag(ctx.supabase, row.midman_profile_id);
  showNavToast("error", `${mmTag} declined this transaction. Go back to chat to choose another midman.`, href, ctx.go);
}

export async function notifyPaymentUploaded(
  ctx: DealNotifyCtx,
  row: { payer_id?: string; transaction_id?: string },
) {
  if (!row.payer_id || row.payer_id === ctx.userId) return;
  const href = row.transaction_id ? `/transactions/${row.transaction_id}` : "/transactions";
  const tag = await resolveActorTag(ctx.supabase, ctx.queryClient, row.payer_id);
  showNavToast("info", `${tag} uploaded a payment receipt. Click to verify.`, href, ctx.go);
}
