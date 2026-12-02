import { ShieldAlert } from "lucide-react";
import { ScamCheckClient } from "@/components/security/scam-check-client";

export const metadata = {
  title: "Scam Check | egamesbnsph",
  description: "Check a Game ID, GCash number, Facebook link, or username against confirmed scam records.",
};

export default function ScamCheckPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-destructive" />
          <h1 className="text-2xl font-bold tracking-tight">Scam Check Lookup</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Verify a Game ID, GCash or Maya number, Facebook profile link, or username against confirmed platform bans and blacklist records before trading.
        </p>
      </div>
      <ScamCheckClient />
    </div>
  );
}
