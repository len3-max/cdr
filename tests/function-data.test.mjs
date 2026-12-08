import assert from "node:assert/strict";
import test from "node:test";
import { barthelLevel, barthelScore, compareWithPrevious, functionFlags, functionResultSections, npiTotals, zbiInterpretation, zbiValue } from "../app/function-data.ts";

const now = (over = {}) => ({ date: "2026-12-08", mmse: null, cdrSb: null, globalCdr: null, gds: null, ...over });
const ctx = (over = {}) => ({ now: now(), ddx: {}, antipsychotic: false, ...over });
const has = (flags, re) => flags.some((f) => re.test(f.text));

test("Barthel totals and levels", () => {
  assert.equal(barthelScore({}), null);
  assert.deepEqual(barthelScore({ "bi-feeding": "10", "bi-transfer": "15" }), { score: 25, complete: false });
  assert.equal(barthelLevel(100), "독립");
  assert.equal(barthelLevel(95), "경도 의존");
  assert.equal(barthelLevel(61), "중등도 의존");
  assert.equal(barthelLevel(60), "중증 의존");
  assert.equal(barthelLevel(20), "완전 의존");
});

test("NPI totals count only present domains", () => {
  const t = npiTotals({ "npi-hallucination": "2", "npi-hallucination-d": "4", "npi-apathy": "0", "npi-apathy-d": "5" });
  assert.deepEqual(t, { answered: 2, present: ["환각"], severity: 2, distress: 4 });
  const f = functionFlags({ "npi-hallucination": "2", "npi-hallucination-d": "4" }, ctx());
  assert.ok(has(f, /DLB 환시 항목/));
  assert.ok(has(f, /보호자 고통이 심한 증상: 환각/));
  assert.ok(!has(functionFlags({ "npi-hallucination": "1" }, ctx({ ddx: { "dlb-vh": "1" } })), /DLB 환시 항목/));
});

test("FAST vs GDS discrepancy", () => {
  assert.ok(has(functionFlags({ fast: "6c" }, ctx({ now: now({ gds: 4 }) })), /차이가 큼/));
  assert.ok(!has(functionFlags({ fast: "5" }, ctx({ now: now({ gds: 4 }) })), /차이가 큼/));
});

test("ZBI validation and interpretation", () => {
  assert.equal(zbiValue({ "zbi-version": "ZBI-4", "zbi-score": "20" }).invalid, true);
  assert.equal(zbiInterpretation("ZBI-22", 45), "중등도–고도 부담");
  assert.ok(has(functionFlags({ "zbi-version": "ZBI-4", "zbi-score": "9" }, ctx()), /돌봄 지원/));
  assert.ok(!has(functionFlags({ "zbi-version": "ZBI-22", "zbi-score": "30" }, ctx()), /돌봄 지원/));
});

test("previous assessment comparison and rapid decline", () => {
  const s = { "prev-date": "2025-12-08", "prev-mmse": "24", "prev-cdrsb": "3" };
  const cmp = compareWithPrevious(s, now({ mmse: 20, cdrSb: 5.5 }));
  assert.equal(cmp.rows.length, 2);
  assert.equal(cmp.rows[0].change, -4);
  assert.ok(Math.abs(cmp.rows[0].perYear + 4) < 0.05);
  assert.ok(has(functionFlags(s, ctx({ now: now({ mmse: 20, cdrSb: 5.5 }) })), /빠른 진행/));
  assert.ok(!has(functionFlags({ ...s, "prev-mmse": "22" }, ctx({ now: now({ mmse: 20 }) })), /빠른 진행/));
  assert.equal(compareWithPrevious({ "prev-date": "2027-01-01", "prev-mmse": "24" }, now({ mmse: 20 })).years, null);
});

test("result sections", () => {
  assert.deepEqual(functionResultSections({}, ctx()), []);
  const titles = functionResultSections({ "bi-feeding": "5", "npi-apathy": "1", fast: "4", "zbi-version": "ZBI-22", "zbi-score": "10" }, ctx()).map(([t]) => t);
  assert.deepEqual(titles, ["[기본 일상생활능력 · Barthel]", "[신경정신증상 · NPI-Q]", "[FAST]", "[보호자 부담]"]);
});
