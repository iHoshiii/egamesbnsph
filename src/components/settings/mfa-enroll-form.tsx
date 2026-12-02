"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface MfaEnrollFormProps {
  qrCode: string;
  secret: string;
  code: string;
  busy: boolean;
  onCodeChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export function MfaEnrollForm({
  qrCode,
  secret,
  code,
  busy,
  onCodeChange,
  onSubmit,
  onCancel,
}: MfaEnrollFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrCode} alt="Scan with Authenticator App" className="h-40 w-40 rounded-xl border bg-white p-2" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-semibold text-foreground">1. Scan the QR code with your Authenticator app</p>
          <p className="text-muted-foreground">Or enter this setup key manually:</p>
          <div className="flex items-center gap-1.5">
            <code className="truncate rounded bg-muted px-2 py-1 font-mono text-[11px]">{secret}</code>
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="h-7 w-7 shrink-0"
              onClick={() => {
                void navigator.clipboard.writeText(secret);
                toast.success("Secret key copied.");
              }}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
          <p className="pt-1 font-semibold text-foreground">2. Enter the 6-digit code to activate</p>
          <div className="flex max-w-xs gap-2">
            <Input
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => onCodeChange(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder="123456"
              className="h-8 font-mono tracking-widest"
              required
            />
            <Button type="submit" size="sm" disabled={busy || code.length !== 6}>
              {busy ? "Verifying..." : "Verify & Enable"}
            </Button>
          </div>
        </div>
      </div>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
        Cancel Setup
      </Button>
    </form>
  );
}
