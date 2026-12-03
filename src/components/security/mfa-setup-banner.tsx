import Link from "next/link";
import { Button } from "@/components/ui/button";

export function MfaSetupBanner({ roleLabel }: { roleLabel: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs sm:px-4 sm:py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-foreground">Enable 2FA to protect your {roleLabel} account</p>
        <p className="text-muted-foreground">
          Your role can view private receipts, verification IDs, and chats. Set up an Authenticator app in Settings.
        </p>
      </div>
      <Link href="/settings?tab=security#security-2fa" className="shrink-0">
        <Button size="sm" variant="outline" className="h-8 text-xs">Set Up 2FA</Button>
      </Link>
    </div>
  );
}
