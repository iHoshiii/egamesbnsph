"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signInAction, type AuthActionState } from "@/app/actions/auth";
import { HoneypotField } from "@/components/auth/honeypot-field";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { TurnstileWidget, isTurnstileEnabled } from "@/components/auth/turnstile-widget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

const initialState: AuthActionState = {};

interface LoginFormFieldsProps {
  next?: string;
  initialError?: string | null;
  initialSuccess?: string | null;
  onSwitchToRegister?: () => void;
  onNavigateAway?: () => void;
}

export function LoginFormFields({
  next = "/",
  initialError = null,
  initialSuccess = null,
  onSwitchToRegister,
  onNavigateAway,
}: LoginFormFieldsProps) {
  const [oauthError, setOauthError] = useState("");
  const [email, setEmail] = useState("");
  const [captchaToken, setCaptchaToken] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [state, formAction, isPending] = useActionState(signInAction, initialState);
  const activeError = oauthError || state.error || initialError;
  const needsCaptcha = isTurnstileEnabled && !captchaToken;

  return (
    <form action={formAction} autoComplete="off" className="space-y-4">
      <HoneypotField />
      <input type="hidden" name="next" value={next} />
      {activeError && (
        <Alert variant="destructive">
          <AlertDescription className="break-words">{activeError}</AlertDescription>
        </Alert>
      )}
      {!activeError && initialSuccess && (
        <Alert>
          <AlertDescription className="break-words">{initialSuccess}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="login-email" className="text-xs font-medium">Email</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="h-10 px-3"
          required
        />
      </div>
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="login-password" className="text-xs font-medium">Password</Label>
          <Link
            href="/forgot-password"
            onClick={onNavigateAway}
            className="text-xs text-muted-foreground hover:text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          id="login-password"
          name="password"
          autoComplete="off"
          placeholder="Enter your password"
          className="h-10 px-3"
          required
        />
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground select-none">
        <input
          type="checkbox"
          name="rememberMe"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="h-4 w-4 shrink-0 cursor-pointer rounded border-input accent-cta"
        />
        <span>Remember me</span>
      </label>
      <TurnstileWidget resetKey={state} onTokenChange={setCaptchaToken} />
      <Button type="submit" className="h-10 w-full font-semibold" disabled={isPending || needsCaptcha}>
        {isPending ? "Logging in..." : "Log in"}
      </Button>
      <SocialAuthButtons mode="login" next={next} remember={rememberMe} onError={setOauthError} />
      <p className="pt-1 text-center text-xs text-muted-foreground sm:text-sm">
        Don&apos;t have an account?{" "}
        {onSwitchToRegister ? (
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-medium text-primary hover:underline"
          >
            Create one
          </button>
        ) : (
          <Link href="/register" className="font-medium text-primary hover:underline">
            Create one
          </Link>
        )}
      </p>
    </form>
  );
}
