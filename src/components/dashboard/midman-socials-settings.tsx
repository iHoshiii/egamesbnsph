"use client";

import { useState } from "react";
import { Link2, Save } from "lucide-react";
import { toast } from "sonner";
import { SOCIAL_PLATFORMS } from "@/lib/constants/social-brands";
import { updateMidmanSocialsAction } from "@/app/actions/midman";
import { updateUserSocialsAction } from "@/app/actions/profile";
import { SocialBrandIcon } from "@/components/midman/social-brand-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface InitialSocial {
  platform: string;
  handle: string | null;
  url: string;
}

interface SocialDraft {
  handle: string;
  url: string;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function MidmanSocialsSettings({
  initialSocials,
  scope = "midman",
}: {
  initialSocials: InitialSocial[];
  scope?: "midman" | "user";
}) {
  const [drafts, setDrafts] = useState<Record<string, SocialDraft>>(() => {
    const map: Record<string, SocialDraft> = {};
    for (const p of SOCIAL_PLATFORMS) {
      const found = initialSocials.find((s) => s.platform.toLowerCase() === p.platform.toLowerCase());
      map[p.platform] = { handle: found?.handle ?? "", url: found?.url ?? "" };
    }
    return map;
  });
  const [saving, setSaving] = useState(false);

  function updateField(platform: string, patch: Partial<SocialDraft>) {
    setDrafts((prev) => ({ ...prev, [platform]: { ...prev[platform], ...patch } }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const socials = SOCIAL_PLATFORMS.map((p) => ({
      platform: p.platform,
      handle: (drafts[p.platform]?.handle ?? "").trim(),
      url: normalizeUrl(drafts[p.platform]?.url ?? ""),
    })).filter((s) => s.url.length > 0);

    setSaving(true);
    const res =
      scope === "user"
        ? await updateUserSocialsAction({ socials })
        : await updateMidmanSocialsAction({ socials });
    setSaving(false);
    if (res.error) { toast.error(res.error); return; }
    toast.success("Social links saved.");
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Link2 className="h-4 w-4 text-cta" />Social Links
        </CardTitle>
        <CardDescription>
          Optional. Enter your display name and profile link for any socials you want shown.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {SOCIAL_PLATFORMS.map((p) => (
              <div key={p.platform} className="space-y-1.5 rounded-lg border bg-muted/20 p-2.5">
                <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <SocialBrandIcon platform={p.platform} size="md" />
                  {p.label}
                </label>
                <Input
                  value={drafts[p.platform]?.handle ?? ""}
                  onChange={(e) => updateField(p.platform, { handle: e.target.value })}
                  placeholder="Social Name"
                  className="h-8 text-xs"
                />
                <Input
                  value={drafts[p.platform]?.url ?? ""}
                  onChange={(e) => updateField(p.platform, { url: e.target.value })}
                  placeholder={p.placeholder}
                  className="h-8 text-xs"
                />
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-1">
            <Button type="submit" size="sm" disabled={saving} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />{saving ? "Saving..." : "Save Social Links"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
