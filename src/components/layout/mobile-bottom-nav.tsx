"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight, BarChart3, Handshake, HelpCircle, Home, LayoutDashboard,
  Mail, Menu, MessageSquare, Settings, ShieldAlert, Store, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthModal } from "@/components/auth/auth-modal-provider";
import type { UnreadCounts } from "@/types/messaging";
import { useUnreadMessages } from "./use-unread-messages";

interface MobileBottomNavProps {
  userId: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  initialUnreadCounts: UnreadCounts;
}

export function MobileBottomNav({
  userId,
  isAuthenticated,
  isAdmin,
  initialUnreadCounts,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);
  const { openAuthModal } = useAuthModal();
  const unread = useUnreadMessages(userId, initialUnreadCounts);

  const primaryTabs = isAuthenticated
    ? [
        { href: "/", label: "Home", icon: Home, badge: 0 },
        { href: "/marketplace", label: "Market", icon: Store, badge: 0 },
        { href: "/messages", label: "Chats", icon: MessageSquare, badge: unread.direct },
        { href: "/transactions", label: "Deals", icon: ArrowLeftRight, badge: unread.transaction },
      ]
    : [
        { href: "/", label: "Home", icon: Home, badge: 0 },
        { href: "/marketplace", label: "Market", icon: Store, badge: 0 },
        { href: "/midmen", label: "Midman", icon: Handshake, badge: 0 },
        { href: "/login", label: "Log in", icon: LayoutDashboard, badge: 0 },
      ];

  const drawerLinks = [
    { href: "/midmen", label: "Midman", icon: Handshake, show: true, external: false },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: isAuthenticated, external: false },
    { href: "/statistics", label: "Statistics", icon: BarChart3, show: isAuthenticated, external: false },
    { href: "/admin", label: "Admin", icon: ShieldAlert, show: isAdmin, external: false },
    { href: isAuthenticated ? "/settings" : "/login", label: "Settings", icon: Settings, show: true, external: false },
    { href: "/guides/binding", label: "Help", icon: HelpCircle, show: true, external: false },
    { href: "mailto:aldwinloreto690@gmail.com", label: "Contact Us", icon: Mail, show: true, external: true },
  ].filter((item) => item.show);

  const isDrawerRoute = drawerLinks.some(
    (l) => !l.external && (pathname === l.href || pathname.startsWith(`${l.href}/`)),
  );

  return (
    <>
      {sheetOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden" onClick={() => setSheetOpen(false)}>
          <div
            className="fixed inset-x-0 bottom-0 rounded-t-2xl border-t border-border bg-card p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Menu</span>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {drawerLinks.map(({ href, label, icon: Icon, external }) => {
                const active = !external && (pathname === href || pathname.startsWith(`${href}/`));
                const cls = cn(
                  "flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-medium transition-colors",
                  active
                    ? "border-cta bg-cta/15 text-cta font-semibold"
                    : "border-border bg-muted/30 text-foreground hover:bg-muted",
                );
                return external ? (
                  <a key={label} href={href} onClick={() => setSheetOpen(false)} className={cls}>
                    <Icon className="h-5 w-5" />
                    <span>{label}</span>
                  </a>
                ) : (
                  <Link key={label} href={href} onClick={() => setSheetOpen(false)} className={cls}>
                    <Icon className="h-5 w-5" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md pb-[env(safe-area-inset-bottom,0px)] md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          {primaryTabs.map(({ href, label, icon: Icon, badge }) => {
            const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
            const tabClass = cn(
              "relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
              active ? "text-cta font-semibold" : "text-muted-foreground hover:text-foreground",
            );
            if (!isAuthenticated && href === "/login") {
              return (
                <button key={href} type="button" onClick={() => openAuthModal("login", pathname || "/")} className={tabClass}>
                  <Icon className="h-5 w-5" />
                  <span className="truncate">{label}</span>
                </button>
              );
            }
            return (
              <Link key={href} href={href} className={tabClass}>
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {badge > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </span>
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={cn(
              "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
              sheetOpen || isDrawerRoute ? "text-cta font-semibold" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Menu className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
