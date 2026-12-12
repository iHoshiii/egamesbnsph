import { useState } from "react";
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("TurnstileWidget", () => {
  afterEach(() => {
    delete window.turnstile;
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("keeps captchaToken in FormData after parent re-renders and clears on resetKey change", async () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-site-key");
    let capturedCallback: ((token: string) => void) | undefined;
    const resetMock = vi.fn();
    const removeMock = vi.fn();
    window.turnstile = {
      render: vi.fn((_el, opts) => {
        capturedCallback = opts.callback;
        return "widget-1";
      }),
      reset: resetMock,
      remove: removeMock,
    };

    const { TurnstileWidget } = await import("./turnstile-widget");

    function Harness({ resetKey }: { resetKey: object }) {
      const [token, setToken] = useState("");
      return (
        <form data-testid="auth-form" data-token={token}>
          <TurnstileWidget resetKey={resetKey} onTokenChange={setToken} />
        </form>
      );
    }

    const firstKey = {};
    const { getByTestId, rerender } = render(<Harness resetKey={firstKey} />);
    expect(resetMock).not.toHaveBeenCalled();

    act(() => {
      capturedCallback?.("cf-token-123");
    });

    const form = getByTestId("auth-form") as HTMLFormElement;
    expect(form.dataset.token).toBe("cf-token-123");
    expect(new FormData(form).get("captchaToken")).toBe("cf-token-123");

    rerender(<Harness resetKey={{ error: "failed" }} />);
    expect(resetMock).toHaveBeenCalledTimes(1);
    expect(new FormData(form).get("captchaToken")).toBe("");
  });
});
