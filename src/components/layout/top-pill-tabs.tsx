"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const PILL_TABS = [
  { href: "/marketplace", label: "Buy" },
  { href: "/listings/new", label: "Sell" },
];

export function TopPillTabs() {
  const pathname = usePathname();

  function isActive(tab: (typeof PILL_TABS)[number]) {
    if (tab.href === "/listings/new") {
      return pathname === "/listings/new";
    }
    return pathname === tab.href;
  }

  return (
    <div className="inline-flex items-center rounded-full border bg-card p-1 shadow-xs">
      {PILL_TABS.map((tab) => {
        const active = isActive(tab);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium transition-colors sm:px-4 sm:py-1.5 sm:text-sm",
              active
                ? "bg-cta text-cta-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
