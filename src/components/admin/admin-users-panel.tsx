"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { moderateUserAccountAction, promoteUserToMidmanAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";

const USERS_PAGE_SIZE = 20;

export interface AdminUserRow {
  id: string;
  email: string;
  username: string;
  displayName: string;
  status: string;
  roles: string[];
  midmanProfileId: string | null;
  midmanStatus: string | null;
  listingsCount: number;
  dealsCount: number;
  createdAt: string;
}

type UserFilter = "ALL" | "ACTIVE" | "SUSPENDED" | "BANNED" | "MIDMAN" | "ADMIN";

export function AdminUsersPanel({ users, currentAdminId }: { users: AdminUserRow[]; currentAdminId: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserFilter>("ALL");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (filter === "ACTIVE" && u.status !== "ACTIVE") return false;
    if (filter === "SUSPENDED" && u.status !== "SUSPENDED") return false;
    if (filter === "BANNED" && u.status !== "BANNED") return false;
    if (filter === "MIDMAN" && !u.roles.includes("MIDMAN") && !u.midmanProfileId) return false;
    if (filter === "ADMIN" && !u.roles.includes("ADMIN")) return false;
    if (!q) return true;
    return [u.displayName, u.username, u.email].some((v) => v.toLowerCase().includes(q));
  });
  const paged = paginateList(filtered, page, USERS_PAGE_SIZE);

  async function runAction(userId: string, fn: () => Promise<{ ok?: boolean; error?: string }>, msg: string) {
    setBusyId(userId);
    const res = await fn();
    setBusyId(null);
    if (res.error) { toast.error(res.error); return; }
    toast.success(msg);
    router.refresh();
  }

  return (
    <Card className="rounded-2xl">
      <CardHeader className="space-y-3 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Users ({filtered.length} of {users.length})</CardTitle>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search name, @username, email..." className="h-8 pl-8 text-xs" />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "ACTIVE", "SUSPENDED", "BANNED", "MIDMAN", "ADMIN"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => { setFilter(f); setPage(1); }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                filter === f ? "bg-cta font-semibold text-cta-foreground" : "bg-muted/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-xs">
        {paged.items.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">No matching users found.</p>
        ) : (
          paged.items.map((u) => {
            const isAdmin = u.roles.includes("ADMIN");
            const isSelf = u.id === currentAdminId;
            const busy = busyId === u.id;
            return (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-muted/15 p-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-foreground">{u.displayName}</span>
                    <span className="text-muted-foreground">@{u.username}</span>
                    <Badge variant={u.status === "ACTIVE" ? "secondary" : "destructive"} className="h-4 px-1.5 text-[10px]">
                      {u.status}
                    </Badge>
                    {isAdmin && <Badge className="h-4 px-1.5 text-[10px]">ADMIN</Badge>}
                    {u.midmanStatus && (
                      <Badge variant="outline" className="h-4 gap-0.5 px-1.5 text-[10px]">
                        <ShieldCheck className="h-2.5 w-2.5 text-emerald-500" />
                        Midman: {u.midmanStatus}
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {u.email} · {u.listingsCount} listings · {u.dealsCount} deals · Joined {new Date(u.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {!isAdmin && !isSelf && (
                  <div className="flex flex-wrap gap-1.5">
                    {!u.midmanProfileId && u.status === "ACTIVE" && (
                      <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={busy} onClick={() => runAction(u.id, () => promoteUserToMidmanAction(u.id), `Promoted ${u.displayName} to Verified Midman.`)}>
                        Make Midman
                      </Button>
                    )}
                    {u.status !== "SUSPENDED" && (
                      <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={busy} onClick={() => runAction(u.id, () => moderateUserAccountAction(u.id, "SUSPENDED"), `Suspended ${u.displayName}.`)}>
                        Suspend
                      </Button>
                    )}
                    {u.status !== "BANNED" && (
                      <Button size="sm" variant="destructive" className="h-7 text-[11px]" disabled={busy} onClick={() => runAction(u.id, () => moderateUserAccountAction(u.id, "BANNED"), `Banned ${u.displayName}.`)}>
                        Ban
                      </Button>
                    )}
                    {u.status !== "ACTIVE" && (
                      <Button size="sm" variant="secondary" className="h-7 text-[11px]" disabled={busy} onClick={() => runAction(u.id, () => moderateUserAccountAction(u.id, "ACTIVE"), `Restored ${u.displayName}.`)}>
                        Restore
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
        <ListPagination page={paged.safePage} totalItems={filtered.length} pageSize={USERS_PAGE_SIZE} onPageChange={setPage} />
      </CardContent>
    </Card>
  );
}
