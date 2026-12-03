"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Bookmark,
  ChevronRight,
  Handshake,
  HelpCircle,
  Home,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Settings,
  ShieldAlert,
  Store,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UnreadCounts } from "@/components/messaging/chat-sync";
import { useUnreadMessages } from "./use-unread-messages";

interface SidebarNavProps {
  userId: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  initialUnreadCounts: UnreadCounts;
}

export function SidebarNav({
  userId,
  isAuthenticated,
  isAdmin,
  initialUnreadCounts,
}: SidebarNavProps) {
  const pathname = usePathname();
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const unread = useUnreadMessages(userId, initialUnreadCounts);

  const items = [
    { href: "/", label: "Home", icon: Home, show: true, badge: 0 },
    { href: "/marketplace", label: "Marketplace", icon: Store, show: true, badge: 0 },
    { href: "/midmen", label: "Midman", icon: Handshake, show: true, badge: 0 },
    { href: "/scam-check", label: "Scam Check", icon: ShieldAlert, show: true, badge: 0 },
    { href: "/messages", label: "Messages", icon: MessageSquare, show: isAuthenticated, badge: unread.direct },
    { href: "/transactions", label: "Transactions", icon: ArrowLeftRight, show: isAuthenticated, badge: unread.transaction },
    { href: "/bookmarks", label: "Bookmarked", icon: Bookmark, show: isAuthenticated, badge: 0 },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: isAuthenticated, badge: 0 },
    { href: "/statistics", label: "Statistics", icon: BarChart3, show: isAuthenticated, badge: 0 },
    { href: "/admin", label: "Admin", icon: ShieldAlert, show: isAdmin, badge: 0 },
  ].filter((i) => i.show);

  return (
    <div className="hidden w-[72px] shrink-0 md:block">
      <aside
        data-expanded={pinnedOpen ? "true" : undefined}
        className="group/sidebar fixed inset-y-0 left-0 z-50 flex w-[72px] flex-col overflow-hidden border-r border-border bg-card px-4 py-3 transition-[width,box-shadow] duration-200 ease-out hover:w-56 hover:shadow-xl data-[expanded=true]:w-56 data-[expanded=true]:shadow-xl [@media(max-height:760px)]:py-2"
      >
        <div className="flex h-10 shrink-0 items-center justify-between gap-2 overflow-hidden [@media(max-height:760px)]:h-8">
          <Link href="/" onClick={() => setPinnedOpen(false)} className="flex items-center gap-3 overflow-hidden">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cta text-sm font-black tracking-tighter text-cta-foreground shadow-sm [@media(max-height:760px)]:h-8 [@media(max-height:760px)]:w-8 [@media(max-height:760px)]:rounded-lg [@media(max-height:760px)]:text-xs">
              EG
            </span>
            <span className="whitespace-nowrap text-base font-bold tracking-tight opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-data-[expanded=true]/sidebar:opacity-100">
              egamesbnsph
            </span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setPinnedOpen((v) => !v)}
          aria-label={pinnedOpen ? "Collapse sidebar" : "Expand sidebar"}
          className="mt-3 mb-1.5 flex shrink-0 items-center justify-between px-1 text-[11px] font-medium text-muted-foreground hover:text-foreground [@media(max-height:760px)]:mt-2 [@media(max-height:760px)]:mb-1 [@media(max-height:760px)]:text-[10px]"
        >
          <span>Menu</span>
          <ChevronRight className={cn("h-3.5 w-3.5 transition-transform lg:hidden", pinnedOpen && "rotate-180")} />
        </button>

        <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [@media(max-height:760px)]:gap-0.5">
          {items.map(({ href, label, icon: Icon, badge }) => {
            const active =
              href === "/"
                ? pathname === "/"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                title={label}
                aria-label={label}
                onClick={() => setPinnedOpen(false)}
                className={cn(
                  "relative flex h-9 shrink-0 items-center gap-3 overflow-hidden rounded-xl px-2.5 transition-colors [@media(max-height:760px)]:h-8 [@media(max-height:760px)]:rounded-lg",
                  active
                    ? "bg-cta text-cta-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <span className="relative shrink-0">
                  <Icon className="h-[18px] w-[18px] [@media(max-height:760px)]:h-4 [@media(max-height:760px)]:w-4" />
                  {badge > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white group-hover/sidebar:opacity-0 group-data-[expanded=true]/sidebar:opacity-0">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </span>
                <span className="whitespace-nowrap text-sm font-medium opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-data-[expanded=true]/sidebar:opacity-100">
                  {label}
                </span>
                {badge > 0 && (
                  <span className="ml-auto rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100 group-data-[expanded=true]/sidebar:opacity-100">
                    {badge >= 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex shrink-0 flex-col items-center gap-1 border-t border-border pt-2 group-hover/sidebar:flex-row group-hover/sidebar:justify-between group-hover/sidebar:gap-1 group-data-[expanded=true]/sidebar:flex-row group-data-[expanded=true]/sidebar:justify-between group-data-[expanded=true]/sidebar:gap-1 [@media(max-height:760px)]:gap-0.5 [@media(max-height:760px)]:pt-1.5">
          {[
            { href: isAuthenticated ? "/settings" : "/login", label: "Settings", icon: Settings, external: false },
            { href: "/guides/binding", label: "Help", icon: HelpCircle, external: false },
            { href: "mailto:aldwinloreto690@gmail.com", label: "Contact Us", icon: Mail, external: true },
          ].map(({ href, label, icon: Icon, external }) => {
            const isActive = !external && (pathname === href || pathname.startsWith(`${href}/`));
            const cls = cn(
              "flex h-8 w-8 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg transition-colors group-hover/sidebar:h-auto group-hover/sidebar:w-auto group-hover/sidebar:flex-1 group-hover/sidebar:px-1 group-hover/sidebar:py-1.5 group-data-[expanded=true]/sidebar:h-auto group-data-[expanded=true]/sidebar:w-auto group-data-[expanded=true]/sidebar:flex-1 group-data-[expanded=true]/sidebar:px-1 group-data-[expanded=true]/sidebar:py-1.5 [@media(max-height:760px)]:h-7 [@media(max-height:760px)]:w-7",
              isActive
                ? "bg-cta text-cta-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            );
            const content = (
              <>
                <Icon className="h-4 w-4 shrink-0 [@media(max-height:760px)]:h-3.5 [@media(max-height:760px)]:w-3.5" />
                <span className="hidden whitespace-nowrap text-[10px] font-medium group-hover/sidebar:block group-data-[expanded=true]/sidebar:block">
                  {label}
                </span>
              </>
            );
            return external ? (
              <a key={label} href={href} title={label} aria-label={label} className={cls}>
                {content}
              </a>
            ) : (
              <Link key={label} href={href} title={label} aria-label={label} className={cls}>
                {content}
              </Link>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
