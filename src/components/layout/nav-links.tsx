"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Home,
  LayoutDashboard,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Store,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UnreadCounts } from "@/components/messaging/chat-sync";
import { useUnreadMessages } from "./use-unread-messages";

export function NavLinks({
  userId = null,
  isAuthenticated,
  isAdmin = false,
  initialUnreadCounts = { direct: 0, transaction: 0 },
}: {
  userId?: string | null;
  isAuthenticated: boolean;
  isAdmin?: boolean;
  initialUnreadCounts?: UnreadCounts;
}) {
  const pathname = usePathname();
  const unread = useUnreadMessages(userId, initialUnreadCounts);

  const links = [
    { href: "/", label: "Home", icon: Home, show: true, badge: 0 },
    { href: "/marketplace", label: "Marketplace", icon: Store, show: true, badge: 0 },
    { href: "/midmen", label: "Midman", icon: ShieldCheck, show: true, badge: 0 },
    { href: "/messages", label: "Messages", icon: MessageSquare, show: isAuthenticated, badge: unread.direct },
    { href: "/transactions", label: "Transactions", icon: ArrowLeftRight, show: isAuthenticated, badge: unread.transaction },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: isAuthenticated, badge: 0 },
    { href: "/admin", label: "Admin", icon: ShieldAlert, show: isAdmin, badge: 0 },
  ].filter((l) => l.show);

  return (
    <nav className="flex items-center gap-1 overflow-x-auto pb-0.5">
      {links.map(({ href, label, icon: Icon, badge }) => {
        const active =
          href === "/"
            ? pathname === "/"
            : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
              active
                ? "bg-cta text-cta-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
            {badge > 0 && (
              <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white">
                {badge >= 99 ? "99+" : badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
