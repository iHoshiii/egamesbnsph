"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LoginFormFields } from "@/components/auth/login-form-fields";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function getUrlErrorMessage(code: string | null): string | null {
  if (code === "account_not_registered") {
    return "No account found for this Google or Facebook login. Please register first.";
  }
  if (code === "invalid_or_expired_link") {
    return "That verification or reset link is invalid or has expired. Please request a new one.";
  }
  if (code === "auth_callback_failed") return "Social log in could not be completed. Please try again.";
  if (code === "account_suspended") return "This account has been suspended or banned. Contact support for help.";
  return null;
}

function getUrlSuccessMessage(params: URLSearchParams): string | null {
  if (params.get("reset") === "1") return "Password updated! You can now log in with your new password.";
  if (params.get("confirmed") === "1") return "Email confirmed! You can now log in.";
  return null;
}

function LoginCardInner() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const urlError = getUrlErrorMessage(searchParams.get("error"));
  const urlSuccess = getUrlSuccessMessage(searchParams);

  return (
    <Card className="w-full max-w-md min-w-0">
      <CardHeader className="pb-1">
        <CardTitle className="text-xl sm:text-2xl">Log in to egamesbnsph</CardTitle>
      </CardHeader>
      <CardContent>
        <LoginFormFields next={next} initialError={urlError} initialSuccess={urlSuccess} />
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-6xl items-center justify-center px-3 py-6 sm:px-4 sm:py-12">
      <Suspense fallback={<div className="h-80 w-full max-w-md animate-pulse rounded-xl bg-muted" />}>
        <LoginCardInner />
      </Suspense>
    </div>
  );
}
