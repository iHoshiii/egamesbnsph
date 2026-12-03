"use client";

import { useState } from "react";
import { AlertTriangle, ExternalLink, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { RoomSurrenderItem } from "@/types/surrender";
import { SurrenderPreviewModal, type SurrenderPreviewItem } from "./surrender-preview-modal";

interface SurrenderDetailsCardProps {
  item: RoomSurrenderItem;
}

export function SurrenderDetailsCard({ item }: SurrenderDetailsCardProps) {
  const [preview, setPreview] = useState<SurrenderPreviewItem | null>(null);
  const d = item.details;
  if (!d) return null;

  const photoButtons = [
    { label: "ID Front", title: "Valid ID Front", url: d.idFrontUrl },
    { label: "ID Back", title: "Valid ID Back", url: d.idBackUrl },
    { label: "Selfie + ID", title: "Selfie Holding ID", url: d.selfieWithIdUrl },
  ];

  const relatives = [
    { name: "Relative 1", fbUrl: d.relative1FbUrl, convoUrl: d.relative1ConvoUrl },
    { name: "Relative 2", fbUrl: d.relative2FbUrl, convoUrl: d.relative2ConvoUrl },
  ];

  function openFacebookPopup(url: string) {
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - 520) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - 720) / 2));
    window.open(url, "fb_profile_preview", `popup,width=520,height=720,left=${left},top=${top},noopener,noreferrer`);
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{item.userName}</p>
          <p className="truncate text-[11px] text-muted-foreground">Full Name: {d.fullName}</p>
        </div>
        <Badge variant={item.status === "APPROVED" ? "default" : item.status === "REJECTED" ? "destructive" : "secondary"} className="shrink-0">
          {item.status}
        </Badge>
      </div>

      {d.locationIpWarning && (
        <div className="flex items-start gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 p-2 text-[11px] text-amber-600 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{d.locationIpWarning}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 rounded-md bg-muted/40 p-2">
        <span className="flex min-w-0 flex-1 items-start gap-1 text-muted-foreground">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="min-w-0">
            {d.locationLabel && <strong className="font-semibold text-foreground">{d.locationLabel} · </strong>}
            {d.locationLat.toFixed(5)}, {d.locationLng.toFixed(5)}
            {d.locationAccuracyM !== null ? ` (~${Math.round(d.locationAccuracyM)}m)` : ""}
          </span>
        </span>
        <button
          type="button"
          onClick={() =>
            setPreview({
              kind: "map",
              title: d.locationLabel ?? "Captured Location",
              lat: d.locationLat,
              lng: d.locationLng,
              accuracyM: d.locationAccuracyM,
            })
          }
          className="shrink-0 cursor-pointer font-medium text-primary hover:underline"
        >
          View Map
        </button>
      </div>

      <div className="grid gap-1.5 sm:grid-cols-3">
        {photoButtons.map((btn) =>
          btn.url ? (
            <button
              key={btn.label}
              type="button"
              onClick={() => setPreview({ kind: "image", title: btn.title, url: btn.url! })}
              className="flex cursor-pointer items-center justify-between rounded border px-2 py-1.5 font-medium text-primary hover:bg-muted/40"
            >
              {btn.label} <span className="text-[11px] text-muted-foreground">View</span>
            </button>
          ) : null,
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {relatives.map((rel) => (
          <div key={rel.name} className="space-y-1 rounded border p-2">
            <p className="font-medium text-foreground">{rel.name}</p>
            <a
              href={rel.fbUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => {
                e.preventDefault();
                openFacebookPopup(rel.fbUrl);
              }}
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              Facebook Profile <ExternalLink className="h-3 w-3" />
            </a>
            {rel.convoUrl && (
              <div>
                <button
                  type="button"
                  onClick={() => setPreview({ kind: "image", title: `${rel.name} Conversation`, url: rel.convoUrl! })}
                  className="cursor-pointer text-primary hover:underline"
                >
                  View Conversation Screenshot
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {d.pledgeVideoUrl && (
        <div className="space-y-1.5">
          <span className="font-medium text-foreground">Pledge Video</span>
          <video controls src={d.pledgeVideoUrl} className="max-h-56 w-full rounded-md border bg-black" />
        </div>
      )}

      <SurrenderPreviewModal preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
