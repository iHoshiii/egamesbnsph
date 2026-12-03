"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { BINDING_GUIDE_SECTIONS } from "@/lib/constants/binding-guide-sections";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface BindingGuideDialogProps {
  open: boolean;
  sectionId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function BindingGuideDialog({ open, sectionId, onOpenChange }: BindingGuideDialogProps) {
  const [showAll, setShowAll] = useState(false);

  const focused = sectionId
    ? BINDING_GUIDE_SECTIONS.find((s) => s.id === sectionId) ?? null
    : null;
  const visible = focused && !showAll ? [focused] : BINDING_GUIDE_SECTIONS;

  function handleOpenChange(next: boolean) {
    if (!next) setShowAll(false);
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-cta" />
            Account Binding Guide
          </DialogTitle>
          <DialogDescription>
            Follow these steps carefully before confirming. Never share passwords after changing them.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pt-1">
          {visible.map((sec) => (
            <div
              key={sec.id}
              className={`rounded-xl border p-3.5 ${
                focused?.id === sec.id ? "border-cta/60 bg-cta/5" : "border-border bg-muted/30"
              }`}
            >
              <p className="mb-2 text-sm font-semibold text-foreground">{sec.title}</p>
              <ol className="list-decimal space-y-1.5 pl-5 text-xs text-muted-foreground">
                {sec.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          ))}

          {focused && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full text-xs"
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll ? "Show only this step" : `Show all ${BINDING_GUIDE_SECTIONS.length} binding guides`}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
