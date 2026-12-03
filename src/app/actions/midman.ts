"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  updateMidmanFeeTiers,
  updateMidmanPaymentMethods,
  updateMidmanSocials,
  updateMidmanSupportedGames,
} from "@/services/midman.service";
import {
  updateMidmanFeeTiersSchema,
  updateMidmanGamesSchema,
  updateMidmanPaymentMethodsSchema,
  updateMidmanSocialsSchema,
} from "@/lib/validations/midman";

export async function updateMidmanPricingAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const parsed = updateMidmanFeeTiersSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid pricing tiers." };
  }

  try {
    const result = await updateMidmanFeeTiers(user.id, parsed.data.tiers, {
      swapFeePesos: parsed.data.swapFeePesos,
      swapWithCashFeePesos: parsed.data.swapWithCashFeePesos,
    });
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/midmen");
    return { ok: true, feeDescription: result.feeDescription };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to save pricing." };
  }
}

export async function updateMidmanPaymentMethodsAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const parsed = updateMidmanPaymentMethodsSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid payment methods." };
  }

  try {
    await updateMidmanPaymentMethods(user.id, parsed.data.methods);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to save payment methods." };
  }
}

export async function updateMidmanGamesAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const parsed = updateMidmanGamesSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid game selection." };
  }

  try {
    await updateMidmanSupportedGames(user.id, parsed.data.games);
    revalidatePath("/dashboard");
    revalidatePath("/midmen");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to save games." };
  }
}

export async function updateMidmanSocialsAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const parsed = updateMidmanSocialsSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid social links." };
  }

  try {
    await updateMidmanSocials(user.id, parsed.data.socials);
    revalidatePath("/dashboard");
    revalidatePath("/midmen");
    return { ok: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to save social links." };
  }
}
