"use client";

import { useState } from "react";
import { formatPhpFromCentavos } from "@/lib/utils/currency";
import { buildSmoothAreaPath } from "@/lib/utils/statistics";
import type { StatsChartPoint } from "@/types/statistics";

interface StatsAreaChartProps {
  series: StatsChartPoint[];
  showMidmanRevenue: boolean;
}

const W = 1000;
const H = 220;
const PAD_X = 0;
const PAD_Y = 16;

export function StatsAreaChart({ series, showMidmanRevenue }: StatsAreaChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [visible, setVisible] = useState({ selling: true, expenses: true, midman: true });

  const allVals = series.flatMap((p) => [
    visible.selling ? p.selling : 0,
    visible.expenses ? p.expenses : 0,
    showMidmanRevenue && visible.midman ? p.midman : 0,
  ]);
  const maxVal = Math.max(...allVals, 10000);

  const sellingPath = buildSmoothAreaPath(series.map((p) => p.selling), maxVal, W, H, PAD_X, PAD_Y);
  const expensePath = buildSmoothAreaPath(series.map((p) => p.expenses), maxVal, W, H, PAD_X, PAD_Y);
  const midmanPath = buildSmoothAreaPath(series.map((p) => p.midman), maxVal, W, H, PAD_X, PAD_Y);

  const activePoint = hoverIdx !== null ? series[hoverIdx] : null;
  const activePctX = hoverIdx !== null ? ((sellingPath.coords[hoverIdx]?.x ?? 0) / W) * 100 : 0;

  const toggles = [
    { key: "selling" as const, label: "Selling Revenue", dot: "bg-emerald-400" },
    { key: "expenses" as const, label: "Expenses", dot: "bg-rose-400" },
    ...(showMidmanRevenue ? [{ key: "midman" as const, label: "Midmanship", dot: "bg-cta" }] : []),
  ];

  const hoverDots =
    hoverIdx === null
      ? []
      : [
          visible.selling && { y: sellingPath.coords[hoverIdx]?.y ?? H, color: "bg-emerald-400" },
          visible.expenses && { y: expensePath.coords[hoverIdx]?.y ?? H, color: "bg-rose-400" },
          showMidmanRevenue && visible.midman && { y: midmanPath.coords[hoverIdx]?.y ?? H, color: "bg-cta" },
        ].filter((d): d is { y: number; color: string } => Boolean(d));

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Revenue and Expenses Trend</h2>
          <p className="text-xs text-muted-foreground">Hover across the chart to inspect exact totals</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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

      <div className="relative h-56 w-full" onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full overflow-visible">
          <defs>
            {[
              { id: "grad-selling", color: "#34d399", op: 0.3 },
              { id: "grad-expenses", color: "#fb7185", op: 0.22 },
              { id: "grad-midman", color: "#facc15", op: 0.26 },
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

          {visible.expenses && (<><path d={expensePath.areaPath} fill="url(#grad-expenses)" /><path d={expensePath.linePath} fill="none" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>)}
          {showMidmanRevenue && visible.midman && (<><path d={midmanPath.areaPath} fill="url(#grad-midman)" /><path d={midmanPath.linePath} fill="none" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>)}
          {visible.selling && (<><path d={sellingPath.areaPath} fill="url(#grad-selling)" /><path d={sellingPath.linePath} fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>)}

          {sellingPath.coords.map((pt, i) => (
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
              <div className="flex items-center justify-between gap-4"><span className="text-emerald-400">Selling</span><span className="font-medium text-foreground">{formatPhpFromCentavos(activePoint.selling)}</span></div>
              <div className="flex items-center justify-between gap-4"><span className="text-rose-400">Expenses</span><span className="font-medium text-foreground">{formatPhpFromCentavos(activePoint.expenses)}</span></div>
              {showMidmanRevenue && (
                <div className="flex items-center justify-between gap-4"><span className="text-cta">Midmanship</span><span className="font-medium text-foreground">{formatPhpFromCentavos(activePoint.midman)}</span></div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground sm:text-[11px]">
        {series.map((p, i) => (
          <span key={`${p.label}-${i}`} className={`truncate ${series.length > 6 && i % 2 === 1 ? "hidden sm:inline" : ""}`}>
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}
