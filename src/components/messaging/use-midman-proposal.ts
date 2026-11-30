"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { proposeMidmanAction, respondProposalAction } from "@/app/actions/messaging";

export interface ActiveProposalView {
  id: string;
  status: string;
  midmanName: string;
  midmanFee: string;
  buyerAccepted: boolean;
  sellerAccepted: boolean;
  proposedById: string;
  transactionId: string | null;
}

async function fetchLatestProposal(conversationId: string): Promise<ActiveProposalView | null> {
  const res = await fetch(`/api/messages/${conversationId}/proposal`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch proposal.");
  const data = (await res.json()) as { latestProposal: ActiveProposalView | null };
  return data.latestProposal;
}

export function useMidmanProposal(
  conversationId: string,
  initialProposal: ActiveProposalView | null,
) {
  const queryClient = useQueryClient();

  const { data: latestProposal } = useQuery({
    queryKey: queryKeys.proposal(conversationId),
    queryFn: () => fetchLatestProposal(conversationId),
    initialData: initialProposal,
    staleTime: 60_000,
  });

  useEffect(() => {
    let active = true;
    let channel: RealtimeChannel | null = null;
    const supabase = createClient();

    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (data.session?.access_token) supabase.realtime.setAuth(data.session.access_token);

      channel = supabase
        .channel(`proposals:${conversationId}:${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "transaction_proposals",
            filter: `conversation_id=eq.${conversationId}`,
          },
          () => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.proposal(conversationId) });
          },
        )
        .subscribe();
    })();

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  const proposeMutation = useMutation({
    mutationFn: async (midmanProfileId: string) => {
      const res = await proposeMidmanAction(conversationId, midmanProfileId);
      if (res.error) throw new Error(res.error);
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.proposal(conversationId) });
    },
  });

  const respondMutation = useMutation({
    mutationFn: async (input: { proposalId: string; decision: "ACCEPT" | "REJECT" }) => {
      const res = await respondProposalAction(input.proposalId, input.decision);
      if (res.error) throw new Error(res.error);
      return res;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.proposal(conversationId) });
    },
  });

  return {
    latestProposal: latestProposal ?? null,
    busy: proposeMutation.isPending || respondMutation.isPending,
    propose: proposeMutation.mutateAsync,
    respond: respondMutation.mutateAsync,
  };
}
