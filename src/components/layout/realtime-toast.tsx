"use client";

import { toast } from "sonner";

type ToastKind = "info" | "success" | "error";

// Render a clickable Sonner toast that navigates to the target notification route.
export function showNavToast(
  kind: ToastKind,
  message: string,
  href: string,
  navigate: (url: string) => void,
) {
  const id = toast[kind](
    <button
      type="button"
      onClick={() => {
        toast.dismiss(id);
        navigate(href);
      }}
      className="w-full cursor-pointer text-left"
    >
      <span>{message}</span>
    </button>,
    { className: "cursor-pointer" },
  );
}
