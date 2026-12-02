"use client";

import { useState } from "react";
import { Gamepad2, Link2, QrCode, ShieldCheck, User } from "lucide-react";
import type { GameValue } from "@/lib/constants/games";
import type { FeeTierInput } from "@/lib/utils/midman-fee";
import { SecuritySettingsPanel } from "@/components/settings/security-settings-panel";
import { MidmanGamesSettings } from "./midman-games-settings";
import { MidmanPricingSettings } from "./midman-pricing-settings";
import { MidmanPaymentMethodsSettings } from "./midman-payment-methods-settings";
import { MidmanReadonlyProfile } from "./midman-readonly-profile";
import { MidmanSocialsSettings } from "./midman-socials-settings";
import { UserProfileSettings } from "./user-profile-settings";
import type { PaymentMethodRowData } from "./midman-payment-method-row";

interface ProfileInfo {
  displayName: string;
  username: string;
  email: string;
  roles: string[];
  avatarUrl: string | null;
  avatarUpdatedAt: string | null;
  profileUpdatedAt: string | null;
  socialLinks: { platform: string; handle: string | null; url: string }[];
}

interface MidmanSettingsData {
  games: GameValue[];
  tiers: FeeTierInput[];
  feeDescription: string;
  swapFeeCentavos: number;
  swapWithCashFeeCentavos: number;
  methods: PaymentMethodRowData[];
  socials: { platform: string; handle: string | null; url: string }[];
}

interface MidmanSettingsTabsProps {
  userId: string;
  isPrivileged: boolean;
  initialTab?: string;
  profile: ProfileInfo;
  midman: MidmanSettingsData | null;
}

export function MidmanSettingsTabs({
  userId,
  isPrivileged,
  initialTab,
  profile,
  midman,
}: MidmanSettingsTabsProps) {
  const tabs = [
    { id: "profile", label: "Profile", icon: User, show: true },
    { id: "games-fee", label: "Games and Fee", icon: Gamepad2, show: Boolean(midman) },
    { id: "payment", label: "Payment Details", icon: QrCode, show: Boolean(midman) },
    { id: "socials", label: "Social Links", icon: Link2, show: true },
    { id: "security", label: "Security", icon: ShieldCheck, show: true },
  ].filter((t) => t.show);

  const defaultTab = tabs.some((t) => t.id === initialTab) ? initialTab! : "profile";
  const [activeTab, setActiveTab] = useState<string>(defaultTab);

  return (
    <div className="space-y-4">
      <div
        className={`grid gap-2 border-b border-border pb-3 ${
          tabs.length === 5 ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-3"
        }`}
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex min-w-0 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-3 sm:py-2.5 sm:text-sm ${
              activeTab === id
                ? "bg-cta font-semibold text-cta-foreground shadow-xs"
                : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {activeTab === "profile" &&
        (midman && !profile.roles.includes("ADMIN") ? (
          <MidmanReadonlyProfile
            userId={userId}
            displayName={profile.displayName}
            username={profile.username}
            email={profile.email}
            roles={profile.roles}
            avatarUrl={profile.avatarUrl}
            avatarUpdatedAt={profile.avatarUpdatedAt}
          />
        ) : (
          <UserProfileSettings
            userId={userId}
            displayName={profile.displayName}
            username={profile.username}
            email={profile.email}
            roles={profile.roles}
            avatarUrl={profile.avatarUrl}
            avatarUpdatedAt={profile.avatarUpdatedAt}
            profileUpdatedAt={profile.profileUpdatedAt}
          />
        ))}

      {midman && activeTab === "games-fee" && (
        <div className="space-y-6">
          <MidmanGamesSettings initialGames={midman.games} />
          <MidmanPricingSettings
            initialTiers={midman.tiers}
            initialDescription={midman.feeDescription}
            initialSwapFeeCentavos={midman.swapFeeCentavos}
            initialSwapWithCashFeeCentavos={midman.swapWithCashFeeCentavos}
          />
        </div>
      )}

      {midman && activeTab === "payment" && (
        <MidmanPaymentMethodsSettings userId={userId} initialMethods={midman.methods} />
      )}

      {activeTab === "socials" && (
        <MidmanSocialsSettings
          scope={midman ? "midman" : "user"}
          initialSocials={midman ? midman.socials : profile.socialLinks}
        />
      )}

      {activeTab === "security" && (
        <SecuritySettingsPanel email={profile.email} isPrivileged={isPrivileged} />
      )}
    </div>
  );
}
