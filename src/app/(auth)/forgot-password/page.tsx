"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { requestPasswordResetAction } from "@/app/actions/auth-reset";
import type { AuthActionState } from "@/types/auth";
import { HoneypotField } from "@/components/auth/honeypot-field";
import { TurnstileWidget, isTurnstileEnabled } from "@/components/auth/turnstile-widget";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const initialState: AuthActionState = {};

export default function ForgotPasswordPage() {
  const [captchaToken, setCaptchaToken] = useState("");
  const [state, formAction, isPending] = useActionState(requestPasswordResetAction, initialState);
  const needsCaptcha = isTurnstileEnabled && !captchaToken;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-6xl items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Reset password</CardTitle>
        </CardHeader>
        <form action={formAction} autoComplete="off">
          <HoneypotField />
          <CardContent className="space-y-4">
            {state.error && (
              <Alert variant="destructive">
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            )}
            {state.success && (
              <Alert>
                <AlertDescription>{state.success}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                className="h-10 px-3"
                required
              />
            </div>
            <TurnstileWidget resetKey={state} onTokenChange={setCaptchaToken} />
          </CardContent>
          <CardFooter className="flex flex-col gap-3 pt-4">
            <Button type="submit" className="h-10 w-full font-semibold" disabled={isPending || needsCaptcha}>
              {isPending ? "Sending..." : "Send reset link"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Remembered it?{" "}
              <Link href="/login" className="font-medium text-primary hover:underline">
                Back to log in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
