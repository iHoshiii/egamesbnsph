"use client";

import { useState } from "react";
import { Check, Copy, Mail } from "lucide-react";
import { toast } from "sonner";
import { submitSwapEmailAction } from "@/app/actions/swap-flow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface SwapEmailFormProps {
  transactionId: string;
  placeholder: string;
  buttonLabel: string;
  onSubmitted: () => void;
}

export function SwapEmailForm({
  transactionId,
  placeholder,
  buttonLabel,
  onSubmitted,
}: SwapEmailFormProps) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || busy) return;
    setBusy(true);
    const res = await submitSwapEmailAction({ transactionId, email: email.trim() });
    setBusy(false);
    if ("error" in res && typeof res.error === "string") {
      toast.error(res.error);
      return;
    }
    setEmail("");
    toast.success("Email sent to the room.");
    onSubmitted();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
      <div className="relative flex-1">
        <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={placeholder}
          disabled={busy}
          className="h-8 pl-8 text-xs"
        />
      </div>
      <Button type="submit" size="sm" disabled={busy || !email.trim()} className="h-8 shrink-0 text-xs">
        {busy ? "Sending..." : buttonLabel}
      </Button>
    </form>
  );
}

export function SwapCopyEmailChip({ label, email }: { label: string; email: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      toast.success("Email copied.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed. Please copy manually.");
    }
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 text-xs">
      <span className="min-w-0 truncate">
        <span className="text-muted-foreground">{label}: </span>
        <strong className="font-mono text-foreground">{email}</strong>
      </span>
      <Button type="button" variant="ghost" size="sm" onClick={handleCopy} className="h-6 shrink-0 gap-1 px-2 text-[11px]">
        {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
