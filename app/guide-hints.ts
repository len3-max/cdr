// Contextual interview hints: cross-checks between what has been entered so far.
// They flag combinations worth a second look; none of them changes a score.

export type HintInput = {
  gds: number | null;
  cdr: Record<string, number | null>; // memory, orientation, judgment, community, home, care
  global: number | null;
  mmse: number | null;
  z: Record<string, number | null>; // CERAD z-scores by test key
  ceradSkipped: boolean;
  kiadl: number | null;
  fourAt: number | null; // 4AT total, null when not started
  depressionHigh: boolean;
  history: Record<string, string>;
};

export type Hint = { id: string; text: string };

const memoryTests: [string, string][] = [
  ["ceradWordMemory", "단어목록 기억"], ["ceradWordRecall", "단어목록 회상"],
  ["ceradWordRecognition", "단어목록 재인"], ["ceradPraxisRecall", "구성회상"],
];
const domainLabel: Record<string, string> = {
  memory: "기억", orientation: "지남력", judgment: "판단력", community: "사회활동", home: "집안생활", care: "위생·몸치장",
};
/** K-IADL cutoff the app uses for impaired instrumental function (same as 08 진단 기준 B). */
export const KIADL_CUTOFF = 0.43;

// GDS stage → Global CDR seen in the Korean GDS validation study (Choi SH et al.,
// J Korean Neurol Assoc 2002;20:612-617, Fig. 1; n=112, AD 41, VaD 37, controls 34).
// GDS 7 maps to expanded CDR 4–5 there; this app stops at CDR 3. Pairs outside are flagged.
export const gdsCdrRange: Record<number, [number, number]> = {
  1: [0, 0], 2: [0, 0.5], 3: [0.5, 0.5], 4: [0.5, 1], 5: [1, 2], 6: [2, 3], 7: [3, 3],
};
const rangeText = ([lo, hi]: [number, number]) => (lo === hi ? `${lo}` : `${lo}–${hi}`);

// MMSE vs Global CDR. Perneczky 2006 (Am J Geriatr Psychiatry 14:139-144) maps MMSE 26–29 to
// CDR 0.5, 21–25 to CDR 1 and 11–20 to CDR 2. High flag: MMSE ≥27 with CDR ≥1 sits above
// the CDR 1 band and at the dementia cut score O'Bryant 2008 (Arch Neurol 65:963-967) found
// for highly educated patients, so a ceiling effect is likely. Low flag: MMSE ≤17 with
// CDR ≤0.5 sits in the CDR 2 band and below every K-MMSE of the GDS 3 (CDR 0.5) group in
// Choi 2002 (20–28); 17 leaves room for low education (Chua 2018 Int Psychogeriatr).
export const MMSE_HIGH = 27;
export const MMSE_LOW = 17;

function worstMemoryZ(input: HintInput): { label: string; z: number } | null {
  if (input.ceradSkipped) return null;
  const scored = memoryTests.flatMap(([key, label]) => {
    const z = input.z[key];
    return z === null || z === undefined ? [] : [{ label, z }];
  });
  return scored.length ? scored.reduce((a, b) => (b.z < a.z ? b : a)) : null;
}

export function gdsHints(input: HintInput): Hint[] {
  const hints: Hint[] = [];
  const { gds, global } = input;
  if (gds !== null && global !== null) {
    const [lo, hi] = gdsCdrRange[gds] ?? [0, 3];
    if (global < lo || global > hi) hints.push({ id: "gds-cdr", text: `GDS ${gds} · Global CDR ${global}: 두 평가가 어긋납니다. 국내 타당도 연구(최성혜 외 2002)에서 GDS ${gds} 단계의 CDR은 ${rangeText(gdsCdrRange[gds] ?? [0, 3])}이었습니다. 두 평가의 근거를 다시 맞춰 보세요.` });
  }
  if (gds !== null && gds >= 3 && informantLimited(input.history)) {
    hints.push({ id: "gds-informant", text: "보호자 정보가 없거나 신뢰도가 낮습니다. GDS 3단계 이상은 보호자 진술이 핵심 근거이니, 근거의 출처를 면담 소견에 남기세요." });
  }
  return hints;
}

function informantLimited(h: Record<string, string>): boolean {
  return h["inf-relation"] === "없음(본인만)" || h["inf-reliability"] === "낮음";
}

