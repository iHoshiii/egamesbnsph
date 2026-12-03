"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type { UnreadCounts } from "@/components/messaging/chat-sync";
import {
  attachSharedUnreadRealtime,
  detachSharedUnreadRealtime,
} from "./unread-realtime";

const ZERO_COUNTS: UnreadCounts = { direct: 0, transaction: 0 };

async function fetchUnreadCounts(): Promise<UnreadCounts> {
  const res = await fetch("/api/messages/unread", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch unread counts.");
  const data = (await res.json()) as Partial<UnreadCounts>;
  return {
    direct: typeof data.direct === "number" ? data.direct : 0,
    transaction: typeof data.transaction === "number" ? data.transaction : 0,
  };
}

export function useUnreadMessages(
  userId: string | null,
  initialCounts: UnreadCounts,
): UnreadCounts {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: userId ? queryKeys.unreadMessages(userId) : ["unread-messages", "guest"],
    queryFn: fetchUnreadCounts,
    enabled: Boolean(userId),
    initialData: initialCounts,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (!userId) return;
    attachSharedUnreadRealtime(userId, queryClient, (url) => router.push(url));
    return () => detachSharedUnreadRealtime(userId);
  }, [userId, queryClient, router]);

  return userId ? (data ?? initialCounts) : ZERO_COUNTS;
}
