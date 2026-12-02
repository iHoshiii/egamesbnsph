import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SurrenderDetailsCard } from "./surrender-details-card";
import type { RoomSurrenderItem } from "@/types/surrender";

interface SurrenderSidebarPanelProps {
  isMidman: boolean;
  submissions: RoomSurrenderItem[];
}

export function SurrenderSidebarPanel({ isMidman, submissions }: SurrenderSidebarPanelProps) {
  if (!isMidman || submissions.length === 0) return null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-1.5 text-base">
          <ShieldCheck className="h-4 w-4 text-cta" />
          Surrendered Info (Midman Only)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {submissions.map((item) => (
          <SurrenderDetailsCard key={item.id} item={item} />
        ))}
      </CardContent>
    </Card>
  );
}
