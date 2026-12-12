"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          size?: "normal" | "compact" | "flexible";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const SITE_KEY = (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "").trim();
const SCRIPT_ID = "cf-turnstile-script";
export const isTurnstileEnabled = Boolean(SITE_KEY);

interface TurnstileWidgetProps {
  resetKey?: unknown;
  onTokenChange?: (token: string) => void;
}

export function TurnstileWidget({ resetKey, onTokenChange }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onTokenChange);
  const resetKeyRef = useRef(resetKey);
  const prevResetKeyRef = useRef(resetKey);
  const [tokenState, setTokenState] = useState<{ key: unknown; value: string }>({
    key: resetKey,
    value: "",
  });
  // Derive an empty token immediately when resetKey changes without setState in an effect
  const token = Object.is(tokenState.key, resetKey) ? tokenState.value : "";

  useEffect(() => {
    onTokenRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    resetKeyRef.current = resetKey;
  }, [resetKey]);

  useEffect(() => {
    if (!SITE_KEY) return;
    let cancelled = false;

    const updateToken = (next: string) => {
      setTokenState({ key: resetKeyRef.current, value: next });
      onTokenRef.current?.(next);
    };

    const mount = () => {
      if (cancelled || !containerRef.current || !window.turnstile || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        theme: "auto",
        size: "flexible",
        callback: (t) => updateToken(t),
        "expired-callback": () => updateToken(""),
        "error-callback": () => updateToken(""),
      });
    };

    if (window.turnstile) {
      mount();
    } else {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mount);
      return () => {
        cancelled = true;
        script?.removeEventListener("load", mount);
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (Object.is(prevResetKeyRef.current, resetKey)) return;
    prevResetKeyRef.current = resetKey;
    if (!SITE_KEY || resetKey === undefined || !widgetIdRef.current || !window.turnstile) return;
    window.turnstile.reset(widgetIdRef.current);
    onTokenRef.current?.("");
  }, [resetKey]);

  if (!SITE_KEY) return null;

  return (
    <div className="w-full">
      <input type="hidden" name="captchaToken" value={token} readOnly />
      <div ref={containerRef} className="min-h-[65px] w-full" />
    </div>
  );
}
