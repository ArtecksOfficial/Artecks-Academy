import { test } from "node:test";
import assert from "node:assert/strict";
import { afterLogin } from "./after-login.ts";

test("login lands on the dashboard unless a page was asked for", () => {
  assert.equal(afterLogin(null), "/dashboard");
  assert.equal(afterLogin(""), "/dashboard");
  assert.equal(afterLogin("/"), "/dashboard");
  assert.equal(afterLogin("/book?coach=2"), "/book?coach=2");
  assert.equal(afterLogin("//evil.example"), "/dashboard");
  assert.equal(afterLogin("https://evil.example"), "/dashboard");
});
