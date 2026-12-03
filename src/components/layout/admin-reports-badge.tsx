"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";

async function fetchOpenReportCount(): Promise<number> {
  const res = await fetch("/api/admin/open-reports", { cache: "no-store" });
  if (!res.ok) return 0;
  const data = (await res.json()) as { count?: number };
  return typeof data.count === "number" ? data.count : 0;
}

export function AdminReportsBadge({ initialCount }: { initialCount: number }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: count = initialCount } = useQuery({
    queryKey: queryKeys.adminOpenReports(),
    queryFn: fetchOpenReportCount,
    initialData: initialCount,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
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
        .channel(`admin-reports:${crypto.randomUUID()}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "reports" }, (payload) => {
          const row = payload.new as { id?: string; target_type?: string };
          void queryClient.invalidateQueries({ queryKey: queryKeys.adminOpenReports() });
          const targetUrl = row.id ? `/admin/reports/${row.id}` : "/admin";
          const kind = row.target_type ? `${row.target_type.toLowerCase()} ` : "";
          toast.warning(`New ${kind}report submitted`, {
            description: "Click View Case to inspect evidence and chat logs.",
            action: { label: "View Case", onClick: () => router.push(targetUrl) },
          });
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "reports" }, () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.adminOpenReports() });
        })
        .subscribe();
    })();

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [queryClient, router]);

  return (
    <Link
      href="/admin"
      title="Admin Moderation"
      className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-2.5 text-xs font-medium shadow-xs transition-colors hover:bg-muted sm:px-3"
    >
      <ShieldAlert className="h-4 w-4 text-destructive" />
      <span className="hidden sm:inline">Admin</span>
      {count > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white">
          {count >= 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
