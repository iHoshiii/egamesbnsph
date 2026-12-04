"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LoginFormFields } from "./login-form-fields";
import { RegisterFormFields } from "./register-form-fields";

type AuthModalMode = "login" | "register";

interface AuthModalContextValue {
  openAuthModal: (mode: AuthModalMode, next?: string) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue>({
  openAuthModal: () => {},
  closeAuthModal: () => {},
});

export function useAuthModal() {
  return useContext(AuthModalContext);
}

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthModalMode>("login");
  const [nextPath, setNextPath] = useState("/");

  const openAuthModal = useCallback((nextMode: AuthModalMode, next = "/") => {
    setMode(nextMode);
    setNextPath(next.startsWith("/") && !next.startsWith("//") ? next : "/");
    setOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setOpen(false), []);

  return (
    <AuthModalContext.Provider value={{ openAuthModal, closeAuthModal }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] gap-3.5 overflow-y-auto rounded-2xl p-5 sm:max-w-[430px] sm:p-6">
          <DialogHeader className="pr-8">
            <DialogTitle className="text-lg font-semibold tracking-tight sm:text-xl">
              {mode === "login" ? "Log in to egamesbnsph" : "Create egamesbnsph account"}
            </DialogTitle>
          </DialogHeader>
          {mode === "login" ? (
            <LoginFormFields
              next={nextPath}
              onSwitchToRegister={() => setMode("register")}
              onNavigateAway={closeAuthModal}
            />
          ) : (
            <RegisterFormFields
              next={nextPath}
              onSwitchToLogin={() => setMode("login")}
            />
          )}
        </DialogContent>
      </Dialog>
    </AuthModalContext.Provider>
  );
}
