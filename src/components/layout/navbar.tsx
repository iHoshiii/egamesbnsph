import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getOpenReportCount } from "@/services/admin-case.service";
import { signOutAction } from "@/app/actions/auth";
import { AdminReportsBadge } from "./admin-reports-badge";
import { TopPillTabs } from "./top-pill-tabs";

async function TopBarUserArea() {
  const user = await getCurrentSessionUser();
  const isAdmin = user?.roles.some((r) => r.role === "ADMIN") ?? false;
  const openReportCount = isAdmin ? await getOpenReportCount() : 0;
  const displayName = user?.profile?.displayName ?? user?.profile?.username ?? "Account";
  const avatarUrl = user?.profile?.avatarUrl ?? null;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {user ? (
        <>
          {isAdmin && <AdminReportsBadge initialCount={openReportCount} />}
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border bg-card p-1 text-xs font-medium shadow-xs transition-colors hover:bg-muted sm:py-1 sm:pl-1 sm:pr-3 sm:text-sm"
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-7 w-7 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-foreground">
                {initial}
              </span>
            )}
            <span className="hidden max-w-28 truncate sm:inline">{displayName}</span>
          </Link>
          <form action={signOutAction}>
            <Button
              variant="outline"
              size="icon"
              type="submit"
              title="Sign out"
              className="h-9 w-9 rounded-full bg-card"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </form>
        </>
      ) : (
        <>
          <Link href="/login">
            <Button variant="ghost" size="sm" className="rounded-full px-2.5 sm:px-3">
              Sign in
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm" className="rounded-full px-3">
              Register
            </Button>
          </Link>
        </>
      )}
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2 font-bold tracking-tight">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cta text-xs font-black tracking-tighter text-cta-foreground md:hidden">
            EG
          </span>
          <span className="truncate text-sm font-bold tracking-tight sm:text-lg">
            egamesbnsph<span className="hidden font-normal text-muted-foreground sm:inline">: Gaming Marketplace</span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <Suspense fallback={<div className="h-9 w-28 animate-pulse rounded-full bg-muted sm:w-44" />}>
            <TopPillTabs />
          </Suspense>
          <Suspense fallback={<div className="h-9 w-20 animate-pulse rounded-full bg-muted sm:w-28" />}>
            <TopBarUserArea />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
