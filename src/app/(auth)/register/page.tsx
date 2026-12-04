"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { RegisterFormFields } from "@/components/auth/register-form-fields";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function getRegisterErrorMessage(code: string | null): string | null {
  if (code === "account_already_registered") {
    return "This Google or Facebook account is already registered. Please log in instead.";
  }
  if (code === "auth_callback_failed") {
    return "Social registration could not be completed. Please try again.";
  }
  return null;
}

function RegisterCardInner() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/";
  const urlError = getRegisterErrorMessage(searchParams.get("error"));

  return (
    <Card className="w-full max-w-md min-w-0">
      <CardHeader className="pb-1">
        <CardTitle className="text-xl sm:text-2xl">Create egamesbnsph account</CardTitle>
      </CardHeader>
      <CardContent>
        <RegisterFormFields next={next} initialError={urlError} />
      </CardContent>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-9rem)] w-full max-w-6xl items-center justify-center px-3 py-6 sm:px-4 sm:py-12">
      <Suspense fallback={<div className="h-96 w-full max-w-md animate-pulse rounded-xl bg-muted" />}>
        <RegisterCardInner />
      </Suspense>
    </div>
  );
}
