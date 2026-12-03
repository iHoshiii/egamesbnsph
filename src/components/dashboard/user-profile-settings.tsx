"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Save, User } from "lucide-react";
import { toast } from "sonner";
import { PROFILE_COOLDOWN_DAYS, PROFILE_COOLDOWN_MS } from "@/lib/validations/profile";
import { updateUserProfileAction } from "@/app/actions/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProfileAvatarPicker } from "./profile-avatar-picker";

interface UserProfileSettingsProps {
  userId: string;
  displayName: string;
  username: string;
  email: string;
  roles: string[];
  avatarUrl: string | null;
  avatarUpdatedAt: string | null;
  profileUpdatedAt: string | null;
}

export function UserProfileSettings({
  userId,
  displayName: initialName,
  username: initialUsername,
  email,
  roles,
  avatarUrl,
  avatarUpdatedAt,
  profileUpdatedAt: initialUpdatedAt,
}: UserProfileSettingsProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialName);
  const [username, setUsername] = useState(initialUsername);
  const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);

  const isAdmin = roles.includes("ADMIN");
  const nextAllowedMs = updatedAt ? Date.parse(updatedAt) + PROFILE_COOLDOWN_MS : 0;
  const locked = !isAdmin && Boolean(updatedAt && nowMs < nextAllowedMs);
  const nextDateLabel = locked
    ? new Date(nextAllowedMs).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })
    : null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateUserProfileAction({ displayName, username });
    setSaving(false);
    if ("error" in res && res.error) { toast.error(res.error); return; }
    if ("profileUpdatedAt" in res && res.profileUpdatedAt) {
      setUpdatedAt(res.profileUpdatedAt);
      setNowMs(Date.now());
    }
    toast.success("Profile updated.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <User className="h-4 w-4 text-cta" />Profile
        </CardTitle>
        <CardDescription>
          {isAdmin
            ? "Admins can update display name and username anytime."
            : `You can change your display name and username once every ${PROFILE_COOLDOWN_DAYS} days.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <ProfileAvatarPicker
            userId={userId}
            displayName={displayName}
            initialAvatarUrl={avatarUrl}
            avatarUpdatedAt={avatarUpdatedAt}
            isAdmin={isAdmin}
          />
          <form onSubmit={handleSave} className="flex-1 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Display Name</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                disabled={locked || saving}
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Username</label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                disabled={locked || saving}
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                Email <Lock className="h-3 w-3" />
              </label>
              <Input value={email} disabled className="h-9 text-xs opacity-70" />
              <p className="text-[11px] text-muted-foreground">Email cannot be changed.</p>
            </div>
            <div className="space-y-1">
              <label className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                Roles <Lock className="h-3 w-3" />
              </label>
              <div className="flex h-9 items-center gap-1.5 rounded-md border border-input bg-muted/20 px-2.5">
                {roles.map((r) => (
                  <Badge key={r} variant="secondary" className="text-xs">{r}</Badge>
                ))}
              </div>
              <p className="text-[11px] text-muted-foreground">Roles cannot be changed.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">
              {isAdmin
                ? "Admin accounts have no 90-day cooldown."
                : locked && nextDateLabel
                  ? `Name and username locked until ${nextDateLabel}.`
                  : "Next change will be locked for 90 days after saving."}
            </p>
            <Button type="submit" size="sm" disabled={locked || saving} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
