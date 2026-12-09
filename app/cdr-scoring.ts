// Global CDR assignment following the Washington University (Knight ADRC) CDR scoring rules.
// https://knightadrc.wustl.edu/professionals-clinicians/cdr-dementia-staging-instrument/cdr-scoring-rules/
// The official rules do not cover every combination; see the notes beside each step.

export type CdrScore = 0 | 0.5 | 1 | 2 | 3;

export const CDR_SCORES: readonly CdrScore[] = [0, 0.5, 1, 2, 3];
// Personal Care has no 0.5 box on the CDR worksheet.
export const PERSONAL_CARE_SCORES: readonly CdrScore[] = [0, 1, 2, 3];

export function allowedScores(domainKey: string): readonly CdrScore[] {
  return domainKey === "care" ? PERSONAL_CARE_SCORES : CDR_SCORES;
}

/**
 * @param memory Memory box score (primary category)
 * @param secondary The five secondary box scores (O, JPS, CA, HH, PC)
 */
export function computeGlobalCdr(memory: CdrScore, secondary: readonly CdrScore[]): CdrScore {
  if (secondary.length !== 5) throw new Error("Global CDR needs exactly five secondary scores");
  const m = memory;

  // M = 0: CDR = 0 unless two or more secondary categories are impaired (>= 0.5).
  if (m === 0) return secondary.filter((v) => v >= 0.5).length >= 2 ? 0.5 : 0;

  // M = 0.5: CDR is 0.5 or 1; CDR = 1 if at least three others are >= 1.
  if (m === 0.5) return secondary.filter((v) => v >= 1).length >= 3 ? 1 : 0.5;

  const same = secondary.filter((v) => v === m).length;
  const lower = secondary.filter((v) => v < m);
  const higher = secondary.filter((v) => v > m);

  let result: CdrScore;
  if (same >= 3) {
    // At least three secondary categories equal M.
    result = m;
  } else if ((lower.length === 3 && higher.length === 2) || (lower.length === 2 && higher.length === 3)) {
    // Three on one side of M and two on the other: CDR = M.
    // (This rule is applied before the "majority are 0" rule when both could apply.)
    result = m;
  } else if (same >= 1 && lower.length <= 2 && higher.length <= 2) {
    // One or two equal M and no more than two on either side: CDR = M.
    result = m;
  } else {
    // Three or more on one side: the score held by most of them; a tie goes to the score closest to M.
    const side = lower.length >= 3 ? lower : higher;
    const counts = new Map<CdrScore, number>();
    side.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
    const top = Math.max(...counts.values());
    const tied = [...counts.entries()].filter(([, n]) => n === top).map(([v]) => v);
    tied.sort((a, b) => Math.abs(a - m) - Math.abs(b - m));
    result = tied[0];
  }

  // M >= 1: CDR cannot be 0 (it is 0.5 when most secondary categories are 0).
  return result === 0 ? 0.5 : result;
}

export function globalCdrFromRecord(scores: Record<string, CdrScore | null>, secondaryKeys: readonly string[]): CdrScore | null {
  const m = scores.memory;
  const rest = secondaryKeys.map((k) => scores[k]);
  if (m === null || m === undefined || rest.some((v) => v === null || v === undefined)) return null;
  return computeGlobalCdr(m, rest as CdrScore[]);
}

// CDR-SB staging ranges (O'Bryant et al., Arch Neurol 2008). Reference only; Global CDR stays the primary stage.
export const CDR_SB_STAGES = [
  { range: "0", label: "정상", min: 0, max: 0 },
  { range: "0.5–2.5", label: "의문", min: 0.5, max: 2.5 },
  { range: "3.0–4.0", label: "매우 경도", min: 3, max: 4 },
  { range: "4.5–9.0", label: "경도", min: 4.5, max: 9 },
  { range: "9.5–15.5", label: "중등도", min: 9.5, max: 15.5 },
  { range: "16.0–18.0", label: "고도", min: 16, max: 18 },
] as const;

export function cdrSbStageIndex(sb: number | null): number {
  if (sb === null) return -1;
  return CDR_SB_STAGES.findIndex((stage) => sb >= stage.min && sb <= stage.max);
}

export const GLOBAL_CDR_LABELS: Record<CdrScore, string> = {
  0: "정상", 0.5: "의문 · 최경도", 1: "경도 치매", 2: "중등도 치매", 3: "고도 치매",
};
