import assert from "node:assert/strict";
import test from "node:test";
import { cdrHints, gdsHints } from "../app/guide-hints.ts";

const blankCdr = { memory: null, orientation: null, judgment: null, community: null, home: null, care: null };
const base = { gds: null, cdr: blankCdr, global: null, mmse: null, z: {}, ceradSkipped: false, kiadl: null, fourAt: 0, depressionHigh: false, history: {} };
const ids = (hints) => hints.map((h) => h.id);

test("no CDR hints before any CDR score is entered", () => {
  assert.deepEqual(cdrHints({ ...base, fourAt: null }), []);
});

test("CDR memory and CERAD memory disagreements", () => {
  const low = cdrHints({ ...base, cdr: { ...blankCdr, memory: 0 }, z: { ceradWordRecall: -1.4, ceradWordMemory: 0.2 } });
  assert.deepEqual(ids(low), ["cdr-mem-low-z"]);
  assert.match(low[0].text, /단어목록 회상에서 기억 저하\(z -1.4\)/);
  const normal = cdrHints({ ...base, cdr: { ...blankCdr, memory: 1 }, z: { ceradWordRecall: -0.5 } });
  assert.deepEqual(ids(normal), ["cdr-mem-normal-z"]);
  assert.deepEqual(cdrHints({ ...base, cdr: { ...blankCdr, memory: 0 }, z: { ceradWordRecall: -1.4 }, ceradSkipped: true }), []);
});

test("pattern, K-IADL, MMSE, informant, depression and 4AT checks", () => {
  const h = cdrHints({
    ...base, fourAt: null, depressionHigh: true, kiadl: 0.8, mmse: 28, global: 1,
    cdr: { memory: 0, orientation: 1, judgment: 0, community: 0, home: 0, care: 2 },
    history: { "inf-relation": "없음(본인만)" },
  });
  assert.deepEqual(ids(h), ["cdr-4at", "cdr-mem0-others", "cdr-care-high", "cdr-kiadl-high", "cdr-mmse-high", "cdr-informant", "cdr-depression"]);
  const low = cdrHints({ ...base, kiadl: 0.1, mmse: 15, global: 0.5, cdr: { ...blankCdr, memory: 0.5, community: 1, home: 0.5 } });
  assert.deepEqual(ids(low), ["cdr-kiadl-low", "cdr-mmse-low"]);
});

test("GDS vs Global CDR range", () => {
  assert.deepEqual(gdsHints({ ...base, gds: 4, global: 1 }), []);
  assert.deepEqual(gdsHints({ ...base, gds: 5, global: 2 }), []);
  assert.deepEqual(gdsHints({ ...base, gds: 2, global: 0.5 }), []);
  assert.deepEqual(ids(gdsHints({ ...base, gds: 3, global: 1 })), ["gds-cdr"]);
  assert.deepEqual(ids(gdsHints({ ...base, gds: 4, global: 2 })), ["gds-cdr"]);
  const off = gdsHints({ ...base, gds: 6, global: 1 });
  assert.match(off[0].text, /GDS 6 단계의 CDR은 2–3이었습니다/);
  assert.match(gdsHints({ ...base, gds: 3, global: 1 })[0].text, /GDS 3 단계의 CDR은 0.5이었습니다/);
  assert.deepEqual(ids(gdsHints({ ...base, gds: 4, global: null, history: { "inf-reliability": "낮음" } })), ["gds-informant"]);
});
