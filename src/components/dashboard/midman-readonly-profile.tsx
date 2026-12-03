"use client";

import { User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileAvatarPicker } from "./profile-avatar-picker";

interface MidmanReadonlyProfileProps {
  userId: string;
  displayName: string;
  username: string;
  email: string;
  roles: string[];
  avatarUrl: string | null;
  avatarUpdatedAt: string | null;
}

export function MidmanReadonlyProfile({
  userId,
  displayName,
  username,
  email,
  roles,
  avatarUrl,
  avatarUpdatedAt,
}: MidmanReadonlyProfileProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <User className="h-4 w-4 text-cta" />Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <ProfileAvatarPicker
            userId={userId}
            displayName={displayName}
            initialAvatarUrl={avatarUrl}
            avatarUpdatedAt={avatarUpdatedAt}
            isAdmin={roles.includes("ADMIN")}
          />
          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="text-xs text-muted-foreground">Display Name</span>
              <p className="font-medium text-foreground">{displayName}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Username</span>
              <p className="font-medium text-foreground">@{username}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Email</span>
              <p className="font-medium text-foreground">{email}</p>
            </div>
            <div>
              <span className="text-xs text-muted-foreground">Roles</span>
              <div className="mt-0.5 flex flex-wrap gap-1.5">
                {roles.map((r) => (
                  <Badge key={r} variant="secondary" className="text-xs">{r}</Badge>
                ))}
              </div>
            </div>
          </div>
        </div>
        <p className="border-t border-border pt-3 text-xs text-muted-foreground">
          If you want to change your information, please contact the admin.
        </p>
      </CardContent>
    </Card>
  );
}
