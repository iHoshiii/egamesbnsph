"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MidmanProfileDialog } from "./midman-profile-dialog";

export function MidmanViewProfileButton({ midmanId }: { midmanId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}>
        View Profile
      </Button>
      <MidmanProfileDialog midmanId={open ? midmanId : null} onOpenChange={setOpen} />
    </>
  );
}
