// node --test --experimental-strip-types src/lib/*.test.ts  (npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { findContact } from "./contact-guard.ts";

const BAD = ["call 0912-345-678", "０９１２３４５６７８", "+886 912 345 678", "(02) 2345-6789", "sam@gmail.com",
  "https://sam.dev", "www.chess.tw", "LINE ID: sam123", "line: sam", "@843yqhoa", "加我line", "加賴 sam",
  "add me on LINE", "WhatsApp me", "IG: coach.sam", "微信 abc", "dm me"];
const GOOD = ["FIDE-rated player · Linkou", "Taught chess 2015-2020 in London", "Rating 1850, 12 years teaching",
  "Chess, English writing, AI for kids", "每週二 4:00-6:00 上課", "line up the pieces", "Ages 6–12",
  "Taught 2,000+ lessons since 2018", "學生超過 200 位"];

test("contact details are found", () => { for (const t of BAD) assert.ok(findContact(t), t); });
test("normal text is allowed", () => { for (const t of GOOD) assert.equal(findContact(t), null, t); });
