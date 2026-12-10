import assert from "node:assert/strict";
import test from "node:test";
import { bpsdDomains, bpsdKey, careActions, treatmentFlags, treatmentPending, treatmentResultSections } from "../app/treatment-data.ts";

const ctx = (over = {}) => ({ globalCdr: null, history: {}, fn: {}, ddx: {}, depressionHigh: false, ...over });
const has = (flags, re) => flags.some((f) => re.test(f.text));
const level = (flags, re) => flags.find((f) => re.test(f.text))?.level;
const ids = (c) => careActions(c).map((a) => a.id);

test("care actions follow CDR, safety items and caregiver burden", () => {
  assert.deepEqual(ids(ctx()), []);
  assert.deepEqual(ids(ctx({ globalCdr: 0.5 })), ["center"]);
  assert.deepEqual(ids(ctx({ globalCdr: 1 })), ["center", "ltc", "copay"]);
  const drive = (cdr) => careActions(ctx({ globalCdr: cdr, history: { "safe-driving": "1" } })).find((a) => a.id === "drive");
  assert.equal(drive(1).urgent, true);
  assert.ok(!drive(0.5).urgent);
  assert.ok(ids(ctx({ history: { "safe-abuse": "1" } })).includes("abuse"));
  assert.ok(ids(ctx({ fn: { "zbi-version": "ZBI-4", "zbi-score": "9" } })).includes("caregiver"));
  assert.ok(!ids(ctx({ fn: { "zbi-version": "ZBI-4", "zbi-score": "30" } })).includes("caregiver"), "invalid ZBI ignored");
  assert.ok(!ids(ctx({ globalCdr: 0.5, history: { "safe-alone": "1" } })).includes("home"));
  assert.ok(ids(ctx({ globalCdr: 1, history: { "safe-alone": "1" } })).includes("home"));
});

test("pending count covers undecided actions and deprescribing rows", () => {
  const c = ctx({ globalCdr: 0.5, history: { "med-benzo": "1", "med-cholinesterase": "1" } });
  assert.equal(treatmentPending({}, c), 3); // center, cost, benzo decision
  assert.equal(treatmentPending({ "tx-act-center": "done", "tx-dp-med-benzo": "reduce" }, c), 1);
});

test("bradycardia and syncope on a cholinesterase inhibitor", () => {
  const onChEI = ctx({ history: { "med-cholinesterase": "1" } });
  assert.equal(level(treatmentFlags({ "tx-hr": "48" }, onChEI), /서맥/), "alert");
  assert.equal(level(treatmentFlags({ "tx-syncope": "1" }, ctx()), /실신/), "flag");
  assert.ok(!has(treatmentFlags({ "tx-hr": "62" }, onChEI), /맥박/));
  assert.ok(!has(treatmentFlags({ "tx-hr": "5" }, onChEI), /맥박/), "out-of-range heart rate ignored");
  assert.ok(has(treatmentFlags({}, ctx({ history: { "med-cholinesterase": "1", "med-anticholinergic": "1" } })), /상충/));
  assert.ok(has(treatmentFlags({ "tx-egfr": "25" }, ctx()), /메만틴/));
});

test("antipsychotic warnings: DLB and missing review date", () => {
  const ap = { "med-antipsychotic": "1" };
  assert.equal(level(treatmentFlags({}, ctx({ history: ap, ddx: { "dlb-vh": "1" } })), /과민반응/), "alert");
  assert.ok(has(treatmentFlags({}, ctx({ history: ap })), /재평가·감량 시점/));
  const fn = { "npi-agitation": "2" };
  assert.ok(!has(treatmentFlags({ [bpsdKey("npi-agitation", "review")]: "2027-01-07" }, ctx({ history: ap, fn })), /재평가·감량 시점/));
  assert.ok(!has(treatmentFlags({ "tx-dp-med-antipsychotic": "stop" }, ctx({ history: ap })), /재평가·감량 시점/));
  assert.ok(has(treatmentFlags({ [bpsdKey("npi-agitation", "drug")]: "start" }, ctx({ fn })), /유발 요인 확인과 비약물 중재 기록이 없습니다/));
});

test("BPSD cards sorted by caregiver distress, delirium first", () => {
  const fn = { "npi-apathy": "3", "npi-agitation": "1", "npi-agitation-d": "5" };
  assert.deepEqual(bpsdDomains(fn).map((d) => d.id), ["npi-agitation", "npi-apathy"]);
  assert.equal(level(treatmentFlags({}, ctx({ fn, ddx: { "at4-acute": "4" } })), /섬망 원인/), "alert");
  assert.ok(!has(treatmentFlags({}, ctx({ ddx: { "at4-acute": "4" } })), /섬망 원인/), "no BPSD, no delirium note");
});

test("advance care planning prompts by stage", () => {
  assert.equal(level(treatmentFlags({}, ctx({ globalCdr: 2 })), /사전돌봄계획/), "flag");
  assert.equal(level(treatmentFlags({}, ctx({ fn: { fast: "6a" } })), /사전돌봄계획/), "flag");
  assert.equal(level(treatmentFlags({}, ctx({ globalCdr: 0.5 })), /사전돌봄계획/), "info");
  assert.ok(!has(treatmentFlags({ "acp-advance": "안내함" }, ctx({ globalCdr: 2 })), /사전돌봄계획/));
  assert.ok(has(treatmentFlags({}, ctx({ fn: { fast: "7c" } })), /편안함 중심/));
});

test("result text sections", () => {
  const c = ctx({ globalCdr: 1, history: { "med-benzo": "1", "safe-wandering": "1" }, fn: { "npi-agitation": "2" } });
  const s = {
    "tx-goal-safety": "1", "tx-next-date": "2027-03-10", "tx-re-mmse": "1",
    "tx-dp-med-benzo": "reduce", "tx-dp-med-benzo-note": "취침 전 절반부터",
    [bpsdKey("npi-agitation", "cause-pain")]: "1", [bpsdKey("npi-agitation", "np-routine")]: "1", [bpsdKey("npi-agitation", "drug")]: "none",
    "tx-act-wander": "plan", "acp-capacity": "있음",
  };
  const map = Object.fromEntries(treatmentResultSections(s, c));
  assert.deepEqual(map["[치료 목표·추적]"], ["목표: 안전 확보", "다음 방문: 2027-03-10 (MMSE)"]);
  assert.deepEqual(map["[약물 점검]"], ["- 벤조디아제핀·Z-drug: 감량 (취침 전 절반부터)"]);
  assert.deepEqual(map["[행동·심리증상 계획]"], ["- 초조·공격성: 유발 요인(통증) · 비약물(일과 구조화) · 약물 없음"]);
  assert.ok(map["[돌봄·안전 연계]"].some((l) => /인식표.*\(계획\)/.test(l)));
  assert.ok(map["[돌봄·안전 연계]"].some((l) => /장기요양.*\(미정\)/.test(l)));
  assert.deepEqual(map["[사전돌봄계획]"], ["의사결정능력 있음"]);
  assert.deepEqual(treatmentResultSections({}, ctx()), []);
});
