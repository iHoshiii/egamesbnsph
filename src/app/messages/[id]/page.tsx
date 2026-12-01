import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getDirectConversationListItems } from "@/services/messaging-list.service";
import { getInitialChatCache } from "@/services/messaging-detail.service";
import { markConversationRead } from "@/services/messaging-read.service";
import { getVerifiedMidmen } from "@/services/midman.service";
import { MessagesWorkspace } from "@/components/messaging/messages-workspace";

async function ConversationDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentSessionUser();
  if (!user) redirect(`/login?next=/messages/${id}`);

  const [initialActiveCache, initialItems, midmen] = await Promise.all([
    getInitialChatCache(id, user.id),
    getDirectConversationListItems(user.id),
    getVerifiedMidmen(),
  ]);
  if (!initialActiveCache) notFound();
  await markConversationRead(id, user.id);

  return (
    <MessagesWorkspace
      userId={user.id}
      initialItems={initialItems}
      initialSelectedId={id}
      initialActiveCache={initialActiveCache}
      openChatOnMobile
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

export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="h-[calc(100dvh-8rem)] animate-pulse bg-muted/30 md:h-[calc(100dvh-4rem)]" />}>
      <ConversationDetailContent params={params} />
    </Suspense>
  );
}
