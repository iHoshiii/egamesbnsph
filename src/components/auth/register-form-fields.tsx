"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signUpAction, type AuthActionState } from "@/app/actions/auth";
import { HoneypotField } from "@/components/auth/honeypot-field";
import { SignupOtpStep } from "@/components/auth/signup-otp-step";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { TurnstileWidget, isTurnstileEnabled } from "@/components/auth/turnstile-widget";
import { UsernameField, type UsernameAvailability } from "@/components/auth/username-field";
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
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<UsernameAvailability>("idle");
  const [captchaToken, setCaptchaToken] = useState("");
  const [dismissedState, setDismissedState] = useState<AuthActionState | null>(null);
  const [state, formAction, isPending] = useActionState(signUpAction, initialState);
  const activeError = oauthError || state.error || initialError;
  const emailTaken = Boolean(activeError?.toLowerCase().includes("email"));
  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const needsCaptcha = isTurnstileEnabled && !captchaToken;
  const usernameBlocked = usernameStatus === "taken" || usernameStatus === "invalid" || usernameStatus === "checking";

  if (state.pendingEmail && dismissedState !== state) {
    return <SignupOtpStep email={state.pendingEmail} next={next} onBack={() => setDismissedState(state)} />;
  }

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
          <Input id="reg-displayName" name="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Juan Dela Cruz" className="h-10 px-3" required />
        </div>
        <UsernameField value={username} onChange={setUsername} onStatusChange={setUsernameStatus} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-email" className="text-xs font-medium">Email</Label>
        <Input id="reg-email" name="email" type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={emailTaken} placeholder="you@example.com" className="h-10 px-3" required />
        {emailTaken && <p className="text-[11px] text-destructive">{activeError}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-password" className="text-xs font-medium">Password</Label>
        <PasswordInput id="reg-password" name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="h-10 px-3" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="reg-confirm-password" className="text-xs font-medium">Confirm Password</Label>
        <PasswordInput id="reg-confirm-password" name="confirmPassword" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter your password" aria-invalid={passwordMismatch} className="h-10 px-3" required />
        {passwordMismatch && <p className="text-[11px] text-destructive">Passwords do not match.</p>}
      </div>
      <TurnstileWidget resetKey={state} onTokenChange={setCaptchaToken} />
      <Button type="submit" className="h-10 w-full font-semibold" disabled={isPending || passwordMismatch || needsCaptcha || usernameBlocked}>
        {isPending ? "Creating account..." : "Create account"}
      </Button>
      <SocialAuthButtons mode="register" next={next} onError={setOauthError} />
      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        By creating an account, you agree to our{" "}
        <Link href="/terms" target="_blank" className="font-medium text-foreground underline underline-offset-2 hover:text-cta">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" target="_blank" className="font-medium text-foreground underline underline-offset-2 hover:text-cta">
          Privacy Policy
        </Link>
        .
      </p>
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
