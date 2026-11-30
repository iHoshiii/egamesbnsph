import { Suspense } from "react";
import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentSessionUser } from "@/services/auth.service";
import { getUnreadCounts } from "@/services/messaging-read.service";
import { signOutAction } from "@/app/actions/auth";
import { NavLinks } from "./nav-links";
import { TopPillTabs } from "./top-pill-tabs";

async function TopBarUserArea() {
  const user = await getCurrentSessionUser();
  const displayName = user?.profile?.displayName ?? user?.profile?.username ?? "Account";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      {user ? (
        <>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border bg-card py-1 pl-1 pr-3 text-xs font-medium shadow-xs transition-colors hover:bg-muted sm:text-sm"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-bold text-foreground">
              {initial}
            </span>
            <span className="max-w-28 truncate">{displayName}</span>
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
            <Button variant="ghost" size="sm" className="rounded-full">
              Sign in
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm" className="rounded-full">
              Register
            </Button>
          </Link>
        </>
      )}
    </div>
  );
}

async function MobileNavBar() {
  const user = await getCurrentSessionUser();
  const isAdmin = Boolean(user?.roles.some((r) => r.role === "ADMIN"));
  const unreadCounts = user
    ? await getUnreadCounts(user.id)
    : { direct: 0, transaction: 0 };
  return (
    <div className="border-t bg-card px-4 py-1.5 md:hidden">
      <NavLinks
        userId={user?.id ?? null}
        isAuthenticated={Boolean(user)}
        isAdmin={isAdmin}
        initialUnreadCounts={unreadCounts}
      />
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-bold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-cta-foreground md:hidden">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="text-lg font-bold tracking-tight">egamesbnsph</span>
        </Link>

        <div className="flex items-center gap-3">
          <Suspense fallback={<div className="h-9 w-44 animate-pulse rounded-full bg-muted" />}>
            <TopPillTabs />
          </Suspense>
          <Suspense fallback={<div className="h-9 w-28 animate-pulse rounded-full bg-muted" />}>
            <TopBarUserArea />
          </Suspense>
        </div>
      </div>

      <Suspense fallback={null}>
        <MobileNavBar />
      </Suspense>
    </header>
  );
}
