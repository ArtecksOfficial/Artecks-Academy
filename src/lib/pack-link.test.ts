import test from "node:test";
import assert from "node:assert/strict";
import { packPlace } from "./pack-link.ts";
import { afterLogin } from "./after-login.ts";

test("a plain pack link has only the subject and the child", () => {
  assert.equal(packPlace({ pack: 57 }), "/book?subject=ai_for_kids&pack=57");
});

test("the picked time survives logging in", () => {
  const place = { pack: 57, code: "12.abc_DEF-1", area: "Linkou", coach: 4, start: "2026-12-24T16:00:00+08:00" };
  const back = new URL(afterLogin(packPlace(place)), "https://academy.artecks.com").searchParams;
  assert.equal(back.get("start"), place.start);
  assert.equal(back.get("code"), place.code);
  assert.deepEqual([back.get("pack"), back.get("area"), back.get("coach")], ["57", "Linkou", "4"]);
});

test("the link back fits the backend's 300-character limit", () => {
  const url = packPlace({ pack: 999999, code: `999999.${"x".repeat(43)}`, area: "林口區新北市", coach: 9999, start: "2026-12-24T16:00:00+08:00" });
  assert.ok(url.length < 300, String(url.length));
});
