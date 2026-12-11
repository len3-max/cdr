import test from "node:test";
import assert from "node:assert/strict";
import { effectiveEtiology, etiologyCandidates, etiologyMedicationDx, criterionA, criterionB, domainResults, ncdDetermination, ncdResultSection, suggestSeverity, zLevel } from "../app/ncd-data.ts";

const base = (over = {}) => ({
  z: {}, ceradSkipped: false, kiadl: null,
  cdr: { community: null, home: null, care: null, global: null },
  barthel: null, fourAt: null, depressionHigh: false, ddxDepression: 0, ddx: {}, history: {}, ...over,
});

test("z thresholds: -2 major, -1 mild", () => {
  assert.equal(zLevel(-2), "major");
  assert.equal(zLevel(-1.99), "mild");
  assert.equal(zLevel(-1), "mild");
  assert.equal(zLevel(-0.99), "none");
});

test("domain level uses the worst test and can be overridden", () => {
  const ctx = base({ z: { ceradWordRecall: -2.4, ceradWordMemory: -0.5, ceradNaming: -1.2 } });
  const d = domainResults({}, ctx);
  assert.equal(d.find((x) => x.key === "memory").level, "major");
  assert.equal(d.find((x) => x.key === "language").level, "mild");
  assert.equal(d.find((x) => x.key === "executive").level, null);
  assert.equal(domainResults({ "dom-memory": "none" }, ctx).find((x) => x.key === "memory").level, "none");
  assert.equal(domainResults({}, base({ ...ctx, ceradSkipped: true })).every((x) => x.level === null), true);
});

test("criterion A needs concern", () => {
  const ctx = base({ z: { ceradWordRecall: -2.4 } });
  assert.equal(criterionA({}, ctx).status, "unknown");
  assert.equal(criterionA({ "concern-informant": "1" }, ctx).status, "met");
  assert.equal(criterionA({ "concern-informant": "1" }, base({ z: { ceradWordRecall: 0 } })).status, "unmet");
});

test("criterion B suggestion from K-IADL and CDR", () => {
  assert.equal(criterionB({}, base({ kiadl: 0.6 })).value, "interferes");
  assert.equal(criterionB({}, base({ kiadl: 0.2, cdr: { community: 0.5, home: 0.5, care: 0, global: 0.5 } })).value, "independent");
  assert.equal(criterionB({ b: "independent" }, base({ kiadl: 0.9 })).value, "independent");
  assert.equal(criterionB({}, base()).status, "unknown");
});

test("determination", () => {
  const s = { "concern-informant": "1", c: "1", d: "1" };
  const major = base({ z: { ceradWordRecall: -2.5 }, kiadl: 0.8, cdr: { community: 1, home: 1, care: 0, global: 1 } });
  const det = ncdDetermination(s, major);
  assert.equal(det.kind, "major");
  assert.equal(det.severity, "mild");
  assert.equal(ncdDetermination(s, base({ z: { ceradWordRecall: -1.5 }, kiadl: 0.1 })).kind, "mild");
  assert.equal(ncdDetermination(s, base({ z: { ceradWordRecall: -1.5 }, kiadl: 0.8 })).kind, "conflict");
  assert.equal(ncdDetermination({ "concern-informant": "1" }, major).kind, "incomplete");
  assert.equal(ncdDetermination({ ...s, c: "0" }, major).kind, "unmet");
  assert.equal(suggestSeverity(base({ cdr: { community: null, home: null, care: null, global: 3 } })), "severe");
});

test("result section", () => {
  assert.equal(ncdResultSection({}, base()), null);
  const s = { "concern-informant": "1", c: "1", d: "1", severity: "moderate", confirmed: "1" };
  const [title, lines] = ncdResultSection(s, base({ z: { ceradWordRecall: -2.5 }, kiadl: 0.8 }));
  assert.equal(title, "[진단 · DSM-5-TR 신경인지장애]");
  assert.equal(lines[0], "판정: 알츠하이머병에 의한 주요 신경인지장애, possible, 중등도 (임상의 확정)");
  assert.ok(lines.some((l) => l.startsWith("A. 인지 저하 [충족]")));
  const [, over] = ncdResultSection({ ...s, final: "mild", confirmed: "" }, base({ z: { ceradWordRecall: -2.5 }, kiadl: 0.8 }));
  assert.equal(over[0], "판정: 알츠하이머병에 의한 경도 신경인지장애, possible (자동 제안 · 확정 전)");
  assert.ok(over[1].startsWith("자동 판정: 주요 신경인지장애"));
});

test("etiology: AD certainty", () => {
  const s = { "concern-informant": "1", c: "1", d: "1" };
  const majorCtx = (h = {}, ddx = {}) => base({ z: { ceradWordRecall: -2.5, ceradNaming: -1.5 }, kiadl: 0.8, history: h, ddx });
  const gradual = { "onset-mode": "서서히", "onset-course": "점진적 진행" };
  assert.equal(effectiveEtiology(s, majorCtx(gradual)).certainty, "probable");
  assert.equal(effectiveEtiology(s, majorCtx()).certainty, "possible");
  assert.equal(effectiveEtiology(s, majorCtx({ "onset-mode": "갑자기" })), null);
  // mild NCD: probable only with genetic evidence
  const mild = base({ z: { ceradWordRecall: -1.5 }, kiadl: 0.1, history: gradual });
  assert.equal(effectiveEtiology(s, mild).certainty, "possible");
  assert.equal(effectiveEtiology({ ...s, genetic: "1" }, mild).certainty, "probable");
});

test("etiology: LBD, vascular, mixed and medication link", () => {
  const s = { "concern-informant": "1", c: "1", d: "1" };
  const ctx = (ddx, history = {}) => base({ z: { ceradTrailB: -2.2 }, kiadl: 0.8, ddx, history });
  const lbd = etiologyCandidates(s, ctx({ "dlb-vh": "1", "dlb-park": "1" }));
  assert.equal(lbd[0].key, "lbd");
  assert.equal(lbd[0].certainty, "probable");
  assert.equal(etiologyCandidates(s, ctx({ "dlb-rbd": "1" }))[0].certainty, "possible");
  const e = effectiveEtiology(s, ctx({ "dlb-vh": "1", "dlb-fluct": "1" }));
  assert.equal(etiologyMedicationDx(e), "DLB");
  const vas = effectiveEtiology(s, ctx({ "img-lacune": "1" }));
  assert.equal(vas.key, "vascular");
  assert.equal(vas.certainty, "probable");
  const memVas = { z: { ceradWordRecall: -2.5, ceradTrailB: -2.1 }, kiadl: 0.8, history: { "onset-course": "점진적 진행" } };
  assert.deepEqual(effectiveEtiology(s, base({ ...memVas, ddx: { "img-lacune": "1" } })).others, []);
  const mixed = effectiveEtiology(s, base({ ...memVas, ddx: { "img-lacune": "1", "bio-amyloid": "pos" } }));
  assert.equal(mixed.key, "vascular");
  assert.deepEqual(mixed.others, ["알츠하이머병"]);
  const manual = effectiveEtiology({ ...s, etiology: "ad", certainty: "probable" }, ctx({ "img-lacune": "1" }));
  assert.equal(manual.key, "ad");
  assert.deepEqual(manual.others, []);
  assert.equal(etiologyMedicationDx(manual), "");
  assert.equal(effectiveEtiology({ ...s, etiology: "undetermined" }, ctx({ "img-lacune": "1" })), null);
});
