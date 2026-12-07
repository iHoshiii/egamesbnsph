import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/services/auth.service";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { invalidateListingsCache } from "@/lib/redis";
import { midmanRespondAssignment, markTransactionDone, confirmSellerPayoutReceived } from "@/services/transaction-workflow.service";
import { acknowledgeTransactionFlow, deleteCancelledTransaction, voteTransactionFeePayer } from "@/services/transaction-setup.service";
import { verifyPayment } from "@/services/payment.service";
import { voteSurrenderRequirement } from "@/services/surrender.service";
import { reviewSurrenderInfo } from "@/services/surrender-review.service";
import { submitSwapEmail, voteSwapHoldAccount } from "@/services/swap-flow.service";
import { advanceSwapStep } from "@/services/swap-flow-advance.service";
import { proposeMidman, respondToProposal } from "@/services/proposal.service";
import { proposeMidmanSchema, respondProposalSchema } from "@/lib/validations/messaging";
import { verifyPaymentSchema } from "@/lib/validations/transaction";
import { reviewSurrenderSchema, voteSurrenderSchema } from "@/lib/validations/surrender";
import { pesosToCentavos } from "@/lib/utils/currency";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const uuid = z.string().uuid();
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("respond_assignment"), transactionId: uuid, accept: z.boolean(), reason: z.string().trim().max(300).optional() }),
  z.object({ action: z.literal("acknowledge_flow"), transactionId: uuid }),
  z.object({ action: z.literal("delete_cancelled"), transactionId: uuid }),
  z.object({ action: z.literal("vote_fee_payer"), transactionId: uuid, choice: z.enum(["BUYER", "SELLER_PAY_DIRECT", "SELLER_DEDUCT", "SPLIT"]) }),
  z.object({ action: z.literal("vote_surrender"), ...voteSurrenderSchema.shape }),
  z.object({ action: z.literal("review_surrender"), ...reviewSurrenderSchema.shape }),
  z.object({ action: z.literal("verify_payment"), ...verifyPaymentSchema.shape }),
  z.object({ action: z.literal("vote_swap_hold"), transactionId: uuid, targetUserId: uuid }),
  z.object({ action: z.literal("submit_swap_email"), transactionId: uuid, email: z.string().trim().email("Enter a valid email address.").max(160) }),
  z.object({ action: z.literal("advance_swap_step"), transactionId: uuid }),
  z.object({ action: z.literal("mark_done"), transactionId: uuid }),
  z.object({ action: z.literal("confirm_payout"), transactionId: uuid }),
  z.object({ action: z.literal("respond_proposal"), ...respondProposalSchema.shape }),
  z.object({ action: z.literal("propose_midman"), ...proposeMidmanSchema.shape }),
]);

// Handles keepalive background transaction mutations so navigating away never aborts approval
export async function POST(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const rl = await checkPersistentRateLimit(`tx:action:${user.id}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many actions. Please wait a moment." }, { status: 429 });
  }

  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid action." }, { status: 400 });
  }

  const d = parsed.data;
  try {
    switch (d.action) {
      case "respond_assignment":
        await midmanRespondAssignment(d.transactionId, user.id, d.accept, d.reason);
        return NextResponse.json({ ok: true });
      case "acknowledge_flow":
        return NextResponse.json(await acknowledgeTransactionFlow(d.transactionId, user.id));
      case "delete_cancelled":
        return NextResponse.json(await deleteCancelledTransaction(d.transactionId, user.id));
      case "vote_fee_payer":
        return NextResponse.json(await voteTransactionFeePayer(d.transactionId, user.id, d.choice));
      case "vote_surrender":
        return NextResponse.json(await voteSurrenderRequirement(d.transactionId, user.id, d.choice));
      case "review_surrender":
        return NextResponse.json(await reviewSurrenderInfo(d.surrenderId, user.id, d.decision, d.notes));
      case "verify_payment":
        await verifyPayment(d.paymentId, user.id, d.decision, d.notes);
        return NextResponse.json({ ok: true });
      case "vote_swap_hold":
        return NextResponse.json(await voteSwapHoldAccount(d.transactionId, user.id, d.targetUserId));
      case "submit_swap_email":
        return NextResponse.json(await submitSwapEmail(d.transactionId, user.id, d.email));
      case "advance_swap_step": {
        const res = await advanceSwapStep(d.transactionId, user.id);
        if (res.completed) {
          revalidatePath("/marketplace");
          await invalidateListingsCache();
        }
        return NextResponse.json(res);
      }
      case "mark_done": {
        const res = await markTransactionDone(d.transactionId, user.id);
        if (res.completed) {
          revalidatePath("/marketplace");
          await invalidateListingsCache();
        }
        return NextResponse.json({ ok: true, completed: res.completed });
      }
      case "confirm_payout":
        await confirmSellerPayoutReceived(d.transactionId, user.id);
        revalidatePath("/marketplace");
        await invalidateListingsCache();
        return NextResponse.json({ ok: true });
      case "respond_proposal":
        return NextResponse.json({ proposal: await respondToProposal(d.proposalId, user.id, d.decision) });
      case "propose_midman":
        return NextResponse.json({
          proposal: await proposeMidman({
            conversationId: d.conversationId,
            proposedById: user.id,
            midmanProfileId: d.midmanProfileId,
            transactionType: d.transactionType,
            agreedPriceCentavos: d.transactionType === "ACCOUNT_SWAP" ? 0 : pesosToCentavos(d.agreedPricePesos),
            proposerRole: d.proposerRole,
          }),
        });
    }
  } catch (err) {
    return NextResponse.json(
      { error: toUserErrorMessage(err, "Could not complete that action. Please try again.") },
      { status: 400 },
    );
  }
}
