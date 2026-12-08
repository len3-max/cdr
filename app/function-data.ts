// Function, behaviour and course: Barthel Index, NPI-Q domains, FAST, caregiver burden (ZBI score entry)
// and comparison with a previous assessment. Pure data and rules, no JSX.
// Item wording is paraphrased; the copyrighted NPI-Q and ZBI questionnaires themselves are not reproduced.
import type { DdxState, Flag, Option } from "./differential-scoring";

export type FunctionState = Record<string, string>;

// ---------- Barthel Index (0–100) ----------
export const barthelItems: { id: string; label: string; options: Option[] }[] = [
  { id: "bi-feeding", label: "식사", options: [{ value: "0", label: "전적 도움 (0)" }, { value: "5", label: "일부 도움 (5)" }, { value: "10", label: "독립 (10)" }] },
  { id: "bi-bathing", label: "목욕", options: [{ value: "0", label: "도움 필요 (0)" }, { value: "5", label: "독립 (5)" }] },
  { id: "bi-grooming", label: "개인위생 (세수·양치·면도·머리)", options: [{ value: "0", label: "도움 필요 (0)" }, { value: "5", label: "독립 (5)" }] },
  { id: "bi-dressing", label: "옷 입기", options: [{ value: "0", label: "전적 도움 (0)" }, { value: "5", label: "절반 정도 스스로 (5)" }, { value: "10", label: "독립 (10)" }] },
  { id: "bi-bowels", label: "대변 조절", options: [{ value: "0", label: "실금 (0)" }, { value: "5", label: "가끔 실수 (5)" }, { value: "10", label: "조절 가능 (10)" }] },
  { id: "bi-bladder", label: "소변 조절", options: [{ value: "0", label: "실금·도뇨관 (0)" }, { value: "5", label: "가끔 실수 (5)" }, { value: "10", label: "조절 가능 (10)" }] },
  { id: "bi-toilet", label: "화장실 사용", options: [{ value: "0", label: "전적 도움 (0)" }, { value: "5", label: "일부 도움 (5)" }, { value: "10", label: "독립 (10)" }] },
  { id: "bi-transfer", label: "의자↔침대 이동", options: [{ value: "0", label: "불가 (0)" }, { value: "5", label: "많은 도움 (5)" }, { value: "10", label: "약간 도움 (10)" }, { value: "15", label: "독립 (15)" }] },
  { id: "bi-mobility", label: "평지 보행", options: [{ value: "0", label: "불가 (0)" }, { value: "5", label: "휠체어 독립 (5)" }, { value: "10", label: "1명 도움으로 보행 (10)" }, { value: "15", label: "독립 (15)" }] },
  { id: "bi-stairs", label: "계단 오르내리기", options: [{ value: "0", label: "불가 (0)" }, { value: "5", label: "도움 필요 (5)" }, { value: "10", label: "독립 (10)" }] },
];

export function barthelScore(s: FunctionState): { score: number; complete: boolean } | null {
  const answered = barthelItems.filter((i) => s[i.id]);
  if (!answered.length) return null;
  return { score: answered.reduce((sum, i) => sum + Number(s[i.id]), 0), complete: answered.length === barthelItems.length };
}
export function barthelLevel(score: number): string {
  if (score === 100) return "독립";
  if (score >= 91) return "경도 의존";
  if (score >= 61) return "중등도 의존";
  if (score >= 21) return "중증 의존";
  return "완전 의존";
}

