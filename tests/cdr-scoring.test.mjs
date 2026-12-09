// Run with: node --experimental-strip-types --test tests/cdr-scoring.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { computeGlobalCdr, allowedScores } from "../app/cdr-scoring.ts";

const cases = [
  // [M, O, JPS, CA, HH, PC, expected, rule]
  [0, 0, 0, 0, 0, 0, 0, "모두 정상"],
  [0, 0, 0, 0, 0, 1, 0, "M=0, 보조영역 1개만 손상 → 0"],
  [0, 0.5, 0, 0, 0, 1, 0.5, "M=0, 보조영역 2개 이상 손상 → 0.5"],
  [0, 3, 3, 3, 3, 3, 0.5, "M=0이면 최대 0.5"],
  [0.5, 0, 0, 0, 0, 0, 0.5, "M=0.5는 0이 될 수 없음"],
  [0.5, 1, 1, 0.5, 0.5, 0, 0.5, "M=0.5, ≥1이 2개 → 0.5"],
  [0.5, 1, 2, 1, 0, 0, 1, "M=0.5, ≥1이 3개 → 1"],
  [1, 1, 1, 1, 0, 0, 1, "M과 같은 점수 3개 → M"],
  [2, 0, 0, 0.5, 3, 3, 2, "3:2 분할(낮은 쪽 점수가 서로 다름) → M"],
  [1, 0, 0, 2, 2, 3, 1, "3:2 분할(높은 쪽 점수가 서로 다름) → M"],
  [1, 0, 1, 2, 3, 3, 3, "높은 쪽 3개 중 다수 점수(3) 선택"],
  [3, 0, 0, 1, 1, 2, 1, "낮은 쪽 동점(0,1) → M에 가까운 1"],
  [3, 3, 2, 2, 1, 1, 2, "WashU 동점 예시 → 2"],
  [1, 2, 0.5, 1, 1, 0, 1, "M과 같은 점수 2개, 양쪽 2개 이하 → M"],
  [2, 0, 0, 0, 1, 1, 0.5, "M≥1, 다수가 0 → 0.5"],
  [2, 3, 3, 3, 2, 1, 3, "높은 쪽 같은 점수 3개 → 3"],
];

for (const [m, o, j, ca, hh, pc, expected, rule] of cases) {
  test(`${rule}: M=${m} O=${o} JPS=${j} CA=${ca} HH=${hh} PC=${pc} → ${expected}`, () => {
    assert.equal(computeGlobalCdr(m, [o, j, ca, hh, pc]), expected);
  });
}

test("Global CDR은 항상 유효한 점수이며, M=0.5일 때 0이 나오지 않음", () => {
  const S = [0, 0.5, 1, 2, 3];
  const PC = [0, 1, 2, 3];
  for (const m of S) for (const o of S) for (const j of S) for (const ca of S) for (const hh of S) for (const pc of PC) {
    const r = computeGlobalCdr(m, [o, j, ca, hh, pc]);
    assert.ok(S.includes(r));
    if (m >= 0.5) assert.notEqual(r, 0);
    if (m === 0) assert.ok(r <= 0.5);
    if (m === 0.5) assert.ok(r === 0.5 || r === 1);
  }
});

test("위생 및 몸치장에는 0.5 선택지가 없음", () => {
  assert.deepEqual([...allowedScores("care")], [0, 1, 2, 3]);
  assert.deepEqual([...allowedScores("memory")], [0, 0.5, 1, 2, 3]);
});

test("CDR-SB staging ranges (O'Bryant 2008)", async () => {
  const { cdrSbStageIndex, CDR_SB_STAGES } = await import("../app/cdr-scoring.ts");
  const label = (sb) => CDR_SB_STAGES[cdrSbStageIndex(sb)]?.label ?? null;
  assert.equal(cdrSbStageIndex(null), -1);
  assert.equal(label(0), "정상");
  assert.equal(label(0.5), "의문");
  assert.equal(label(2.5), "의문");
  assert.equal(label(3), "매우 경도");
  assert.equal(label(4), "매우 경도");
  assert.equal(label(4.5), "경도");
  assert.equal(label(9), "경도");
  assert.equal(label(9.5), "중등도");
  assert.equal(label(15.5), "중등도");
  assert.equal(label(16), "고도");
  assert.equal(label(18), "고도");
});
