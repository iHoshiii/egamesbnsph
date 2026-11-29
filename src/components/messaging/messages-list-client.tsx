"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ChatAvatar } from "./chat-avatar";
import {
  ConversationReadBadge,
  type ConversationListItem,
} from "./conversation-read-badge";

export type { ConversationListItem };

async function fetchConversations(): Promise<ConversationListItem[]> {
  const res = await fetch("/api/messages", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load conversations.");
  const data = (await res.json()) as { items: ConversationListItem[] };
  return data.items;
}

export function MessagesListClient({
  userId,
  initialItems,
}: {
  userId: string;
  initialItems: ConversationListItem[];
}) {
  const { data: items } = useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: fetchConversations,
    initialData: initialItems,
    staleTime: 60_000,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold tracking-tight">Messages</h1>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No conversations yet. Browse the{" "}
            <Link href="/marketplace" className="font-medium text-primary hover:underline">
              Marketplace
            </Link>{" "}
            to message a seller.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((conv) => {
            const isUnread = conv.readStatus === "unread_by_me";
            const sentByMe =
              conv.readStatus === "seen_by_other" || conv.readStatus === "sent_unread";

            return (
              <Link key={conv.id} href={`/messages/${conv.id}`} className="block">
                <Card className={`transition-colors hover:bg-accent/40 ${isUnread ? "border-cta/60" : ""}`}>
                  <CardContent className="flex items-center justify-between gap-4 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <ChatAvatar
                        id={conv.otherId}
                        name={conv.otherName}
                        avatarUrl={conv.otherAvatarUrl}
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{conv.otherName}</span>
                          {conv.listingTitle && (
                            <Badge variant="outline" className="truncate font-normal">
                              {conv.listingTitle}
                            </Badge>
                          )}
                        </div>
                        <p className={`truncate text-sm ${isUnread ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                          {conv.lastMessageBody
                            ? sentByMe
                              ? `You: ${conv.lastMessageBody}`
                              : conv.lastMessageBody
                            : "No messages yet."}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {conv.listingPriceCentavos !== null && (
                        <span className="text-sm font-semibold text-primary">
                          {formatPhpFromCentavos(conv.listingPriceCentavos)}
                        </span>
                      )}
                      <ConversationReadBadge conv={conv} />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
