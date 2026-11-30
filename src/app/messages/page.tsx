import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getDirectConversationListItems } from "@/services/messaging-list.service";
import { MessagesListClient } from "@/components/messaging/messages-list-client";

async function MessagesListContent() {
  const user = await getCurrentSessionUser();
  if (!user) redirect("/login?next=/messages");

  const initialItems = await getDirectConversationListItems(user.id);
  return <MessagesListClient userId={user.id} initialItems={initialItems} />;
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-8"><div className="h-72 animate-pulse rounded-xl bg-muted" /></div>}>
      <MessagesListContent />
    </Suspense>
  );
}
