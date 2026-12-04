"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { completePasswordResetAction } from "@/app/actions/auth-reset";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import type { AuthActionState } from "@/types/auth";

const initialState: AuthActionState = {};

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [state, formAction, isPending] = useActionState(completePasswordResetAction, initialState);
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-6xl items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Set new password</CardTitle>
          <CardDescription>
            Choose a strong password with at least 8 characters, including a letter and a number.
          </CardDescription>
        </CardHeader>
        <form action={formAction} autoComplete="off">
          <CardContent className="space-y-4">
            {state.error && (
              <Alert variant="destructive">
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="reset-password" className="text-xs font-medium">New Password</Label>
              <PasswordInput
                id="reset-password"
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
              <Label htmlFor="reset-confirm" className="text-xs font-medium">Confirm New Password</Label>
              <PasswordInput
                id="reset-confirm"
                name="confirmPassword"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                aria-invalid={mismatch}
                className="h-10 px-3"
                required
              />
              {mismatch && <p className="text-[11px] text-destructive">Passwords do not match.</p>}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-3 pt-4">
            <Button type="submit" className="h-10 w-full font-semibold" disabled={isPending || mismatch}>
              {isPending ? "Saving password..." : "Update password"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Need a new link?{" "}
              <Link href="/forgot-password" className="font-medium text-primary hover:underline">
                Request password reset
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
