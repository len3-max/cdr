// DSM-5-TR neurocognitive disorder (major / mild NCD): criteria A–D, severity and a suggested
// determination. Pure data and rules, no JSX, so node tests can import it.
// Criteria are paraphrased, not quoted. Everything here is a suggestion for the examiner to confirm.

export type NcdState = Record<string, string>;
export type Level = "major" | "mild" | "none";

// ---------- Criterion A: cognitive domains and the CERAD tests that inform them ----------
export const ncdDomains: { key: string; label: string; tests: { key: string; label: string }[] }[] = [
  { key: "memory", label: "학습·기억", tests: [
    { key: "ceradWordMemory", label: "단어목록 기억" }, { key: "ceradWordRecall", label: "단어목록 회상" },
    { key: "ceradWordRecognition", label: "단어목록 재인" }, { key: "ceradPraxisRecall", label: "구성회상" }] },
  { key: "language", label: "언어", tests: [
    { key: "ceradNaming", label: "보스턴 이름대기" }, { key: "ceradFluency", label: "언어유창성(동물)" }] },
  { key: "perceptual", label: "지각-운동", tests: [{ key: "ceradPraxis", label: "구성행동" }] },
  { key: "executive", label: "실행기능", tests: [
    { key: "ceradTrailB", label: "TMT-B" }, { key: "ceradStroopColor", label: "Stroop 색상" }, { key: "ceradSupermarket", label: "언어유창성(가게)" }] },
  { key: "attention", label: "복합주의", tests: [{ key: "ceradTrailA", label: "TMT-A" }, { key: "ceradStroopWord", label: "Stroop 단어" }] },
  { key: "social", label: "사회인지", tests: [] },
];

export const concernSources = [
  { id: "concern-self", label: "환자 본인" },
  { id: "concern-informant", label: "보호자·정보 제공자" },
  { id: "concern-clinician", label: "임상의" },
] as const;

/** z ≤ −2 → major level, −2 < z ≤ −1 → mild level, otherwise none. */
export const zLevel = (z: number): Level => (z <= -2 ? "major" : z <= -1 ? "mild" : "none");
export const levelLabel: Record<Level, string> = { major: "주요 수준", mild: "경도 수준", none: "저하 없음" };
const rank: Record<Level, number> = { none: 0, mild: 1, major: 2 };

export type NcdContext = {
  z: Record<string, number | null>; // CERAD z-scores by test key (null when not entered)
  ceradSkipped: boolean;
  kiadl: number | null;
  cdr: { community: number | null; home: number | null; care: number | null; global: number | null };
  barthel: number | null;
  fourAt: number | null;
  depressionHigh: boolean;
  ddxDepression: number; // depression features marked 있음 in 07
};

export type DomainResult = { key: string; label: string; auto: Level | null; level: Level | null; overridden: boolean; worst: { label: string; z: number } | null };

export function domainResults(s: NcdState, ctx: NcdContext): DomainResult[] {
  return ncdDomains.map((d) => {
    const scored = ctx.ceradSkipped ? [] : d.tests.flatMap((t) => (ctx.z[t.key] ?? null) === null ? [] : [{ label: t.label, z: ctx.z[t.key] as number }]);
    const worst = scored.length ? scored.reduce((a, b) => (b.z < a.z ? b : a)) : null;
    const auto = worst ? zLevel(worst.z) : null;
    const manual = s[`dom-${d.key}`] as Level | undefined;
    const overridden = manual === "major" || manual === "mild" || manual === "none";
    return { key: d.key, label: d.label, auto, level: overridden ? manual : auto, overridden, worst };
  });
}

export type Status = "met" | "unmet" | "unknown";
export type Criterion = { status: Status; text: string; level?: Level; warn?: string };

