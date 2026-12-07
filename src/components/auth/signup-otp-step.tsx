"use client";

import { useActionState, useEffect, useState } from "react";
import { resendSignupOtpAction, verifySignupOtpAction } from "@/app/actions/auth-signup-otp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthActionState } from "@/types/auth";

const initialState: AuthActionState = {};

interface SignupOtpStepProps {
  email: string;
  next?: string;
  onBack: () => void;
}

export function SignupOtpStep({ email, next = "/", onBack }: SignupOtpStepProps) {
  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(60);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState(verifySignupOtpAction, initialState);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function handleResend() {
    if (resending || cooldown > 0) return;
    setResending(true);
    setResendError(null);
    setNotice(null);
    const res = await resendSignupOtpAction(email);
    setResending(false);
    if (res.error) {
      setResendError(res.error);
      return;
    }
    setCode("");
    setNotice("A new 6-digit code was sent. Use the latest email (older codes no longer work).");
    setCooldown(60);
  }

  const activeError = resendError || state.error;

  return (
    <form action={formAction} autoComplete="off" className="space-y-4">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="next" value={next} />

      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
        We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>. Enter it below to confirm your account.
      </p>

      {activeError && (
        <Alert variant="destructive">
          <AlertDescription className="break-words">{activeError}</AlertDescription>
        </Alert>
      )}
      {!activeError && notice && (
        <Alert>
          <AlertDescription className="break-words">{notice}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="signup-otp-code" className="text-xs font-medium">6-Digit Verification Code</Label>
        <Input
          id="signup-otp-code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            setCode(pasted);
          }}
          placeholder="000000"
          className="h-12 text-center font-mono text-xl font-semibold tracking-[0.4em]"
          autoFocus
          required
        />
      </div>

      <Button type="submit" className="h-10 w-full font-semibold" disabled={isPending || code.length !== 6}>
        {isPending ? "Verifying..." : "Verify & Create Account"}
      </Button>

      <div className="flex items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className="font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          {resending ? "Sending..." : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
        <button type="button" onClick={onBack} className="hover:text-foreground hover:underline">
          Use a different email
        </button>
      </div>
    </form>
  );
}
