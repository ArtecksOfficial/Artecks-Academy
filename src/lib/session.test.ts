import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { keepSession, msLeft } from "./session.ts";

const store = new Map<string, string>();
Object.assign(globalThis, {
  window: globalThis,
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
});
const jwt = (min: number) => `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + min * 60 }))}.s`;
let calls = 0;
function server(status: number, body: unknown = {}, during?: () => void) {
  calls = 0;
  globalThis.fetch = (async () => { calls++; await new Promise((r) => setTimeout(r, 5)); during?.(); return new Response(JSON.stringify(body), { status }); }) as typeof fetch;
}
const login = (min: number) => { store.set("artecks_access", jwt(min)); store.set("artecks_refresh", "r1"); };
beforeEach(() => store.clear());

test("a fresh login isn't renewed", async () => {
  login(20); server(200);
  assert.equal(await keepSession(), "ok"); assert.equal(calls, 0);
});
test("an expired login is renewed once, even when asked twice at the same time", async () => {
  login(-60); server(200, { access: jwt(30), refresh: "r2" });
  assert.deepEqual(await Promise.all([keepSession(), keepSession()]), ["ok", "ok"]);
  assert.equal(calls, 1); assert.equal(store.get("artecks_refresh"), "r2"); assert.ok(msLeft(store.get("artecks_access")!) > 0);
});
test("a refused refresh ends the login; a server problem doesn't", async () => {
  login(-60); server(401); assert.equal(await keepSession(), "ended");
  server(502); assert.equal(await keepSession(), "offline"); assert.equal(store.get("artecks_refresh"), "r1");
  server(429); assert.equal(await keepSession(), "offline");
});
test("logging out or entering Kid Mode while waiting is respected", async () => {
  login(-60); server(200, { access: jwt(30), refresh: "r2" }, () => store.clear());
  assert.equal(await keepSession(), "ended"); assert.equal(store.size, 0);
  login(-60); server(200, { access: jwt(30), refresh: "r2" }, () => store.set("artecks_refresh", "kid"));
  assert.equal(await keepSession(), "ok"); assert.equal(store.get("artecks_refresh"), "kid");
});
test("unreadable tokens count as expired", () => { assert.ok(msLeft("junk") < 0); assert.ok(msLeft(null) < 0); });
