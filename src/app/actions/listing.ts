"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentSessionUser } from "@/services/auth.service";
import {
  createListing,
  updateListing,
  updateListingStatus,
} from "@/services/listing.service";
import { createListingSchema, updateListingSchema } from "@/lib/validations/listing";
import { checkPersistentRateLimit } from "@/services/rate-limit.service";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import type { ListingStatus } from "@/generated/prisma/enums";

export async function createListingAction(payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return { error: "You must be signed in to post a listing." };
  }

  const rl = await checkPersistentRateLimit(`listing:create:${user.id}`, 10, 60_000);
  if (!rl.allowed) {
    return { error: "Too many listings created. Please wait a minute." };
  }

  const parsed = createListingSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your listing inputs.",
    };
  }

  const category = await prisma.listingCategory.findUnique({
    where: { id: parsed.data.categoryId },
    select: { slug: true },
  });
  if (!category || category.slug !== "mlbb-accounts") {
    return { error: "Only the Game Accounts category is currently available." };
  }

  try {
    const listing = await createListing(user.id, parsed.data);
    revalidatePath("/marketplace");
    revalidatePath("/dashboard");
    revalidatePath("/");
    return { listingId: listing.id };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not post your listing. Please try again.") };
  }
}

export async function updateListingAction(listingId: string, payload: unknown) {
  const user = await getCurrentSessionUser();
  if (!user) return { error: "Sign in required." };

  const rl = await checkPersistentRateLimit(`listing:edit:${user.id}`, 10, 60_000);
  if (!rl.allowed) return { error: "Too many edit attempts. Wait a minute." };

  const parsed = updateListingSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check your listing inputs." };
  }

  const category = await prisma.listingCategory.findUnique({
    where: { id: parsed.data.categoryId },
    select: { slug: true },
  });
  if (!category || category.slug !== "mlbb-accounts") {
    return { error: "Only the Game Accounts category is currently available." };
  }

  try {
    await updateListing(listingId, user.id, parsed.data);
    revalidatePath("/marketplace");
    revalidatePath("/dashboard");
    revalidatePath(`/listings/${listingId}`);
    return { ok: true };
  } catch (err) {
    return { error: toUserErrorMessage(err, "Could not update your listing. Please try again.") };
  }
}

export async function updateListingStatusAction(
  listingId: string,
  status: ListingStatus,
) {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/login");
  }

  await updateListingStatus(listingId, user.id, status);
  revalidatePath("/marketplace");
  revalidatePath("/dashboard");
  revalidatePath(`/listings/${listingId}`);
  if (status === "REMOVED") {
    redirect("/dashboard");
  }
}
