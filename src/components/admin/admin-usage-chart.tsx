"use client";

import { useState } from "react";
import { buildSmoothAreaPath } from "@/lib/utils/statistics";
import type { AdminUsagePoint } from "@/lib/utils/admin-usage";

interface AdminUsageChartProps {
  series: AdminUsagePoint[];
}

const W = 1000;
const H = 200;
const PAD_X = 0;
const PAD_Y = 14;

export function AdminUsageChart({ series }: AdminUsageChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [visible, setVisible] = useState({ activeUsers: true, newUsers: true, deals: true });

  const allVals = series.flatMap((p) => [
    visible.activeUsers ? p.activeUsers : 0,
    visible.newUsers ? p.newUsers : 0,
    visible.deals ? p.deals : 0,
  ]);
  const maxVal = Math.max(...allVals, 4);

  const activePath = buildSmoothAreaPath(series.map((p) => p.activeUsers), maxVal, W, H, PAD_X, PAD_Y);
  const newPath = buildSmoothAreaPath(series.map((p) => p.newUsers), maxVal, W, H, PAD_X, PAD_Y);
  const dealsPath = buildSmoothAreaPath(series.map((p) => p.deals), maxVal, W, H, PAD_X, PAD_Y);

  const activePoint = hoverIdx !== null ? series[hoverIdx] : null;
  const activePctX = hoverIdx !== null ? ((activePath.coords[hoverIdx]?.x ?? 0) / W) * 100 : 0;

  const toggles = [
    { key: "activeUsers" as const, label: "Active Users", dot: "bg-sky-400" },
    { key: "newUsers" as const, label: "New Signups", dot: "bg-emerald-400" },
    { key: "deals" as const, label: "Deals", dot: "bg-cta" },
  ];

  const hoverDots =
    hoverIdx === null
      ? []
      : [
          visible.activeUsers && { y: activePath.coords[hoverIdx]?.y ?? H, color: "bg-sky-400" },
          visible.newUsers && { y: newPath.coords[hoverIdx]?.y ?? H, color: "bg-emerald-400" },
          visible.deals && { y: dealsPath.coords[hoverIdx]?.y ?? H, color: "bg-cta" },
        ].filter((d): d is { y: number; color: string } => Boolean(d));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Hover across the chart to inspect activity per bucket</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {toggles.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setVisible((prev) => ({ ...prev, [t.key]: !prev[t.key] }))}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-opacity ${
                visible[t.key] ? "border-border bg-muted/40 text-foreground" : "border-border/50 text-muted-foreground opacity-45"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${t.dot}`} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative h-48 w-full" onMouseLeave={() => setHoverIdx(null)}>
        {/* Stretch viewBox across full container width so curves align with edge-to-edge axis labels */}
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full overflow-visible">
          <defs>
            {[
              { id: "adm-active", color: "#38bdf8", op: 0.28 },
              { id: "adm-new", color: "#34d399", op: 0.24 },
              { id: "adm-deals", color: "#facc15", op: 0.24 },
            ].map((g) => (
              <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={g.color} stopOpacity={g.op} />
                <stop offset="100%" stopColor={g.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((r) => (
            <line key={r} x1={0} x2={W} y1={PAD_Y + (H - PAD_Y * 2) * r} y2={PAD_Y + (H - PAD_Y * 2) * r} stroke="currentColor" strokeOpacity="0.09" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
          ))}

          {visible.deals && (<><path d={dealsPath.areaPath} fill="url(#adm-deals)" /><path d={dealsPath.linePath} fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>)}
          {visible.newUsers && (<><path d={newPath.areaPath} fill="url(#adm-new)" /><path d={newPath.linePath} fill="none" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>)}
          {visible.activeUsers && (<><path d={activePath.areaPath} fill="url(#adm-active)" /><path d={activePath.linePath} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>)}

          {activePath.coords.map((pt, i) => (
            <rect
              key={`${series[i]?.label ?? i}-${i}`}
              x={pt.x - W / Math.max(series.length, 1) / 2}
              y={0}
              width={W / Math.max(series.length, 1)}
              height={H}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
              onClick={() => setHoverIdx((prev) => (prev === i ? null : i))}
            />
          ))}
        </svg>

        {hoverIdx !== null && (
          <>
            <div className="pointer-events-none absolute inset-y-3 border-l border-dashed border-foreground/30" style={{ left: `${activePctX}%` }} />
            {hoverDots.map((dot, idx) => (
              <span
                key={idx}
                className={`pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-background ${dot.color}`}
                style={{ left: `${activePctX}%`, top: `${(dot.y / H) * 100}%` }}
              />
            ))}
          </>
        )}

        {activePoint && hoverIdx !== null && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-44 rounded-lg border border-border bg-popover/95 p-2.5 text-xs shadow-lg backdrop-blur-md"
            style={{ left: hoverIdx > series.length / 2 ? "1rem" : undefined, right: hoverIdx <= series.length / 2 ? "1rem" : undefined }}
          >
            <p className="mb-1.5 font-semibold text-foreground">{activePoint.label}</p>
            <div className="space-y-1 tabular-nums">
              <div className="flex justify-between gap-4"><span className="text-sky-400">Active Users</span><span className="font-medium text-foreground">{activePoint.activeUsers}</span></div>
              <div className="flex justify-between gap-4"><span className="text-emerald-400">New Signups</span><span className="font-medium text-foreground">{activePoint.newUsers}</span></div>
              <div className="flex justify-between gap-4"><span className="text-cta">Deals</span><span className="font-medium text-foreground">{activePoint.deals}</span></div>
              <div className="flex justify-between gap-4"><span className="text-muted-foreground">Messages</span><span className="font-medium text-foreground">{activePoint.messages}</span></div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground sm:text-[11px]">
        {series.map((p, i) => (
          <span key={`${p.label}-${i}`} className={`truncate ${series.length > 8 && i % 2 === 1 ? "hidden sm:inline" : ""}`}>
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}
