// Keeps a login alive. Access tokens last about 30 minutes; the refresh token (30 days)
// buys a new pair. Refresh tokens are single-use, so only one refresh may run at a time,
// across tabs too, and the newest pair in localStorage always wins.
// (".ts" so `npm test` can load this file without a bundler.)
import { getAccessToken, getRefreshToken, saveTokens } from "./auth-client.ts";

/** ok = usable token stored; ended = log in again; offline = couldn't tell, keep the login. */
export type SessionState = "ok" | "ended" | "offline";

const RENEW_BEFORE_MS = 5 * 60 * 1000;

/** Milliseconds until a JWT expires (negative = expired). Unreadable tokens count as expired. */
export function msLeft(token: string | null, now = Date.now()): number {
  try {
    const part = (token ?? "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const exp = JSON.parse(atob(part)).exp;
    return typeof exp === "number" ? exp * 1000 - now : -1;
  } catch {
    return -1;
  }
}

async function renew(): Promise<SessionState> {
  // Another tab may have renewed it while this one waited.
  if (msLeft(getAccessToken()) > RENEW_BEFORE_MS) return "ok";
  const refresh = getRefreshToken();
  const usable = () => msLeft(getAccessToken()) > 0;
  if (!refresh) return usable() ? "ok" : "ended";
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  }).catch(() => null);
  // Logged out, or switched to Kid Mode, while waiting: leave what is stored now.
  if (getRefreshToken() !== refresh) return getRefreshToken() ? "ok" : "ended";
  if (res?.ok) {
    const d = await res.json().catch(() => null);
    if (getRefreshToken() !== refresh) return getRefreshToken() ? "ok" : "ended";
    if (d?.access) { saveTokens(d.access, d.refresh ?? refresh); return "ok"; }
    return "offline";
  }
  if (res?.status === 401) return usable() ? "ok" : "ended";
  return "offline";
}

let running: Promise<SessionState> | null = null;

export function keepSession(): Promise<SessionState> {
  running ??= (typeof navigator !== "undefined" && navigator.locks
    ? navigator.locks.request("artecks-session", () => renew()).then((s) => s)
    : renew()
  ).finally(() => { running = null; });
  return running;
}
