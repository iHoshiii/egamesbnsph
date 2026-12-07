"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toUserErrorMessage } from "@/lib/utils/user-error";
import { Button } from "@/components/ui/button";

interface SocialAuthButtonsProps {
  mode: "login" | "register";
  next?: string;
  remember?: boolean;
  disabled?: boolean;
  onError?: (message: string) => void;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
      <path fill="#34A853" d="M3.3 7.3l3.2 2.4C7.4 7.8 9.5 6.4 12 6.4c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2c-3.8 0-7.1 2.1-8.7 5.1z" />
      <path fill="#FBBC05" d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 5 5.5 8.8 5.5z" />
      <path fill="#4285F4" d="M21.4 12.2c0-.7-.1-1.3-.2-2H12v3.9h5.5c-.3 1.3-1.1 2.4-2.1 3.1l3 2.5c1.8-1.6 3-4.1 3-7.5z" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#1877F2"
        d="M22 12.1C22 6.5 17.5 2 12 2S2 6.5 2 12.1c0 5 3.7 9.1 8.4 9.9v-7H7.9v-2.9h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6v1.9h2.8l-.4 2.9h-2.3v7c4.8-.8 8.4-4.9 8.4-9.9z"
      />
    </svg>
  );
}

export function SocialAuthButtons({
  mode,
  next = "/",
  remember = true,
  disabled = false,
  onError,
}: SocialAuthButtonsProps) {
  const [busyProvider, setBusyProvider] = useState<"google" | "facebook" | null>(null);

  async function handleOAuth(provider: "google" | "facebook") {
    if (busyProvider || disabled) return;
    setBusyProvider(provider);
    onError?.("");
    try {
      const supabase = createClient();
      const params = new URLSearchParams({ mode, next });
      if (mode === "login") params.set("remember", remember ? "1" : "0");
      const redirectTo = `${window.location.origin}/auth/callback?${params.toString()}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          ...(provider === "facebook" ? { scopes: "email,public_profile" } : {}),
        },
      });
      if (error) {
        setBusyProvider(null);
        onError?.(
          toUserErrorMessage(
            error,
            `${provider === "google" ? "Google" : "Facebook"} log in is not available right now. Please try email log in.`,
          ),
        );
      }
    } catch (err) {
      setBusyProvider(null);
      onError?.(toUserErrorMessage(err, "Connection issue. Please check your internet and try again."));
    }
  }

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="shrink-0 whitespace-nowrap text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          or
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={disabled || Boolean(busyProvider)}
          onClick={() => handleOAuth("google")}
          className="h-10 w-full gap-2 text-xs font-medium sm:text-sm"
        >
          <GoogleMark />
          <span>{busyProvider === "google" ? "Connecting..." : "Google"}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || Boolean(busyProvider)}
          onClick={() => handleOAuth("facebook")}
          className="h-10 w-full gap-2 text-xs font-medium sm:text-sm"
        >
          <FacebookMark />
          <span>{busyProvider === "facebook" ? "Connecting..." : "Facebook"}</span>
        </Button>
      </div>
    </div>
  );
}