// ---------- NPI-Q domains ----------
export const npiDomains: { id: string; label: string; hint: string }[] = [
  { id: "npi-delusion", label: "망상", hint: "사실이 아닌 것을 믿음 (도둑맞았다, 배우자가 외도한다 등)" },
  { id: "npi-hallucination", label: "환각", hint: "실제로 없는 것을 보거나 들음" },
  { id: "npi-agitation", label: "초조·공격성", hint: "도움을 거부하고 다루기 어려움, 고함·폭력" },
  { id: "npi-depression", label: "우울·불쾌감", hint: "슬퍼 보이거나 울고, 우울하다고 말함" },
  { id: "npi-anxiety", label: "불안", hint: "보호자와 떨어지면 불안해함, 긴장·안절부절" },
  { id: "npi-elation", label: "들뜬 기분", hint: "이유 없이 지나치게 기분이 좋음" },
  { id: "npi-apathy", label: "무감동", hint: "주변 일과 활동에 관심이 없어짐" },
  { id: "npi-disinhibition", label: "탈억제", hint: "충동적, 낯선 사람에게 부적절한 말·행동" },
  { id: "npi-irritability", label: "과민·불안정", hint: "쉽게 짜증 내고 기분 변화가 심함" },
  { id: "npi-motor", label: "이상 운동행동", hint: "목적 없이 서성임, 서랍 뒤지기 등 반복 행동" },
  { id: "npi-night", label: "수면·야간 행동", hint: "밤에 깨서 돌아다님, 낮밤이 바뀜" },
  { id: "npi-appetite", label: "식욕·식습관 변화", hint: "체중 변화, 식성 변화, 단 음식 선호" },
];
export const npiSeverity: Option[] = [{ value: "0", label: "없음" }, { value: "1", label: "경도" }, { value: "2", label: "중등도" }, { value: "3", label: "고도" }];
export const npiDistress: Option[] = [
  { value: "", label: "보호자 고통 —" }, { value: "0", label: "0 없음" }, { value: "1", label: "1 최소" }, { value: "2", label: "2 경도" },
  { value: "3", label: "3 중등도" }, { value: "4", label: "4 심함" }, { value: "5", label: "5 극심" },
];
export function npiTotals(s: FunctionState) {
  const present = npiDomains.filter((d) => Number(s[d.id] ?? 0) > 0);
  const answered = npiDomains.filter((d) => s[d.id] !== undefined && s[d.id] !== "").length;
  return {
    answered,
    present: present.map((d) => d.label),
    severity: present.reduce((sum, d) => sum + Number(s[d.id]), 0),
    distress: present.reduce((sum, d) => sum + Number(s[`${d.id}-d`] || 0), 0),
  };
}

// ---------- FAST ----------
export const fastStages: { value: string; label: string; desc: string }[] = [
  { value: "1", label: "1", desc: "주관적·객관적 기능 저하 없음" },
  { value: "2", label: "2", desc: "물건 둔 곳을 잊는 등 주관적 기능 저하만 호소" },
  { value: "3", label: "3", desc: "직장 등 요구가 높은 상황에서 기능 저하를 주변이 알아차림" },
  { value: "4", label: "4", desc: "식사 준비·장보기·재정 관리 등 복잡한 일상 과제가 어려움" },
  { value: "5", label: "5", desc: "날씨·상황에 맞는 옷 고르기에 도움이 필요" },
  { value: "6a", label: "6a", desc: "옷 입기에 도움이 필요" },
  { value: "6b", label: "6b", desc: "목욕에 도움이 필요 (물 온도 조절 등)" },
  { value: "6c", label: "6c", desc: "화장실 사용에 도움이 필요 (물 내리기·뒤처리)" },
  { value: "6d", label: "6d", desc: "요실금" },
  { value: "6e", label: "6e", desc: "변실금" },
  { value: "7a", label: "7a", desc: "하루에 쓰는 말이 몇 단어(약 6개 이하)로 줄어듦" },
  { value: "7b", label: "7b", desc: "알아들을 수 있는 말이 한 단어 정도" },
  { value: "7c", label: "7c", desc: "혼자 걷지 못함" },
  { value: "7d", label: "7d", desc: "도움 없이 앉아 있지 못함" },
  { value: "7e", label: "7e", desc: "웃지 못함" },
  { value: "7f", label: "7f", desc: "고개를 가누지 못함" },
];
export const fastMajor = (value: string) => (value ? Number(value[0]) : null);

// ---------- Caregiver burden ----------
export const zbiVersions: { value: string; label: string; max: number }[] = [
  { value: "ZBI-22", label: "ZBI 22문항", max: 88 },
  { value: "ZBI-12", label: "ZBI 12문항", max: 48 },
  { value: "ZBI-4", label: "ZBI 4문항 (선별)", max: 16 },
];
export function zbiInterpretation(version: string, score: number): string | null {
  if (version === "ZBI-22") return score <= 20 ? "부담 거의 없음" : score <= 40 ? "경도–중등도 부담" : score <= 60 ? "중등도–고도 부담" : "고도 부담";
  if (version === "ZBI-12") return score >= 17 ? "높은 부담 (참고 cut-off ≥17)" : "참고 cut-off 미만";
  if (version === "ZBI-4") return score >= 8 ? "높은 부담 의심 (참고 cut-off ≥8)" : "참고 cut-off 미만";
  return null;
}
export function zbiValue(s: FunctionState): { version: string; score: number; max: number; invalid: boolean } | null {
  const version = zbiVersions.find((v) => v.value === s["zbi-version"]);
  const text = s["zbi-score"]?.trim();
  if (!version || !text) return null;
  const score = Number(text);
  return { version: version.value, score, max: version.max, invalid: !(Number.isInteger(score) && score >= 0 && score <= version.max) };
}

