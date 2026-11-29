"use client";

const AVATAR_TONES = [
  "bg-sky-600 text-white",
  "bg-emerald-600 text-white",
  "bg-violet-600 text-white",
  "bg-amber-600 text-white",
  "bg-rose-600 text-white",
  "bg-cyan-600 text-white",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function ChatAvatar({
  id,
  name,
  avatarUrl,
  size = "sm",
  title,
}: {
  id: string;
  name: string;
  avatarUrl?: string | null;
  size?: "sm" | "xs";
  title?: string;
}) {
  const dims = size === "xs" ? "h-4 w-4 text-[8px]" : "h-7 w-7 text-[11px]";
  const label = title ?? name;

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        title={label}
        className={`${dims} shrink-0 rounded-full object-cover ring-1 ring-border`}
      />
    );
  }

  return (
    <span
      title={label}
      aria-label={label}
      className={`${dims} ${getTone(id || name)} inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-1 ring-background`}
    >
      {getInitials(name)}
    </span>
  );
}
