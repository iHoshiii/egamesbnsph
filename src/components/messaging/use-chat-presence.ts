"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export function useChatPresence(
  conversationId: string,
  currentUserId: string,
  onRemoteRead: (userId: string, lastReadAt: string) => void,
) {
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);
  const pendingReadRef = useRef<string | null>(null);
  const lastSentRef = useRef(0);
  const isTypingSelfRef = useRef(false);
  const selfTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remoteTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const onRemoteReadRef = useRef(onRemoteRead);

  useEffect(() => {
    onRemoteReadRef.current = onRemoteRead;
  }, [onRemoteRead]);

  const sendEvent = useCallback((event: string, payload: Record<string, unknown>) => {
    if (!subscribedRef.current || !channelRef.current) return;
    void channelRef.current.send({ type: "broadcast", event, payload });
  }, []);

  const stopSelfTyping = useCallback(() => {
    if (!isTypingSelfRef.current) return;
    isTypingSelfRef.current = false;
    lastSentRef.current = 0;
    sendEvent("typing", { userId: currentUserId, isTyping: false });
  }, [currentUserId, sendEvent]);

  const clearTypingUser = useCallback((userId: string) => {
    const existing = remoteTimersRef.current.get(userId);
    if (existing) {
      clearTimeout(existing);
      remoteTimersRef.current.delete(userId);
    }
    setTypingUsers((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : prev));
  }, []);

  const broadcastRead = useCallback(
    (lastReadAt: string) => {
      pendingReadRef.current = lastReadAt;
      sendEvent("read", { userId: currentUserId, lastReadAt });
    },
    [currentUserId, sendEvent],
  );

  const notifyTyping = useCallback(
    (isTyping: boolean) => {
      if (selfTimerRef.current) {
        clearTimeout(selfTimerRef.current);
        selfTimerRef.current = null;
      }
      if (!isTyping) {
        stopSelfTyping();
        return;
      }
      const now = Date.now();
      if (!isTypingSelfRef.current || now - lastSentRef.current >= 1200) {
        isTypingSelfRef.current = true;
        lastSentRef.current = now;
        sendEvent("typing", { userId: currentUserId, isTyping: true });
      }
      selfTimerRef.current = setTimeout(stopSelfTyping, 2500);
    },
    [currentUserId, sendEvent, stopSelfTyping],
  );

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    const remoteTimers = remoteTimersRef.current;

    async function subscribe() {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (data.session?.access_token) supabase.realtime.setAuth(data.session.access_token);

      const ch = supabase
        .channel(`room:${conversationId}`, { config: { broadcast: { self: false } } })
        .on("broadcast", { event: "typing" }, ({ payload }) => {
          const p = payload as { userId?: string; isTyping?: boolean };
          if (!p?.userId || p.userId === currentUserId) return;
          if (!p.isTyping) {
            clearTypingUser(p.userId);
            return;
          }
          setTypingUsers((prev) => (prev.includes(p.userId!) ? prev : [...prev, p.userId!]));
          const oldTimer = remoteTimers.get(p.userId);
          if (oldTimer) clearTimeout(oldTimer);
          remoteTimers.set(p.userId, setTimeout(() => clearTypingUser(p.userId!), 3200));
        })
        .on("broadcast", { event: "read" }, ({ payload }) => {
          const p = payload as { userId?: string; lastReadAt?: string };
          if (p?.userId && p.userId !== currentUserId && p.lastReadAt) {
            onRemoteReadRef.current(p.userId, p.lastReadAt);
          }
        })
        .subscribe((status) => {
          subscribedRef.current = status === "SUBSCRIBED";
          if (status === "SUBSCRIBED" && pendingReadRef.current) {
            void ch.send({
              type: "broadcast",
              event: "read",
              payload: { userId: currentUserId, lastReadAt: pendingReadRef.current },
            });
          }
        });
      channelRef.current = ch;
    }

    void subscribe();

    return () => {
      active = false;
      if (selfTimerRef.current) clearTimeout(selfTimerRef.current);
      remoteTimers.forEach((t) => clearTimeout(t));
      remoteTimers.clear();
      stopSelfTyping();
      subscribedRef.current = false;
      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [conversationId, currentUserId, clearTypingUser, stopSelfTyping]);

  return { typingUsers, notifyTyping, clearTypingUser, broadcastRead };
}
