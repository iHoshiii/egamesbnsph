"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListPagination, paginateList } from "@/components/ui/list-pagination";

export interface AuditLogRow {
  id: string;
  action: string;
  targetType: string;
  actorName: string;
  metadata: string | null;
  createdAt: string;
}

const AUDIT_PAGE_SIZE = 20;

export function AdminAuditLogsPanel({ auditLogs }: { auditLogs: AuditLogRow[] }) {
  const [page, setPage] = useState(1);
  const { items, safePage } = paginateList(auditLogs, page, AUDIT_PAGE_SIZE);

  return (
    <Card className="rounded-2xl">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Recent Audit Logs ({auditLogs.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        {items.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">No audit events recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {items.map((log) => (
              <div key={log.id} className="flex flex-wrap justify-between gap-2 border-b pb-2 last:border-0">
                <div>
                  <strong>{log.action}</strong> ({log.targetType}) by {log.actorName}
                  {log.metadata && <span className="ml-1.5 text-muted-foreground">({log.metadata})</span>}
                </div>
                <span className="text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
        <ListPagination page={safePage} totalItems={auditLogs.length} pageSize={AUDIT_PAGE_SIZE} onPageChange={setPage} />
      </CardContent>
    </Card>
  );
}
