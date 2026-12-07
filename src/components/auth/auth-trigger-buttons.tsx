"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuthModal } from "@/components/auth/auth-modal-provider";

export function AuthTriggerButtons() {
  const pathname = usePathname();
  const { openAuthModal, closeAuthModal } = useAuthModal();
  const safeNext =
    pathname && !["/login", "/register", "/forgot-password"].includes(pathname)
      ? pathname
      : "/";

  // Close the auth modal automatically as soon as sign-in succeeds and unmounts guest buttons
  useEffect(() => () => closeAuthModal(), [closeAuthModal]);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => openAuthModal("login", safeNext)}
        className="h-8 rounded-full px-2 text-xs sm:h-9 sm:px-3 sm:text-sm"
      >
        Log in
      </Button>
      <Button
        type="button"
        size="sm"
        onClick={() => openAuthModal("register", safeNext)}
        className="h-8 rounded-full px-2.5 text-xs sm:h-9 sm:px-3 sm:text-sm"
      >
        Register
      </Button>
    </>
  );
}
