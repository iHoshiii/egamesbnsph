"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  updateUserAvatar,
  updateUserProfile,
  updateUserSocials,
} from "@/services/profile.service";
import {
  updateUserProfileSchema,
  updateUserSocialsSchema,
} from "@/lib/validations/profile";
import { z } from "zod";
import { toUserErrorMessage } from "@/lib/utils/user-error";

const avatarUrlSchema = z.string().url().nullable();

export async function updateUserProfileAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const parsed = updateUserProfileSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile details." };
  }

  try {
    const isAdmin = user.roles.some((r) => r.role === "ADMIN");
    const res = await updateUserProfile(user.id, parsed.data, { isAdmin });
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/midmen");
    return res;
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update your profile. Please try again.") };
  }
}

export async function updateUserSocialsAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const parsed = updateUserSocialsSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid social links." };
  }

  try {
    await updateUserSocials(user.id, parsed.data.socials);
    revalidatePath("/settings");
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not save social links. Please try again.") };
  }
}

export async function updateUserAvatarAction(avatarUrl: string | null) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const parsed = avatarUrlSchema.safeParse(avatarUrl);
  if (!parsed.success) return { error: "Invalid profile picture URL." };

  try {
    const isAdmin = user.roles.some((r) => r.role === "ADMIN");
    const res = await updateUserAvatar(user.id, parsed.data, { isAdmin });
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    revalidatePath("/midmen");
    return res;
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update your profile picture. Please try again.") };
  }
}
