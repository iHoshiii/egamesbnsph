"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type UsernameAvailability = "idle" | "invalid" | "checking" | "available" | "taken";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,24}$/;

interface UsernameFieldProps {
  value: string;
  onChange: (value: string) => void;
  onStatusChange?: (status: UsernameAvailability) => void;
}

export function UsernameField({ value, onChange, onStatusChange }: UsernameFieldProps) {
  const [status, setStatus] = useState<UsernameAvailability>("idle");

  function handleChange(next: string) {
    onChange(next);
    const trimmed = next.trim();
    if (!trimmed) {
      setStatus("idle");
      onStatusChange?.("idle");
      return;
    }
    if (!USERNAME_PATTERN.test(trimmed)) {
      setStatus("invalid");
      onStatusChange?.("invalid");
      return;
    }
    setStatus("checking");
    onStatusChange?.("checking");
  }

  useEffect(() => {
    const trimmed = value.trim();
    if (!USERNAME_PATTERN.test(trimmed)) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setStatus("idle");
          onStatusChange?.("idle");
          return;
        }
        const data = (await res.json()) as { available?: boolean };
        const next: UsernameAvailability = data.available ? "available" : "taken";
        setStatus(next);
        onStatusChange?.(next);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setStatus("idle");
          onStatusChange?.("idle");
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, onStatusChange]);

  return (
    <div className="space-y-1.5">
      <Label htmlFor="reg-username" className="text-xs font-medium">Username</Label>
      <Input
        id="reg-username"
        name="username"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="juandelacruz"
        aria-invalid={status === "taken" || status === "invalid"}
        className="h-10 px-3"
        required
      />
      {status === "checking" && (
        <p className="text-[11px] text-muted-foreground">Checking username...</p>
      )}
      {status === "taken" && (
        <p className="text-[11px] text-destructive">Username is already in use.</p>
      )}
      {status === "available" && (
        <p className="text-[11px] text-emerald-500">Username is available.</p>
      )}
      {status === "invalid" && (
        <p className="text-[11px] text-destructive">3-24 chars: letters, numbers, underscores.</p>
      )}
    </div>
  );
}
