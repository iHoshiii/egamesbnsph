import "server-only";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function getCurrentSessionUser() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  // Ensure DB record exists in case user was created before the trigger was applied
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      profile: true,
      roles: true,
    },
  });

  if (dbUser) {
    // Block suspended or banned accounts from all protected pages, API routes, and server actions
    if (dbUser.profile?.status === "SUSPENDED" || dbUser.profile?.status === "BANNED") {
      await supabase.auth.signOut();
      return null;
    }
    return dbUser;
  }

  const email = user.email ?? `${user.id}@egamesbnsph.local`;
  const baseName = email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "") || "user";
  const username = `${baseName.toLowerCase()}_${user.id.slice(0, 6)}`;
  const meta = user.user_metadata as Record<string, unknown> | undefined;
  const metaName =
    (typeof meta?.display_name === "string" && meta.display_name.trim()) ||
    (typeof meta?.full_name === "string" && meta.full_name.trim()) ||
    (typeof meta?.name === "string" && meta.name.trim()) ||
    baseName;
  const metaAvatar =
    (typeof meta?.avatar_url === "string" && meta.avatar_url.startsWith("https://") && meta.avatar_url) ||
    (typeof meta?.picture === "string" && meta.picture.startsWith("https://") && meta.picture) ||
    null;

  return prisma.user.create({
    data: {
      id: user.id,
      email,
      profile: {
        create: {
          username,
          displayName: metaName.slice(0, 80),
          avatarUrl: metaAvatar,
          status: "ACTIVE",
        },
      },
      roles: {
        createMany: {
          data: [{ role: "USER" }],
        },
      },
    },
    include: {
      profile: true,
      roles: true,
    },
  });
}