export function criterionA(s: NcdState, ctx: NcdContext): Criterion {
  const doms = domainResults(s, ctx);
  const concern = concernSources.filter((c) => s[c.id] === "1").map((c) => c.label);
  const rated = doms.filter((d) => d.level !== null);
  const impaired = doms.filter((d) => d.level === "major" || d.level === "mild");
  const level = impaired.reduce<Level>((top, d) => (rank[d.level as Level] > rank[top] ? (d.level as Level) : top), "none");
  const domText = impaired.map((d) => `${d.label}${d.worst && !d.overridden ? ` z ${d.worst.z.toFixed(1)}` : ""} ${levelLabel[d.level as Level]}`).join(", ");
  if (!rated.length) return { status: "unknown", text: "인지 영역 평가 필요 (CERAD z점수 입력 또는 영역별 직접 판정)" };
  if (!impaired.length) return { status: "unmet", text: "객관적 인지 저하 없음", level: "none" };
  if (!concern.length) return { status: "unknown", text: `${domText} · 인지 저하에 대한 우려(누가 걱정하는지) 확인 필요`, level };
  return { status: "met", text: `우려: ${concern.join("·")} · ${domText}`, level };
}

/** Suggestion for criterion B from K-IADL (≥0.43 commonly used cut-off) and CDR home/community. */
export function suggestB(ctx: NcdContext): { value: "interferes" | "independent" | null; reasons: string[] } {
  const reasons: string[] = [];
  let interferes = false; let any = false;
  if (ctx.kiadl !== null) { any = true; reasons.push(`K-IADL ${ctx.kiadl}`); if (ctx.kiadl >= 0.43) interferes = true; }
  for (const [key, label] of [["community", "사회활동"], ["home", "집안생활"]] as const) {
    const v = ctx.cdr[key];
    if (v !== null) { any = true; reasons.push(`CDR ${label} ${v}`); if (v >= 1) interferes = true; }
  }
  if (ctx.barthel !== null) reasons.push(`Barthel ${ctx.barthel}`);
  return { value: any ? (interferes ? "interferes" : "independent") : null, reasons };
}

export function criterionB(s: NcdState, ctx: NcdContext): Criterion & { value: string } {
  const sug = suggestB(ctx);
  const value = s["b"] || sug.value || "";
  const basis = sug.reasons.length ? ` (근거: ${sug.reasons.join(", ")})` : "";
  if (value === "interferes") return { status: "met", value, text: `일상생활 독립성 저해${basis}`, level: "major" };
  if (value === "independent") return { status: "met", value, text: `독립성 유지 · 더 많은 노력이나 보상전략이 필요할 수 있음${basis}`, level: "mild" };
  return { status: "unknown", value, text: "일상생활 독립성 판단 필요 (K-IADL 또는 CDR 사회활동·집안생활 입력)" };
}

export function criterionC(s: NcdState, ctx: NcdContext): Criterion {
  const warn = ctx.fourAt !== null && ctx.fourAt >= 4 ? `4AT ${ctx.fourAt}점: 섬망 가능성. 섬망이 해소된 뒤 다시 평가하세요.` : undefined;
  if (s["c"] === "1") return { status: "met", text: "섬망 상황에서만 나타나는 것이 아님", warn };
  if (s["c"] === "0") return { status: "unmet", text: "섬망 상황에서만 나타남", warn };
  return { status: "unknown", text: "섬망 배제 확인 필요", warn };
}

export function criterionD(s: NcdState, ctx: NcdContext): Criterion {
  const parts = [ctx.depressionHigh ? "우울척도 점수 높음" : "", ctx.ddxDepression ? `07 우울 감별 소견 ${ctx.ddxDepression}개` : ""].filter(Boolean);
  const warn = parts.length ? `${parts.join(", ")}: 우울장애 등으로 더 잘 설명되는지 확인하세요.` : undefined;
  if (s["d"] === "1") return { status: "met", text: "다른 정신질환으로 더 잘 설명되지 않음", warn };
  if (s["d"] === "0") return { status: "unmet", text: "다른 정신질환으로 더 잘 설명됨", warn };
  return { status: "unknown", text: "다른 정신질환(우울장애·조현병 등) 배제 확인 필요", warn };
}

