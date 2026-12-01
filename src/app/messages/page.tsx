import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getDirectConversationListItems } from "@/services/messaging-list.service";
import { getInitialChatCache } from "@/services/messaging-detail.service";
import { getVerifiedMidmen } from "@/services/midman.service";
import { MessagesWorkspace } from "@/components/messaging/messages-workspace";

async function MessagesContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/messages");

  const [initialItems, midmen] = await Promise.all([
    getDirectConversationListItems(user.id),
    getVerifiedMidmen(),
  ]);

  const firstId = initialItems[0]?.id ?? null;
  const initialActiveCache = firstId ? await getInitialChatCache(firstId, user.id) : null;

  return (
    <MessagesWorkspace
      userId={user.id}
      initialItems={initialItems}
      initialSelectedId={firstId}
      initialActiveCache={initialActiveCache}
      midmen={midmen.map((mm) => ({
        id: mm.id,
        displayName: mm.displayName,
        feeDescription: mm.feeDescription,
        availabilityStatus: mm.availabilityStatus,
        supportedGames: mm.supportedGames ?? [],
        feeTiers: mm.feeTiers.map((t) => ({
          minAmountCentavos: t.minAmountCentavos,
          maxAmountCentavos: t.maxAmountCentavos,
          flatFeeCentavos: t.flatFeeCentavos,
          percentBps: t.percentBps,
        })),
        swapFeeCentavos: mm.swapFeeCentavos,
        swapWithCashFeeCentavos: mm.swapWithCashFeeCentavos,
      }))}
    />
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="h-[calc(100dvh-8rem)] animate-pulse bg-muted/30 md:h-[calc(100dvh-4rem)]" />}>
      <MessagesContent />
    </Suspense>
  );
}
