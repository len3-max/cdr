import assert from "node:assert/strict";
import test from "node:test";
import { ddxFlags, ddxResultSections, fourAtScore, hachinskiScore } from "../app/differential-scoring.ts";

const has = (flags, re) => flags.some((f) => re.test(f.text));

test("4AT totals and delirium alert at >=4", () => {
  assert.equal(fourAtScore({}), null);
  assert.deepEqual(fourAtScore({ "at4-alert": "0", "at4-amt": "1", "at4-attention": "1", "at4-acute": "0" }), { score: 2, complete: true });
  const flags = ddxFlags({ "at4-acute": "4" });
  assert.equal(flags[0].level, "alert");
  assert.ok(has(flags, /섬망 가능성/));
});

test("DLB possible vs probable", () => {
  assert.ok(has(ddxFlags({ "dlb-vh": "1" }), /DLB: possible/));
  assert.ok(has(ddxFlags({ "dlb-vh": "1", "dlb-rbd": "1" }), /DLB: probable/));
  assert.ok(has(ddxFlags({ "dlb-park": "1", "bio-dat": "low" }), /DLB: probable/));
  assert.ok(has(ddxFlags({ "bio-mibg": "low" }), /DLB: possible/));
  assert.ok(!has(ddxFlags({ "dlb-autonomic": "1" }), /DLB/));
});

test("bvFTD needs 3 of 6", () => {
  assert.ok(!has(ddxFlags({ "ftd-apathy": "1", "ftd-oral": "1" }), /bvFTD/));
  assert.ok(has(ddxFlags({ "ftd-apathy": "1", "ftd-oral": "1", "ftd-empathy": "1" }), /bvFTD: possible/));
});

test("PPA variants follow required counts", () => {
  assert.ok(!has(ddxFlags({ "ppa-sv-naming": "1", "ppa-sv-comp": "1" }), /PPA/), "root criterion required");
  assert.ok(has(ddxFlags({ "ppa-root": "1", "ppa-sv-naming": "1" }), /아형 핵심 특징을 확인/));
  assert.ok(has(ddxFlags({ "ppa-root": "1", "ppa-sv-naming": "1", "ppa-sv-comp": "1" }), /의미형/));
  assert.ok(has(ddxFlags({ "ppa-root": "1", "ppa-nfv-aos": "1" }), /비유창형/));
});

test("Hachinski thresholds", () => {
  const all = { "vas-abrupt": "1", "vas-stroke": "1", "vas-focal-sx": "1", "vas-focal-sign": "1" };
  assert.equal(hachinskiScore(all), 8);
  assert.ok(has(ddxFlags(all), /≥7/));
  assert.ok(has(ddxFlags({ "vas-abrupt": "1", "vas-fluct": "1", "vas-htn": "1" }), /5–6/));
  assert.ok(has(ddxFlags({ "vas-htn": "1" }), /≤4/));
});

test("NPH requires gait plus another feature", () => {
  assert.ok(!has(ddxFlags({ "nph-urinary": "1", "nph-cog": "1" }), /NPH 감별/));
  assert.ok(has(ddxFlags({ "nph-gait": "1", "nph-urinary": "1" }), /NPH 감별/));
});

test("depression uses checklist or scale cut-off", () => {
  assert.ok(has(ddxFlags({}, { scale: "S-GDS", score: 9 }), /가성치매/));
  assert.ok(!has(ddxFlags({}, { scale: "S-GDS", score: 7 }), /가성치매/));
  assert.ok(has(ddxFlags({}, { scale: "GDS-K", score: 18 }), /가성치매/));
  assert.ok(has(ddxFlags({ "dep-history": "1", "dep-antidep": "1" }), /가성치매/));
});

test("abnormal labs raise an alert; result text has sections", () => {
  const s = { "lab-b12": "abnormal", "lab-thyroid": "normal", "img-modality": "MRI", "img-mta-l": "3" };
  assert.ok(ddxFlags(s).some((f) => f.level === "alert" && /비타민 B12/.test(f.text)));
  const titles = ddxResultSections(s).map(([t]) => t);
  assert.deepEqual(titles, ["[가역적 원인 검사]", "[영상·바이오마커]", "[감별진단 요약]"]);
  assert.deepEqual(ddxResultSections({}), []);
});
