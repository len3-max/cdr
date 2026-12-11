import assert from "node:assert/strict";
import test from "node:test";
import { DDX_NOTES_PICK, ddxFlags, ddxPicks, ddxResultSections, ddxSummaryLines, fourAtScore, hachinskiScore } from "../app/differential-scoring.ts";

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

test("red flags: alert + per-item action, all-negative info, 4AT prompt", async () => {
  const { redFlagItems } = await import("../app/differential-scoring.ts");
  const flags = ddxFlags({ "rf-rapid": "1", "rf-acute": "1", "rf-early": "0" });
  assert.equal(flags[0].level, "alert");
  assert.ok(has(flags, /레드플래그 2개 \(빠른 진행, 급성/));
  assert.ok(has(flags, /RT-QuIC/));
  assert.ok(has(flags, /4AT가 시행되지 않았습니다/));
  assert.ok(!has(flags, /65세 이전/), "an item marked 없음 must not raise its action");
  const allNo = Object.fromEntries(redFlagItems.map((i) => [i.id, "0"]));
  const none = ddxFlags(allNo);
  assert.ok(none.every((f) => f.level === "info"));
  assert.ok(has(none, /모두 없음 확인/));
});

test("pertinent negatives ('0') are written to the result text, not counted as present", () => {
  const s = { "dlb-fluct": "0", "dlb-vh": "1", "rf-trauma": "0", "rf-meds": "1" };
  const text = ddxResultSections(s).map(([t, l]) => [t, ...l].join("\n")).join("\n");
  assert.match(text, /\[레드플래그 · 비전형 경과\]/);
  assert.match(text, /- 있음: 최근 약물 변화/);
  assert.match(text, /- 없음 확인: 최근 두부외상/);
  assert.match(text, /미확인 8개/);
  assert.match(text, /DLB 핵심 특징[\s\S]*없음 확인/);
});

test("Hachinski counts as answered when every item is marked 없음", async () => {
  const { hachinskiItems, hachinskiAnswered } = await import("../app/differential-scoring.ts");
  const allNo = Object.fromEntries(hachinskiItems.map((i) => [i.id, "0"]));
  assert.equal(hachinskiAnswered(allNo), true);
  assert.equal(hachinskiScore(allNo), 0);
  assert.ok(has(ddxFlags(allNo), /Hachinski 0점/));
});

test("summary picks: only picked flags and note, stale picks ignored", () => {
  const s = { "dlb-vh": "1", "dlb-park": "1", "ddx-notes": "DAT 스캔 고려" };
  const all = ddxSummaryLines(s);
  assert.ok(all.length >= 2);
  assert.ok(all.some((l) => l.startsWith("감별 소견:")));
  const first = ddxFlags(s)[0].text;
  assert.deepEqual(ddxSummaryLines(s, undefined, null, [first, "없어진 항목"]), [`- ${first}`]);
  assert.deepEqual(ddxSummaryLines(s, undefined, null, [DDX_NOTES_PICK]), ["감별 소견: DAT 스캔 고려"]);
  assert.deepEqual(ddxSummaryLines(s, undefined, null, []), []);
  assert.deepEqual(ddxPicks({ "ddx-picks": "not json" }), []);
  assert.deepEqual(ddxPicks({ "ddx-picks": JSON.stringify(["a", 1]) }), ["a"]);
});
