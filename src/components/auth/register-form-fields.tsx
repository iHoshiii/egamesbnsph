"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signUpAction, type AuthActionState } from "@/app/actions/auth";
import { HoneypotField } from "@/components/auth/honeypot-field";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { TurnstileWidget, isTurnstileEnabled } from "@/components/auth/turnstile-widget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

const initialState: AuthActionState = {};

interface RegisterFormFieldsProps {
  next?: string;
  initialError?: string | null;
  onSwitchToLogin?: () => void;
}

export function RegisterFormFields({
  next = "/",
  initialError = null,
  onSwitchToLogin,
}: RegisterFormFieldsProps) {
  const [oauthError, setOauthError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [state, formAction, isPending] = useActionState(signUpAction, initialState);
  const activeError = oauthError || state.error || initialError;
  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const needsCaptcha = isTurnstileEnabled && !captchaToken;

  return (
    <form action={formAction} autoComplete="off" className="space-y-3">
      <HoneypotField />
      {activeError && (
        <Alert variant="destructive">
          <AlertDescription className="break-words">{activeError}</AlertDescription>
        </Alert>
      )}
      {state.success && (
        <Alert>
          <AlertDescription className="break-words">{state.success}</AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="reg-displayName" className="text-xs font-medium">Display Name</Label>
          <Input id="reg-displayName" name="displayName" placeholder="Juan Dela Cruz" className="h-10 px-3" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-username" className="text-xs font-medium">Username</Label>
          <Input id="reg-username" name="username" placeholder="juandelacruz" className="h-10 px-3" required />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-email" className="text-xs font-medium">Email</Label>
        <Input
          id="reg-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder="you@example.com"
          className="h-10 px-3"
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-password" className="text-xs font-medium">Password</Label>
        <PasswordInput
          id="reg-password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Min. 8 characters (letters & numbers)"
          className="h-10 px-3"
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-confirm-password" className="text-xs font-medium">Confirm Password</Label>
        <PasswordInput
          id="reg-confirm-password"
          name="confirmPassword"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter your password"
          aria-invalid={passwordMismatch}
          className="h-10 px-3"
          required
        />
        {passwordMismatch && (
          <p className="text-[11px] text-destructive">Passwords do not match.</p>
        )}
      </div>
      <label className="flex cursor-pointer items-center gap-2.5 pt-0.5 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          required
          className="h-4 w-4 shrink-0 cursor-pointer rounded border-input accent-cta"
        />
        <span>
          I agree to the{" "}
          <Link href="/terms" target="_blank" className="font-medium text-foreground underline underline-offset-2 hover:text-cta">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" target="_blank" className="font-medium text-foreground underline underline-offset-2 hover:text-cta">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      <TurnstileWidget resetKey={state} onTokenChange={setCaptchaToken} />
      <Button type="submit" className="h-10 w-full font-semibold" disabled={isPending || !agreed || passwordMismatch || needsCaptcha}>
        {isPending ? "Creating account..." : "Create account"}
      </Button>
      <SocialAuthButtons mode="register" next={next} disabled={!agreed} onError={setOauthError} />
      <p className="pt-0.5 text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        {onSwitchToLogin ? (
          <button type="button" onClick={onSwitchToLogin} className="font-medium text-primary hover:underline">
            Log in
          </button>
        ) : (
          <Link href="/login" className="font-medium text-primary hover:underline">
            Log in
          </Link>
        )}
      </p>
    </form>
  );
}
