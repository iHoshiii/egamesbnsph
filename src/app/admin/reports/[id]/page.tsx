import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ExternalLink, ShieldAlert } from "lucide-react";
import { getCurrentSessionUser } from "@/services/auth.service";
import { isAdminUser } from "@/services/admin.service";
import { getAdminReportCase } from "@/services/admin-case.service";
import { AdminCaseDealPanel } from "@/components/admin/admin-case-deal-panel";
import { AdminChatTranscript } from "@/components/admin/admin-chat-transcript";
import { AdminPurgeSurrenderButton } from "@/components/admin/admin-purge-surrender-button";
import { AdminReportActions } from "@/components/admin/admin-report-actions";
import { SurrenderDetailsCard } from "@/components/transaction/surrender-details-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function AdminReportCaseContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentSessionUser();
  if (!user) redirect(`/login?next=/admin/reports/${id}`);
  if (!(await isAdminUser(user.id))) redirect("/dashboard");

  const data = await getAdminReportCase(id);
  if (!data) notFound();

  const { report, proofUrl, targetUser, targetListing, transactionCase } = data;
  const reporterName =
    report.reporter.profile?.displayName ?? report.reporter.profile?.username ?? "User";
  const targetName = targetUser
    ? `${targetUser.midmanProfile?.displayName ?? targetUser.profile?.displayName ?? "User"} (@${targetUser.profile?.username ?? "user"})`
    : targetListing?.title ?? report.targetId;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Back to Admin Moderation
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-destructive" />
          <h1 className="text-2xl font-bold tracking-tight">Report Case #{report.id.slice(0, 8)}</h1>
        </div>
        <Badge variant={report.status === "OPEN" ? "destructive" : "secondary"}>{report.status}</Badge>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Report Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground">Reported Target</p>
              <p className="font-semibold text-foreground">
                <Badge variant="outline" className="mr-1.5">{report.targetType}</Badge>
                {targetName}
                {targetUser?.midmanProfile && <Badge className="ml-1.5 text-[10px]">Midman</Badge>}
              </p>
              {targetUser && <p className="text-muted-foreground">{targetUser.email}</p>}
            </div>
            <div>
              <p className="text-muted-foreground">Submitted By</p>
              <p className="font-semibold text-foreground">{reporterName}</p>
              <p className="text-muted-foreground">{report.reporter.email} · {report.createdAt.toLocaleString()}</p>
            </div>
          </div>

          <div className="rounded-md bg-muted/50 p-3">
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">Reason</p>
            <p className="whitespace-pre-wrap break-words text-foreground">
              {report.reason || "No reason provided."}
            </p>
          </div>

          {proofUrl && (
            <div className="space-y-2">
              <a
                href={proofUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                Open Uploaded Proof <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </CardContent>
      </Card>

      <AdminReportActions
        reportId={report.id}
        reportStatus={report.status}
        targetType={report.targetType}
        targetId={report.targetId}
        userStatus={targetUser?.profile?.status ?? null}
        midmanStatus={targetUser?.midmanProfile?.verificationStatus ?? null}
      />

      {transactionCase ? (
        <>
          <AdminCaseDealPanel deal={transactionCase} />
          {transactionCase.surrenders.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Surrendered Verification Info (Case Access)</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                {transactionCase.surrenders.map((s) => (
                  <div key={s.id} className="space-y-2">
                    <SurrenderDetailsCard item={s} />
                    <AdminPurgeSurrenderButton surrenderId={s.id} reportId={report.id} status={s.status} />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <AdminChatTranscript title="Transaction Room Chat" messages={transactionCase.txMessages} />
            <AdminChatTranscript title="Buyer & Seller Direct Chat" messages={transactionCase.directMessages} />
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-xs text-muted-foreground">
            No linked transaction conversation was found for this report.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function AdminReportCasePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8"><div className="h-96 animate-pulse rounded-xl bg-muted" /></div>}>
      <AdminReportCaseContent params={params} />
    </Suspense>
  );
}