// ---------- Previous assessment ----------
export type CurrentScores = { date: string; mmse: number | null; cdrSb: number | null; globalCdr: number | null; gds: number | null };
const num = (v: string | undefined) => (v !== undefined && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

export function compareWithPrevious(s: FunctionState, now: CurrentScores) {
  const years = s["prev-date"] && now.date ? (Date.parse(now.date) - Date.parse(s["prev-date"])) / (365.25 * 864e5) : null;
  const validYears = years !== null && Number.isFinite(years) && years > 0 ? years : null;
  const row = (label: string, prev: number | null, current: number | null, worseIsHigher: boolean) => {
    if (prev === null || current === null) return null;
    const change = Math.round((current - prev) * 10) / 10;
    const perYear = validYears && validYears >= 0.25 ? Math.round((change / validYears) * 10) / 10 : null;
    return { label, prev, current, change, perYear, worse: worseIsHigher ? change > 0 : change < 0 };
  };
  return {
    years: validYears,
    rows: [
      row("MMSE", num(s["prev-mmse"]), now.mmse, false),
      row("CDR-SB", num(s["prev-cdrsb"]), now.cdrSb, true),
      row("Global CDR", num(s["prev-cdr"]), now.globalCdr, true),
      row("GDS", num(s["prev-gds"]), now.gds, true),
    ].filter((r): r is NonNullable<typeof r> => r !== null),
  };
}

// ---------- Rules ----------
export type FunctionContext = { now: CurrentScores; ddx: DdxState; antipsychotic: boolean };

export function functionFlags(s: FunctionState, ctx: FunctionContext): Flag[] {
  const flags: Flag[] = [];
  const bi = barthelScore(s);
  if (bi?.complete && bi.score <= 60) flags.push({ level: "info", text: `Barthel ${bi.score}점 (${barthelLevel(bi.score)}): 신체 질환·운동장애로 인한 의존은 CDR 점수 근거에서 구분하세요.` });

  const npi = npiTotals(s);
  if (npi.present.includes("환각") || npi.present.includes("망상")) {
    const dlbHint = ctx.ddx["dlb-vh"] !== "1" && npi.present.includes("환각") ? " 감별진단의 DLB 환시 항목도 확인하세요." : "";
    flags.push({ level: "flag", text: `정신병적 증상 (${npi.present.filter((p) => p === "환각" || p === "망상").join("·")}): 섬망·약물 원인을 확인하세요.${dlbHint}${ctx.antipsychotic ? " 항정신병약 복용 중." : ""}` });
  }
  if (npi.present.includes("탈억제") && npi.present.includes("무감동")) flags.push({ level: "info", text: "탈억제와 무감동이 함께 있음: 감별진단의 bvFTD 항목을 확인하세요." });
  const highDistress = npiDomains.filter((d) => Number(s[`${d.id}-d`] || 0) >= 4 && Number(s[d.id] ?? 0) > 0).map((d) => d.label);
  if (highDistress.length) flags.push({ level: "flag", text: `보호자 고통이 심한 증상: ${highDistress.join(", ")}. 비약물적 중재와 치료 계획을 우선 검토하세요.` });

  const fast = fastMajor(s.fast ?? "");
  if (fast !== null && ctx.now.gds !== null && Math.abs(fast - ctx.now.gds) >= 2) {
    flags.push({ level: "flag", text: `FAST ${s.fast}와 GDS ${ctx.now.gds}의 차이가 큼: 알츠하이머병의 전형적 경과와 다를 수 있습니다. 신체 질환, 운동장애, 다른 원인을 확인하세요.` });
  }

  const zbi = zbiValue(s);
  if (zbi && !zbi.invalid) {
    const high = (zbi.version === "ZBI-22" && zbi.score > 40) || (zbi.version === "ZBI-12" && zbi.score >= 17) || (zbi.version === "ZBI-4" && zbi.score >= 8);
    if (high) flags.push({ level: "flag", text: `${zbi.version} ${zbi.score}점 (${zbiInterpretation(zbi.version, zbi.score)}): 돌봄 지원 서비스와 휴식 지원을 안내하세요.` });
  }

  const cmp = compareWithPrevious(s, ctx.now);
  const mmse = cmp.rows.find((r) => r.label === "MMSE");
  if (mmse?.perYear !== null && mmse?.perYear !== undefined && mmse.perYear <= -3) {
    flags.push({ level: "flag", text: `MMSE 연간 ${mmse.perYear}점 변화: 빠른 진행 (≥3점/년). 동반 질환, 약물, 섬망, 급속진행성 치매 가능성을 확인하세요.` });
  }
  const sb = cmp.rows.find((r) => r.label === "CDR-SB");
  if (sb && sb.change > 0) flags.push({ level: "info", text: `CDR-SB ${sb.prev} → ${sb.current} (${sb.change > 0 ? "+" : ""}${sb.change}${sb.perYear !== null ? `, 연간 ${sb.perYear}` : ""}).` });
  return flags;
}

const opt = (options: Option[], v: string) => options.find((o) => o.value === v)?.label ?? v;

export function functionResultSections(s: FunctionState, ctx: FunctionContext): [string, string[]][] {
  const sections: [string, string[]][] = [];
  const bi = barthelScore(s);
  if (bi) sections.push(["[기본 일상생활능력 · Barthel]", [
    `총점: ${bi.score} / 100${bi.complete ? ` (${barthelLevel(bi.score)})` : " (일부 문항 미평가)"}`,
    ...barthelItems.filter((i) => s[i.id] && s[i.id] !== i.options[i.options.length - 1].value).map((i) => `- ${i.label}: ${opt(i.options, s[i.id])}`),
  ]]);

  const npi = npiTotals(s);
  const npiLines = npi.answered ? [
    ...npiDomains.filter((d) => Number(s[d.id] ?? 0) > 0).map((d) => `- ${d.label}: ${opt(npiSeverity, s[d.id])}${s[`${d.id}-d`] ? `, 보호자 고통 ${s[`${d.id}-d`]}` : ""}`),
    `중증도 합계: ${npi.severity} / 36 · 보호자 고통 합계: ${npi.distress} / 60 (${npi.answered}/12 영역 평가)`,
  ] : [];
  if (s["npi-notes"]?.trim()) npiLines.push(`비고: ${s["npi-notes"].trim()}`);
  if (npiLines.length) sections.push(["[신경정신증상 · NPI-Q]", npiLines]);

  if (s.fast) {
    const stage = fastStages.find((f) => f.value === s.fast);
    sections.push(["[FAST]", [`FAST ${s.fast}: ${stage?.desc ?? ""}`]]);
  }
  const zbi = zbiValue(s);
  if (zbi) sections.push(["[보호자 부담]", [`${zbi.version}: ${zbi.score} / ${zbi.max}${zbi.invalid ? " (입력값 확인 필요)" : zbiInterpretation(zbi.version, zbi.score) ? ` (${zbiInterpretation(zbi.version, zbi.score)})` : ""}`]]);

  const cmp = compareWithPrevious(s, ctx.now);
  if (cmp.rows.length) sections.push(["[이전 평가와 비교]", [
    `이전 평가일: ${s["prev-date"] || "미입력"}${cmp.years ? ` (${cmp.years.toFixed(1)}년 전)` : ""}`,
    ...cmp.rows.map((r) => `- ${r.label}: ${r.prev} → ${r.current} (${r.change > 0 ? "+" : ""}${r.change}${r.perYear !== null ? `, 연간 ${r.perYear > 0 ? "+" : ""}${r.perYear}` : ""})`),
  ]]);

  const flags = functionFlags(s, ctx).map((f) => `- ${f.level === "alert" ? "[주의] " : ""}${f.text}`);
  if (flags.length) sections.push(["[기능·행동 확인 사항]", flags]);
  return sections;
}

export const functionHasContent = (s: FunctionState) => Object.values(s).some((v) => v && v.trim() !== "");