export type Severity = "mild" | "moderate" | "severe";
export const severityOptions: { value: Severity; label: string; desc: string }[] = [
  { value: "mild", label: "경도", desc: "수단적 일상생활(IADL)에 어려움" },
  { value: "moderate", label: "중등도", desc: "기본 일상생활(ADL)에도 어려움" },
  { value: "severe", label: "고도", desc: "완전히 의존" },
];
/** Major NCD severity suggestion from Global CDR (≤1 경도, 2 중등도, 3 고도). */
export const suggestSeverity = (ctx: NcdContext): Severity | null =>
  ctx.cdr.global === null || ctx.cdr.global === 0 ? null : ctx.cdr.global <= 1 ? "mild" : ctx.cdr.global === 2 ? "moderate" : "severe";

export type Determination = { kind: "major" | "mild" | "unmet" | "conflict" | "incomplete"; label: string; detail?: string; severity: Severity | null };

export function ncdDetermination(s: NcdState, ctx: NcdContext): Determination {
  const a = criterionA(s, ctx), b = criterionB(s, ctx), c = criterionC(s, ctx), d = criterionD(s, ctx);
  const sev = (s["severity"] as Severity) || suggestSeverity(ctx);
  if (a.status === "unmet") return { kind: "unmet", label: "신경인지장애 기준 미충족", detail: "객관적 인지 저하 없음", severity: null };
  if (c.status === "unmet") return { kind: "unmet", label: "신경인지장애 기준 미충족", detail: "섬망으로 설명됨", severity: null };
  if (d.status === "unmet") return { kind: "unmet", label: "신경인지장애 기준 미충족", detail: "다른 정신질환으로 설명됨", severity: null };
  const missing = [a, b, c, d].map((x, i) => (x.status === "unknown" ? "ABCD"[i] : "")).filter(Boolean);
  if (missing.length) return { kind: "incomplete", label: "판정 전", detail: `기준 ${missing.join("·")} 확인 필요`, severity: null };
  if (b.value === "interferes" && a.level === "major") return { kind: "major", label: "주요 신경인지장애", severity: sev };
  if (b.value === "independent") return { kind: "mild", label: "경도 신경인지장애", detail: a.level === "major" ? "검사상 주요 수준 저하가 있으나 독립성이 유지됨" : undefined, severity: null };
  return { kind: "conflict", label: "임상 판단 필요", detail: "검사상 저하는 경도 수준이나 일상생활 독립성이 저해됨. 주요·경도 중 직접 판단하세요.", severity: sev };
}

export const ncdHasContent = (s: NcdState) => Object.values(s).some((v) => v && v.trim() !== "");

export function ncdResultSection(s: NcdState, ctx: NcdContext): [string, string[]] | null {
  if (!ncdHasContent(s)) return null;
  const det = ncdDetermination(s, ctx);
  const override = s["final"] === "major" ? "주요 신경인지장애" : s["final"] === "mild" ? "경도 신경인지장애" : s["final"] === "none" ? "신경인지장애 아님" : "";
  const finalKind = s["final"] === "major" ? "major" : s["final"] === "mild" ? "mild" : s["final"] ? "none" : det.kind;
  const sev = finalKind === "major" ? ((s["severity"] as Severity) || suggestSeverity(ctx)) : null;
  const sevLabel = sev ? `, ${severityOptions.find((o) => o.value === sev)?.label}` : "";
  const name = `${override || det.label}${sevLabel}`;
  const mark = (c: Criterion) => (c.status === "met" ? "충족" : c.status === "unmet" ? "미충족" : "미확인");
  const a = criterionA(s, ctx), b = criterionB(s, ctx), c = criterionC(s, ctx), d = criterionD(s, ctx);
  const lines = [
    `판정: ${name} (${s["confirmed"] === "1" ? "임상의 확정" : "자동 제안 · 확정 전"})`,
    override && override !== det.label ? `자동 판정: ${det.label}${det.detail ? ` (${det.detail})` : ""}` : det.detail && !override ? `비고: ${det.detail}` : "",
    `A. 인지 저하 [${mark(a)}]: ${a.text}`,
    `B. 일상생활 [${mark(b)}]: ${b.text}`,
    `C. 섬망 배제 [${mark(c)}]`,
    `D. 다른 정신질환 배제 [${mark(d)}]`,
    s["notes"]?.trim() ? `진단 소견: ${s["notes"].trim()}` : "",
  ].filter(Boolean);
  return ["[진단 · DSM-5-TR 신경인지장애]", lines];
}
