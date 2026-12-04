"use client";

import { ChangePasswordCard } from "./change-password-card";
import { LinkedAccountsCard } from "./linked-accounts-card";
import { MfaSecurityCard } from "./mfa-security-card";

interface SecuritySettingsPanelProps {
  email: string;
  isPrivileged: boolean;
}

export function SecuritySettingsPanel({ email, isPrivileged }: SecuritySettingsPanelProps) {
  return (
    <div className="space-y-5">
      <LinkedAccountsCard email={email} />
      <ChangePasswordCard />
      <MfaSecurityCard isPrivileged={isPrivileged} />
    </div>
  );
}
