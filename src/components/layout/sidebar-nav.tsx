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

interface SidebarNavProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
}

export function SidebarNav({ isAuthenticated, isAdmin }: SidebarNavProps) {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Home", icon: Home, show: true },
    { href: "/marketplace", label: "Marketplace", icon: Store, show: true },
    { href: "/midmen", label: "Midman", icon: ShieldCheck, show: true },
    { href: "/messages", label: "Messages", icon: MessageSquare, show: isAuthenticated },
    { href: "/transactions", label: "Transactions", icon: ArrowLeftRight, show: isAuthenticated },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: isAuthenticated },
    { href: "/admin", label: "Admin", icon: ShieldAlert, show: isAdmin },
  ].filter((i) => i.show);

  return (
    <div className="hidden w-[72px] shrink-0 md:block">
      <aside className="group/sidebar fixed inset-y-0 left-0 z-50 flex w-[72px] flex-col overflow-hidden border-r border-border bg-card px-4 py-4 transition-[width,box-shadow] duration-200 ease-out hover:w-56 hover:shadow-xl">
        <Link
          href="/"
          className="flex h-10 items-center gap-3 overflow-hidden"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cta text-cta-foreground shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="whitespace-nowrap text-base font-bold tracking-tight opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
            egamesbnsph
          </span>
        </Link>

        <span className="mt-5 mb-2 px-1 text-[11px] font-medium text-muted-foreground">
          Menu
        </span>

        <nav className="flex flex-1 flex-col gap-1.5">
          {items.map(({ href, label, icon: Icon }) => {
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
                className={cn(
                  "flex h-10 items-center gap-3 overflow-hidden rounded-xl px-2.5 transition-colors",
                  active
                    ? "bg-cta text-cta-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="whitespace-nowrap text-sm font-medium opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
