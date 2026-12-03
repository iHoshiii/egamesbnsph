"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { uploadChatPhoto } from "@/lib/utils/chat-image";
import { PROFILE_COOLDOWN_MS } from "@/lib/validations/profile";
import { updateUserAvatarAction } from "@/app/actions/profile";
import { Button } from "@/components/ui/button";
import { ReceiptCameraCapture } from "@/components/transaction/receipt-camera-capture";

interface ProfileAvatarPickerProps {
  userId: string;
  displayName: string;
  initialAvatarUrl: string | null;
  avatarUpdatedAt: string | null;
  isAdmin?: boolean;
}

export function ProfileAvatarPicker({
  userId,
  displayName,
  initialAvatarUrl,
  avatarUpdatedAt: initialUpdatedAt,
  isAdmin = false,
}: ProfileAvatarPickerProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [updatedAt, setUpdatedAt] = useState<string | null>(initialUpdatedAt);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [cameraOpen, setCameraOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const closeCamera = useCallback(() => setCameraOpen(false), []);
  const initial = (displayName.trim()[0] ?? "U").toUpperCase();
  const effectiveUpdatedAt = updatedAt ?? initialUpdatedAt;
  const nextAllowedMs = effectiveUpdatedAt ? Date.parse(effectiveUpdatedAt) + PROFILE_COOLDOWN_MS : 0;
  const locked = !isAdmin && Boolean(effectiveUpdatedAt && nowMs < nextAllowedMs);
  const nextDateLabel = locked
    ? new Date(nextAllowedMs).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" })
    : null;

  async function handleFile(file: File | null) {
    if (!file || locked) return;
    setBusy(true);
    try {
      const publicUrl = await uploadChatPhoto(userId, file);
      const res = await updateUserAvatarAction(publicUrl);
      if ("error" in res && res.error) throw new Error(res.error);
      setAvatarUrl(publicUrl);
      if ("avatarUpdatedAt" in res && res.avatarUpdatedAt) {
        setUpdatedAt(res.avatarUpdatedAt);
        setNowMs(Date.now());
      }
      toast.success("Profile picture updated.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload photo.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setBusy(true);
    const res = await updateUserAvatarAction(null);
    setBusy(false);
    if ("error" in res && res.error) { toast.error(res.error); return; }
    setAvatarUrl(null);
    toast.success("Profile picture removed.");
    router.refresh();
  }

  const avatarImg = avatarUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatarUrl} alt={displayName} className="h-24 w-24 rounded-full border border-border object-cover" />
  ) : (
    <span className="flex h-24 w-24 items-center justify-center rounded-full border border-border bg-muted text-2xl font-bold text-foreground">
      {initial}
    </span>
  );

  return (
    <div className="flex shrink-0 flex-col items-center gap-2.5 sm:w-48 sm:border-r sm:border-border sm:pr-5">
      {avatarImg}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => { void handleFile(e.target.files?.[0] ?? null); e.target.value = ""; }}
        className="hidden"
      />
      <div className="grid w-full grid-cols-2 gap-1.5">
        <Button type="button" variant="outline" size="sm" disabled={busy || locked} onClick={() => fileRef.current?.click()} className="h-8 w-full cursor-pointer gap-1 px-2 text-xs">
          <Upload className="h-3.5 w-3.5 shrink-0" />{busy ? "Saving..." : "Upload"}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={busy || locked} onClick={() => setCameraOpen(true)} className="h-8 w-full cursor-pointer gap-1 px-2 text-xs">
          <Camera className="h-3.5 w-3.5 shrink-0" />Capture
        </Button>
        {avatarUrl && (
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={handleRemove} className="col-span-2 h-8 w-full cursor-pointer gap-1 text-xs text-destructive hover:bg-destructive/10">
            <Trash2 className="h-3.5 w-3.5" />Remove
          </Button>
        )}
      </div>
      {!isAdmin && (
        <p className="text-center text-[11px] text-muted-foreground">
          {locked && nextDateLabel ? `Photo locked until ${nextDateLabel}.` : "Photo can change once every 90 days."}
        </p>
      )}
      <ReceiptCameraCapture
        open={cameraOpen}
        onCapture={(file) => { setCameraOpen(false); void handleFile(file); }}
        onCancel={closeCamera}
      />
    </div>
  );
}
