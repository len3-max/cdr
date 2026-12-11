import assert from "node:assert/strict";
import test from "node:test";
import { historyFlags, historyResultSections, mtaAbnormal } from "../app/history-data.ts";
import { ddxFlags } from "../app/differential-scoring.ts";

const ctx = (over = {}) => ({ age: null, globalCdr: null, ddx: {}, ...over });
const has = (flags, re) => flags.some((f) => re.test(f.text));

test("early onset and family history", () => {
  assert.ok(has(historyFlags({ "onset-age": "58" }, ctx()), /조기 발병/));
  assert.ok(has(historyFlags({ "onset-age": "58", "fh-early": "1" }, ctx()), /유전 상담/));
  assert.ok(!has(historyFlags({ "onset-age": "72" }, ctx()), /조기 발병/));
  assert.ok(has(historyFlags({ "fh-early": "1" }, ctx()), /유전성 원인/));
});

test("cognition-impairing medications and alcohol", () => {
  assert.ok(has(historyFlags({ "med-benzo": "1" }, ctx()), /벤조디아제핀/));
  assert.ok(has(historyFlags({ "hx-alcohol": "과음" }, ctx()), /티아민/));
});

test("ARIA risk factors combine history and imaging", () => {
  assert.ok(!has(historyFlags({}, ctx()), /ARIA/));
  const f = historyFlags({ apoe: "homo", "med-anticoagulant": "1" }, ctx({ ddx: { "img-cmb": "5+" } }));
  assert.ok(has(f, /APOE ε4 동형접합, 항응고제 복용, 미세출혈 5개 이상/));
});

test("driving severity depends on Global CDR", () => {
  assert.equal(historyFlags({ "safe-driving": "1" }, ctx({ globalCdr: 1 }))[0].level, "alert");
  assert.equal(historyFlags({ "safe-driving": "1" }, ctx({ globalCdr: 0.5 }))[0].level, "info");
  assert.ok(has(historyFlags({ "safe-alone": "1" }, ctx({ globalCdr: 2 })), /혼자 거주/));
  assert.ok(historyFlags({ "safe-abuse": "1" }, ctx()).some((f) => f.level === "alert"));
});

test("MTA cut-off uses age", () => {
  assert.equal(mtaAbnormal(70, 2), true);
  assert.equal(mtaAbnormal(80, 2), false);
  assert.equal(mtaAbnormal(null, 3), null);
  assert.ok(has(ddxFlags({ "img-mta-l": "2" }, undefined, 70), /70세 기준\(≥2\) 이상/));
  assert.ok(!has(ddxFlags({ "img-mta-l": "2" }, undefined, 80), /이상 소견/));
  assert.ok(has(ddxFlags({ "img-mta-l": "2" }), /나이를 입력하면/));
});

test("result sections", () => {
  assert.deepEqual(historyResultSections({}, ctx()), []);
  const titles = historyResultSections({ "vr-htn": "1", apoe: "hetero", "safe-falls": "1" }, ctx()).map(([t]) => t);
  assert.deepEqual(titles, ["[병력·위험인자]", "[복용약·APOE]", "[안전]"]);
});

test("narrative history comes first in result copy and keeps line breaks", () => {
  const sections = historyResultSections({ "nar-cc": "자꾸 같은 말을 물어요", "nar-hpi": "2년 전 시작\n최근 악화", "inf-reliability": "중간" }, ctx());
  assert.equal(sections[0][0], "[병력 서술]");
  assert.deepEqual(sections[0][1], ["주호소: 자꾸 같은 말을 물어요", "현병력: 2년 전 시작\n최근 악화"]);
  assert.ok(sections[1][1].some((l) => /정보 신뢰도: 중간/.test(l)));
});
