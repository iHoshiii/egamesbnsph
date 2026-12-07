"use server";

import { headers } from "next/headers";
import { getCurrentSessionUser } from "@/services/auth.service";
import { voteSurrenderRequirement } from "@/services/surrender.service";
import { submitSurrenderInfo } from "@/services/surrender-submit.service";
import { reviewSurrenderInfo } from "@/services/surrender-review.service";
import { detectLocationWarning } from "@/lib/utils/surrender-flow";
import {
  reviewSurrenderSchema,
  submitSurrenderSchema,
  voteSurrenderSchema,
} from "@/lib/validations/surrender";
import { toUserErrorMessage } from "@/lib/utils/user-error";

export async function voteSurrenderAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = voteSurrenderSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid vote." };

  try {
    return await voteSurrenderRequirement(parsed.data.transactionId, user.id, parsed.data.choice);
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not submit your vote. Please try again.") };
  }
}

export async function submitSurrenderAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = submitSurrenderSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid surrender form." };

  const hdrs = await headers();
  const proxyHeader = hdrs.get("via") || hdrs.get("x-proxy-id") || null;
  const locationIpWarning = detectLocationWarning({
    lat: parsed.data.locationLat,
    lng: parsed.data.locationLng,
    accuracyM: parsed.data.locationAccuracyM,
    timezone: parsed.data.locationTimezone,
    proxyHeader,
  });

  try {
    return await submitSurrenderInfo(user.id, { ...parsed.data, locationIpWarning });
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not submit verification info. Please try again.") };
  }
}

export async function reviewSurrenderAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };
  const parsed = reviewSurrenderSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid review." };

  try {
    return await reviewSurrenderInfo(
      parsed.data.surrenderId,
      user.id,
      parsed.data.decision,
      parsed.data.notes,
    );
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not review submission. Please try again.") };
  }
}
