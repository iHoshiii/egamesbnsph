"use client";

export type TransactionActionResult<T extends Record<string, unknown> = Record<string, unknown>> =
  Partial<T> & { error?: string };

// Uses keepalive fetch so clicking an approval and immediately navigating away still completes on the server
export async function postTransactionAction<T extends Record<string, unknown> = Record<string, unknown>>(
  payload: Record<string, unknown>,
): Promise<TransactionActionResult<T>> {
  try {
    const res = await fetch("/api/transactions/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok || typeof data.error === "string") {
      return { error: data.error ?? "Action failed." } as TransactionActionResult<T>;
    }
    return data as TransactionActionResult<T>;
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Network error." } as TransactionActionResult<T>;
  }
}
