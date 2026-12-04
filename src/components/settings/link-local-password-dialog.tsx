"use client";

import { useState } from "react";
import { toast } from "sonner";
import { setLocalPasswordAction } from "@/app/actions/account-security";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

interface LinkLocalPasswordDialogProps {
  currentEmail: string;
  onLinked: (email: string) => void;
}

export function LinkLocalPasswordDialog({
  currentEmail,
  onLinked,
}: LinkLocalPasswordDialogProps) {
  const isPlaceholder = currentEmail.endsWith("@egamesbnsph.local");
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(isPlaceholder ? "" : currentEmail);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const ready = Boolean(
    email.trim().includes("@") && newPassword.length >= 8 && confirmPassword.length >= 8,
  );

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    setBusy(true);
    const res = await setLocalPasswordAction({
      email: email.trim(),
      newPassword,
      confirmPassword,
    });
    setBusy(false);
    if ("error" in res && typeof res.error === "string") {
      toast.error(res.error);
      return;
    }
    toast.success("Local email and password linked! You can now log in with email too.");
    onLinked("email" in res && typeof res.email === "string" ? res.email : email.trim());
    handleOpenChange(false);
  }

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)} className="h-8 shrink-0 text-xs">
        Link Local Login
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Link Local Email and Password</DialogTitle>
            <DialogDescription>
              Set an email and password for this account so you can log in locally in addition to Google or Facebook.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="link-local-email">Email</Label>
              <Input
                id="link-local-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy || !isPlaceholder}
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="link-local-pw">Password</Label>
              <PasswordInput
                id="link-local-pw"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={busy}
                placeholder="At least 8 chars with letter and number"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="link-local-confirm">Confirm Password</Label>
              <PasswordInput
                id="link-local-confirm"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={busy}
                placeholder="Re-enter password"
                required
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => handleOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={busy || !ready}>
                {busy ? "Linking..." : "Save Local Login"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
