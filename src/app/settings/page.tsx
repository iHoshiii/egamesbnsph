import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getMidmanProfileByUserId } from "@/services/midman.service";
import { parseUserSocialLinks } from "@/lib/validations/profile";
import { MidmanSettingsTabs } from "@/components/dashboard/midman-settings-tabs";

async function SettingsContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/settings");

  const [{ tab }, midmanProfile] = await Promise.all([
    searchParams,
    getMidmanProfileByUserId(user.id),
  ]);
  const isPrivileged = Boolean(midmanProfile) || user.roles.some((r) => r.role === "ADMIN");

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Settings className="h-6 w-6 text-cta" />Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, security{midmanProfile ? ", and midman settings" : ""}.
        </p>
      </div>

      <MidmanSettingsTabs
        userId={user.id}
        isPrivileged={isPrivileged}
        initialTab={tab}
        profile={{
          displayName: user.profile?.displayName ?? "Not set",
          username: user.profile?.username ?? "user",
          email: user.email,
          roles: user.roles.map((r) => r.role),
          avatarUrl: user.profile?.avatarUrl ?? null,
          avatarUpdatedAt: user.profile?.avatarUpdatedAt?.toISOString() ?? null,
          profileUpdatedAt: user.profile?.profileUpdatedAt?.toISOString() ?? null,
          socialLinks: parseUserSocialLinks(user.profile?.socialLinks),
        }}
        midman={
          midmanProfile
            ? {
                games: midmanProfile.supportedGames ?? [],
                tiers: midmanProfile.feeTiers.map((t) => ({
                  minAmountCentavos: t.minAmountCentavos,
                  maxAmountCentavos: t.maxAmountCentavos,
                  flatFeeCentavos: t.flatFeeCentavos,
                  percentBps: t.percentBps,
                })),
                feeDescription: midmanProfile.feeDescription,
                swapFeeCentavos: midmanProfile.swapFeeCentavos,
                swapWithCashFeeCentavos: midmanProfile.swapWithCashFeeCentavos,
                methods: midmanProfile.paymentMethods.map((pm) => ({
                  methodName: pm.methodName,
                  accountName: pm.accountName,
                  accountNumberMasked: pm.accountNumberMasked,
                  qrCodeUrl: pm.qrCodeUrl,
                  isActive: pm.isActive,
                })),
                socials: midmanProfile.socials.map((s) => ({
                  platform: s.platform,
                  handle: s.handle,
                  url: s.url,
                })),
              }
            : null
        }
      />
    </div>
  );
}

export default function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-8">
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <SettingsContent searchParams={searchParams} />
    </Suspense>
  );
}
