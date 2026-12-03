"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { purgeSurrenderFilesAction } from "@/app/actions/security";
import { Button } from "@/components/ui/button";

export function AdminPurgeSurrenderButton({
  surrenderId,
  reportId,
  status,
}: {
  surrenderId: string;
  reportId: string;
  status: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (status === "PURGED") {
    return <p className="text-[11px] text-muted-foreground">Private files have been purged from storage.</p>;
  }

  async function handlePurge() {
    setBusy(true);
    const res = await purgeSurrenderFilesAction(surrenderId, reportId);
    setBusy(false);
    setConfirming(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Sensitive verification files permanently deleted.");
    router.refresh();
  }

  if (!confirming) {
    return (
      <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-[11px] text-destructive" onClick={() => setConfirming(true)}>
        <Trash2 className="h-3 w-3" />
        Purge Private Files
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-medium text-destructive">Delete IDs, selfies, and video permanently?</span>
      <Button type="button" size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => setConfirming(false)} disabled={busy}>Cancel</Button>
      <Button type="button" size="sm" variant="destructive" className="h-7 text-[11px]" onClick={handlePurge} disabled={busy}>
        {busy ? "Purging..." : "Confirm Purge"}
      </Button>
    </div>
  );
}
