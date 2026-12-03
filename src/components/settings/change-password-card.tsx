"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { changePasswordAction } from "@/app/actions/account-security";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const ready = Boolean(
    currentPassword.length > 0 && newPassword.length >= 8 && confirmPassword.length > 0,
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    setBusy(true);
    const res = await changePasswordAction({ currentPassword, newPassword, confirmPassword });
    setBusy(false);
    if ("error" in res && typeof res.error === "string") {
      toast.error(res.error);
      return;
    }
    toast.success("Password updated.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <KeyRound className="h-4 w-4 text-cta" />
          Change Password
        </CardTitle>
        <CardDescription className="text-xs">
          Update your local sign-in password. Use at least 8 characters.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="sec-cur-pw" className="font-medium text-foreground">
                Current Password {!currentPassword && <span className="text-destructive">*</span>}
              </label>
              <Input
                id="sec-cur-pw"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={busy}
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sec-new-pw" className="font-medium text-foreground">
                New Password {!newPassword && <span className="text-destructive">*</span>}
              </label>
              <Input
                id="sec-new-pw"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={busy}
                placeholder="Min 8 characters"
                className="h-9 text-xs"
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="sec-confirm-pw" className="font-medium text-foreground">
                Confirm New Password {!confirmPassword && <span className="text-destructive">*</span>}
              </label>
              <Input
                id="sec-confirm-pw"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={busy}
                className="h-9 text-xs"
                required
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={busy || !ready}>
              {busy ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
