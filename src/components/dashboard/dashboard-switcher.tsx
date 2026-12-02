"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardSwitcherProps {
  isMidman: boolean;
  openReportCount?: number;
}

export function DashboardSwitcher({
  isMidman,
  openReportCount = 0,
}: DashboardSwitcherProps) {
  const pathname = usePathname();
  const onAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  return (
    <div className="inline-flex w-fit flex-wrap items-center gap-1 rounded-full border border-border bg-card p-1 shadow-xs">
      <Link
        href="/dashboard"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
          !onAdmin
            ? "bg-cta font-semibold text-cta-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <LayoutDashboard className="h-3.5 w-3.5" />
        {isMidman ? "Midman Dashboard" : "User Dashboard"}
      </Link>
      <Link
        href="/admin"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
          onAdmin
            ? "bg-cta font-semibold text-cta-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <ShieldAlert className="h-3.5 w-3.5" />
        Admin Dashboard
        {openReportCount > 0 && (
          <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
            {openReportCount >= 99 ? "99+" : openReportCount}
          </span>
        )}
      </Link>
    </div>
  );
}
