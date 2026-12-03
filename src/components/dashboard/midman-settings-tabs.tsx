"use client";

import { useState } from "react";
import { Gamepad2, Link2, QrCode, User } from "lucide-react";
import type { GameValue } from "@/lib/constants/games";
import type { FeeTierInput } from "@/lib/utils/midman-fee";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MidmanGamesSettings } from "./midman-games-settings";
import { MidmanPricingSettings } from "./midman-pricing-settings";
import { MidmanPaymentMethodsSettings } from "./midman-payment-methods-settings";
import { MidmanSocialsSettings } from "./midman-socials-settings";
import { ProfileAvatarPicker } from "./profile-avatar-picker";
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
  profile: ProfileInfo;
  midman: MidmanSettingsData | null;
}

export function MidmanSettingsTabs({ userId, profile, midman }: MidmanSettingsTabsProps) {
  const tabs = [
    { id: "profile", label: "Profile", icon: User, show: true },
    { id: "games-fee", label: "Games and Fee", icon: Gamepad2, show: Boolean(midman) },
    { id: "payment", label: "Payment Details", icon: QrCode, show: Boolean(midman) },
    { id: "socials", label: "Social Links", icon: Link2, show: true },
  ].filter((t) => t.show);

  const [activeTab, setActiveTab] = useState<string>("profile");

  return (
    <div className="space-y-4">
      <div
        className={`grid gap-2 border-b border-border pb-3 ${
          tabs.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"
        }`}
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex min-w-0 w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-3 sm:py-2.5 sm:text-sm ${
              activeTab === id
                ? "bg-cta text-cta-foreground font-semibold shadow-xs"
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
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-cta" />Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                <ProfileAvatarPicker
                  userId={userId}
                  displayName={profile.displayName}
                  initialAvatarUrl={profile.avatarUrl}
                  avatarUpdatedAt={profile.avatarUpdatedAt}
                  isAdmin={profile.roles.includes("ADMIN")}
                />
                <div className="grid flex-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="text-xs text-muted-foreground">Display Name</span>
                    <p className="font-medium text-foreground">{profile.displayName}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Username</span>
                    <p className="font-medium text-foreground">@{profile.username}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Email</span>
                    <p className="font-medium text-foreground">{profile.email}</p>
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground">Roles</span>
                    <div className="mt-0.5 flex flex-wrap gap-1.5">
                      {profile.roles.map((r) => (
                        <Badge key={r} variant="secondary" className="text-xs">{r}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <p className="border-t border-border pt-3 text-xs text-muted-foreground">
                If you want to change your information, please contact the admin.
              </p>
            </CardContent>
          </Card>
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
    </div>
  );
}