export function cdrHints(input: HintInput): Hint[] {
  const hints: Hint[] = [];
  const c = input.cdr;
  const scored = Object.values(c).some((v) => v !== null);
  if (!scored) return hints;

  if (input.fourAt === null) hints.push({ id: "cdr-4at", text: "4AT가 아직 시행되지 않았습니다. 섬망이 있으면 CDR이 실제보다 높게 평가되니 먼저 선별하세요." });

  const mem = worstMemoryZ(input);
  if (mem && c.memory === 0 && mem.z <= -1) {
    hints.push({ id: "cdr-mem-low-z", text: `CERAD ${mem.label}에서 기억 저하(z ${mem.z})가 있는데 CDR 기억이 0입니다. 보호자에게 일상의 기억 문제를 구체적인 예로 다시 확인하세요.` });
  }
  if (mem && c.memory !== null && c.memory >= 1 && mem.z > -1) {
    hints.push({ id: "cdr-mem-normal-z", text: `CDR 기억이 ${c.memory}인데 CERAD 기억 검사는 정상 범위입니다(최저 ${mem.label} z ${mem.z}). 보호자 진술의 구체적 사례와 검사 당시 상태를 확인하세요.` });
  }

  const othersHigh = (["orientation", "judgment", "community", "home", "care"] as const).filter((k) => (c[k] ?? 0) >= 1);
  if (c.memory === 0 && othersHigh.length) {
    hints.push({ id: "cdr-mem0-others", text: `기억이 0인데 ${othersHigh.map((k) => domainLabel[k]).join("·")} 점수가 1 이상입니다. 신체·우울 등 비인지적 원인인지, 기억이 비교적 보존되는 질환(전두측두엽 등)인지 확인하세요.` });
  }

  if (c.care !== null && c.care >= 2) {
    const preserved = (["community", "home"] as const).filter((k) => c[k] !== null && (c[k] as number) <= 0.5);
    if (preserved.length) hints.push({ id: "cdr-care-high", text: `위생·몸치장이 ${c.care}인데 ${preserved.map((k) => `${domainLabel[k]} ${c[k]}`).join(", ")}입니다. 개인 관리는 보통 도구적 기능보다 늦게 저하됩니다. 신체적 이유로 도움을 받는지 확인하세요.` });
  }

  if (input.kiadl !== null && c.community !== null && c.home !== null) {
    if (input.kiadl >= KIADL_CUTOFF && c.community === 0 && c.home === 0) {
      hints.push({ id: "cdr-kiadl-high", text: `K-IADL ${input.kiadl}: 도구적 일상생활 저하가 있는데 사회활동·집안생활이 모두 0입니다. 다시 확인하세요.` });
    } else if (input.kiadl < KIADL_CUTOFF && (c.community >= 1 || c.home >= 1)) {
      hints.push({ id: "cdr-kiadl-low", text: `K-IADL ${input.kiadl}: 정상 범위인데 사회활동·집안생활이 1 이상입니다. 두 평가의 근거를 맞춰 보세요.` });
    }
  }

  const g = input.global;
  if (input.mmse !== null && g !== null) {
    if (input.mmse >= MMSE_HIGH && g >= 1) hints.push({ id: "cdr-mmse-high", text: `MMSE ${input.mmse}점인데 Global CDR ${g}입니다. CDR 1에 흔히 대응하는 MMSE는 21–25점입니다(Perneczky 2006). 학력이 높으면 천장 효과가 있으니 CERAD 세부 검사와 기능 정보를 함께 보세요.` });
    if (input.mmse <= MMSE_LOW && g <= 0.5) hints.push({ id: "cdr-mmse-low", text: `MMSE ${input.mmse}점인데 Global CDR ${g}입니다. 이 점수는 보통 CDR 2 범위(11–20점)입니다(Perneczky 2006). 낮은 교육, 청력·시력 저하, 검사 협조도를 확인하세요.` });
  }

  if ((c.community !== null || c.home !== null) && informantLimited(input.history)) {
    hints.push({ id: "cdr-informant", text: "보호자 정보가 없거나 신뢰도가 낮습니다. 사회활동·집안생활 점수는 근거가 제한되니 관찰 기록에 정보 출처를 남기세요." });
  }

  if (input.depressionHigh) {
    hints.push({ id: "cdr-depression", text: "우울 점수가 높게 입력되어 있습니다. 기능 저하가 우울 때문인지 인지 저하 때문인지 구분해 기록하세요." });
  }
  return hints;
}
