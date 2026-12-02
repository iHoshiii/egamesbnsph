import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MfaSetupBanner({ roleLabel }: { roleLabel: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
      <div className="flex items-start gap-2">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <div>
          <p className="font-semibold text-foreground">Enable 2FA to protect your {roleLabel} account</p>
          <p className="text-muted-foreground">
            Your role can view private receipts, verification IDs, and chats. Set up an Authenticator app in Settings.
          </p>
        </div>
      </div>
      <Link href="/settings#security-2fa">
        <Button size="sm" variant="outline" className="h-8 text-xs">Set Up 2FA</Button>
      </Link>
    </div>
  );
}
