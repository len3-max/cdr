// Treatment and care plan (phase 1): goals & follow-up, medication check, BPSD plan, care/safety links,
// advance care planning. Pure data and rules, no JSX, so node tests can import it.
// It turns findings already entered elsewhere into a to-do list with a status. It never recommends a
// drug or a dose; thresholds below are reminders to be confirmed against the institution's own standards.
import { dlbBiomarkerCount, dlbCore, fourAtScore, type CheckItem, type DdxState, type Flag, type Option } from "./differential-scoring.ts";
import { barthelScore, fastMajor, npiDomains, zbiValue, type FunctionState } from "./function-data.ts";
import type { HistoryState } from "./history-data.ts";

export type TreatmentState = Record<string, string>;
export type TreatmentContext = {
  globalCdr: number | null;
  history: HistoryState;
  fn: FunctionState;
  ddx: DdxState;
  depressionHigh: boolean;
};

const on = (s: Record<string, string>, id: string) => s[id] === "1";
const text = (s: Record<string, string>, id: string) => s[id]?.trim() ?? "";
const num = (s: Record<string, string>, id: string) => {
  const t = text(s, id);
  return t !== "" && Number.isFinite(Number(t)) ? Number(t) : null;
};

// ---------- T1. Goals and follow-up ----------
export const goalItems: CheckItem[] = [
  { id: "tx-goal-cognition", label: "인지 증상 유지·진행 지연" },
  { id: "tx-goal-bpsd", label: "행동·심리증상 조절" },
  { id: "tx-goal-safety", label: "안전 확보" },
  { id: "tx-goal-caregiver", label: "보호자 지원" },
  { id: "tx-goal-function", label: "일상생활 기능 유지" },
  { id: "tx-goal-comfort", label: "편안함 중심 돌봄" },
];
export const reassessItems: CheckItem[] = [
  { id: "tx-re-mmse", label: "MMSE" },
  { id: "tx-re-cdr", label: "CDR" },
  { id: "tx-re-npi", label: "NPI-Q" },
  { id: "tx-re-adl", label: "일상생활능력 (Barthel·K-IADL)" },
  { id: "tx-re-lab", label: "혈액검사" },
  { id: "tx-re-mri", label: "뇌 MRI" },
  { id: "tx-re-zbi", label: "보호자 부담" },
];

// ---------- T2. Medication check ----------
export const weightOptions: Option[] = [{ value: "", label: "미입력" }, { value: "loss", label: "감소 (5% 이상)" }, { value: "stable", label: "큰 변화 없음" }, { value: "gain", label: "증가" }];
export const giOptions: Option[] = [{ value: "", label: "미입력" }, { value: "none", label: "없음" }, { value: "mild", label: "경도 (견딜 만함)" }, { value: "severe", label: "심함 (지속 어려움)" }];
export const yesNo: Option[] = [{ value: "1", label: "있음" }, { value: "0", label: "없음" }];

// Medications from the history panel that usually call for a keep / reduce / stop decision.
export const deprescribeTargets: { id: string; label: string; hint: string }[] = [
  { id: "med-anticholinergic", label: "항콜린 작용 약물", hint: "인지 저하·섬망에 기여할 수 있음" },
  { id: "med-benzo", label: "벤조디아제핀·Z-drug", hint: "인지 저하·낙상 위험" },
  { id: "med-opioid", label: "오피오이드 진통제", hint: "진정·섬망·낙상 위험" },
  { id: "med-antipsychotic", label: "항정신병약", hint: "치매 환자 사망·뇌졸중 위험 증가 경고" },
];
export const deprescribeOptions: Option[] = [
  { value: "keep", label: "유지" }, { value: "reduce", label: "감량" }, { value: "stop", label: "중단" },
  { value: "switch", label: "대체" }, { value: "later", label: "다음에 검토" },
];
export const activeDeprescribeTargets = (h: HistoryState) => deprescribeTargets.filter((t) => on(h, t.id));

export function hrInvalid(s: TreatmentState) {
  const hr = num(s, "tx-hr");
  return text(s, "tx-hr") !== "" && !(hr !== null && Number.isInteger(hr) && hr >= 20 && hr <= 220);
}
export function egfrInvalid(s: TreatmentState) {
  const e = num(s, "tx-egfr");
  return text(s, "tx-egfr") !== "" && !(e !== null && e >= 0 && e <= 200);
}

// ---------- T3. BPSD plan (one card per NPI-Q domain that is present) ----------
export const bpsdCauses: { key: string; label: string }[] = [
  { key: "pain", label: "통증" }, { key: "bowel", label: "변비·요정체" }, { key: "infection", label: "감염" },
  { key: "delirium", label: "섬망" }, { key: "drug", label: "약물" }, { key: "sleep", label: "수면 문제" },
  { key: "sensory", label: "시력·청력 저하" }, { key: "environment", label: "환경·일과 변화" }, { key: "unmet", label: "배고픔·배설 등 욕구" },
];
export const bpsdNonpharm: { key: string; label: string }[] = [
  { key: "routine", label: "일과 구조화" }, { key: "education", label: "보호자 대응 교육" }, { key: "activity", label: "의미 있는 활동 제공" },
  { key: "environment", label: "환경 조정 (소음·조명·안전)" }, { key: "sleep", label: "수면 위생·낮 활동" }, { key: "music", label: "음악·운동·산책" },
  { key: "communication", label: "의사소통 방식 조정" },
];
export const bpsdDrugOptions: Option[] = [
  { value: "none", label: "약물 없음" }, { value: "start", label: "시작" }, { value: "keep", label: "유지" }, { value: "taper", label: "감량 중" }, { value: "stop", label: "중단" },
];
const short = (domainId: string) => domainId.replace(/^npi-/, "");
export const bpsdKey = (domainId: string, part: string) => `tx-bpsd-${short(domainId)}-${part}`;
export const bpsdCauseItems = (domainId: string): CheckItem[] => bpsdCauses.map((c) => ({ id: bpsdKey(domainId, `cause-${c.key}`), label: c.label }));
export const bpsdNonpharmItems = (domainId: string): CheckItem[] => bpsdNonpharm.map((c) => ({ id: bpsdKey(domainId, `np-${c.key}`), label: c.label }));

export function bpsdDomains(fn: FunctionState) {
  return npiDomains
    .filter((d) => Number(fn[d.id] ?? 0) > 0)
    .map((d) => ({ ...d, severity: Number(fn[d.id]), distress: fn[`${d.id}-d`] ? Number(fn[`${d.id}-d`]) : null }))
    .sort((a, b) => (b.distress ?? -1) - (a.distress ?? -1) || b.severity - a.severity);
}
const bpsdCausesChecked = (s: TreatmentState, domainId: string) => bpsdCauseItems(domainId).filter((i) => on(s, i.id));
const bpsdNonpharmChecked = (s: TreatmentState, domainId: string) => bpsdNonpharmItems(domainId).filter((i) => on(s, i.id));

// ---------- T6. Care, safety and services: generated to-do items ----------
export type CareAction = { id: string; text: string; reason: string; urgent?: boolean };
export const actionStatusOptions: Option[] = [
  { value: "plan", label: "계획" }, { value: "done", label: "시행" }, { value: "na", label: "해당 없음" }, { value: "declined", label: "거절·보류" },
];
export const actionKey = (id: string) => `tx-act-${id}`;

export function careActions(ctx: TreatmentContext): CareAction[] {
  const h = ctx.history;
  const cdr = ctx.globalCdr;
  const actions: CareAction[] = [];
  const zbi = zbiValue(ctx.fn);
  const zbiHigh = !!zbi && !zbi.invalid && ((zbi.version === "ZBI-22" && zbi.score > 40) || (zbi.version === "ZBI-12" && zbi.score >= 17) || (zbi.version === "ZBI-4" && zbi.score >= 8));
  const bi = barthelScore(ctx.fn);

  if (cdr !== null && cdr >= 0.5) actions.push({ id: "center", text: "치매안심센터 등록·연계", reason: `Global CDR ${cdr}` });
  if (on(h, "med-cholinesterase")) actions.push({ id: "cost", text: "치매치료관리비 지원 안내 (월 3만원 한도, 소득 기준 확인)", reason: "치매 약물 복용 중" });
  if ((cdr !== null && cdr >= 1) || (bi?.complete && bi.score < 100)) actions.push({ id: "ltc", text: "노인장기요양보험 등급 신청 안내 (인지지원등급 포함)", reason: [cdr !== null && cdr >= 1 && `Global CDR ${cdr}`, bi?.complete && bi.score < 100 && `Barthel ${bi.score}`].filter(Boolean).join(", ") });
  if (cdr !== null && cdr >= 1) actions.push({ id: "copay", text: "중증치매 산정특례 해당 여부 확인 (공단 기준 확인)", reason: `Global CDR ${cdr}` });
  if (on(h, "safe-wandering")) actions.push({ id: "wander", text: "배회가능 어르신 인식표 · 경찰 지문 등 사전등록 · 위치 확인 기기 안내", reason: "배회·실종 경험", urgent: true });
  if (on(h, "safe-driving")) actions.push(cdr !== null && cdr >= 1
    ? { id: "drive", text: "운전 중단 상담 또는 운전 능력 평가 (수시적성검사 안내)", reason: `Global CDR ${cdr}에서 운전 중`, urgent: true }
    : { id: "drive", text: "운전 안전 재확인 시점 정하기", reason: "현재 운전 중" });
  if (on(h, "safe-finance")) actions.push({ id: "finance", text: "재산 관리 지원 · 공공후견·성년후견 안내", reason: "금전 피해·의심 거래", urgent: true });
  if (on(h, "safe-abuse")) actions.push({ id: "abuse", text: "노인보호전문기관 신고·연계 (노인학대 신고 1577-1389)", reason: "학대·방임 의심", urgent: true });
  if (on(h, "safe-fire") || (on(h, "safe-alone") && cdr !== null && cdr >= 1)) actions.push({ id: "home", text: "가스 자동차단기·화재 감지기 설치, 돌봄 공백 대책", reason: [on(h, "safe-fire") && "화재·가스 위험", on(h, "safe-alone") && cdr !== null && cdr >= 1 && "혼자 거주"].filter(Boolean).join(", "), urgent: on(h, "safe-fire") });
  if (on(h, "safe-falls")) actions.push({ id: "falls", text: "낙상 위험 평가 (기립성 저혈압, 진정 작용 약물, 시력·보행)", reason: "최근 1년 낙상" });
  if (on(h, "safe-meds")) actions.push({ id: "meds", text: "복약 달력 · 1회분 포장 · 보호자 복약 확인", reason: "복약 관리 문제" });
  if (on(h, "safe-caregiver") || zbiHigh) actions.push({ id: "caregiver", text: "가족 교육 · 치매안심센터 쉼터 · 주야간보호·단기보호 · 보호자 상담 안내", reason: [on(h, "safe-caregiver") && "보호자 소진", zbiHigh && zbi && `${zbi.version} ${zbi.score}점`].filter(Boolean).join(", ") });
  return actions;
}

// ---------- T6b. Advance care planning ----------
export const acpSelects: { id: string; label: string; options: Option[] }[] = [
  { id: "acp-capacity", label: "의사결정능력", options: [{ value: "", label: "평가 안 함" }, { value: "있음", label: "있음" }, { value: "일부", label: "일부" }, { value: "없음", label: "없음" }] },
  { id: "acp-proxy", label: "대리 의사결정자", options: [{ value: "", label: "미논의" }, { value: "지정함", label: "지정함" }, { value: "논의 중", label: "논의 중" }, { value: "없음", label: "없음" }] },
  { id: "acp-advance", label: "사전연명의료의향서", options: [{ value: "", label: "미논의" }, { value: "작성함", label: "작성함" }, { value: "안내함", label: "안내함" }, { value: "원하지 않음", label: "원하지 않음" }] },
  { id: "acp-place", label: "선호하는 돌봄 장소", options: [{ value: "", label: "미논의" }, { value: "자택", label: "자택" }, { value: "요양시설", label: "요양시설" }, { value: "요양병원", label: "요양병원" }, { value: "미정", label: "미정" }] },
];

// ---------- Derived context helpers ----------
export function dlbConcern(ddx: DdxState) {
  const core = dlbCore.filter((i) => on(ddx, i.id)).length;
  return core >= 1 || dlbBiomarkerCount(ddx) >= 1 || on(ddx, "dlb-neuroleptic");
}
function antipsychoticInUse(s: TreatmentState, ctx: TreatmentContext) {
  const listed = on(ctx.history, "med-antipsychotic") && s["tx-dp-med-antipsychotic"] !== "stop";
  const bpsdDrug = bpsdDomains(ctx.fn).some((d) => ["start", "keep", "taper"].includes(s[bpsdKey(d.id, "drug")] ?? ""));
  return { listed, bpsdDrug };
}

// ---------- Pending to-do count (menu badge) ----------
export function treatmentPending(s: TreatmentState, ctx: TreatmentContext) {
  const actions = careActions(ctx).filter((a) => !s[actionKey(a.id)]).length;
  const deprescribe = activeDeprescribeTargets(ctx.history).filter((t) => !s[`tx-dp-${t.id}`]).length;
  return actions + deprescribe;
}

// ---------- Flags ----------
export function treatmentFlags(s: TreatmentState, ctx: TreatmentContext): Flag[] {
  const flags: Flag[] = [];
  const h = ctx.history;
  const cdr = ctx.globalCdr;
  const onCholinesterase = on(h, "med-cholinesterase");

  // Medication monitoring
  const hr = hrInvalid(s) ? null : num(s, "tx-hr");
  const slow = hr !== null && hr < 50;
  if (slow || s["tx-syncope"] === "1") {
    flags.push({ level: onCholinesterase ? "alert" : "flag", text: `${[slow && `맥박 ${hr}회/분`, s["tx-syncope"] === "1" && "실신·어지럼"].filter(Boolean).join(", ")}: ${onCholinesterase ? "콜린에스테라제 억제제 관련 서맥·실신 가능성이 있습니다. 심전도를 확인하고 지속 여부와 용량을 검토하세요." : "원인을 확인하세요 (심전도, 기립성 저혈압, 약물)."}` });
  }
  if (s["tx-weight"] === "loss") flags.push({ level: "flag", text: `체중 5% 이상 감소: ${onCholinesterase ? "치매 약물의 식욕 저하 부작용과 " : ""}영양 상태, 삼킴 문제, 동반 질환을 확인하세요.` });
  if (s["tx-gi"] === "severe") flags.push({ level: "flag", text: "위장관 부작용이 심함: 용량·제형 조정 여부를 검토하세요." });
  const egfr = egfrInvalid(s) ? null : num(s, "tx-egfr");
  if (egfr !== null && egfr < 30) flags.push({ level: "flag", text: `eGFR ${egfr}: 메만틴을 사용하면 신장 기능에 따른 용량 조절 허가사항을 확인하세요.` });
  if (on(h, "med-anticholinergic") && onCholinesterase) flags.push({ level: "flag", text: "항콜린 작용 약물과 콜린에스테라제 억제제를 함께 복용 중: 작용이 서로 상충합니다. 항콜린 약물의 필요성과 대체를 검토하세요." });

  // Antipsychotics and BPSD
  const ap = antipsychoticInUse(s, ctx);
  const domains = bpsdDomains(ctx.fn);
  if ((ap.listed || ap.bpsdDrug) && dlbConcern(ctx.ddx)) {
    flags.push({ level: "alert", text: "루이체 치매(DLB) 소견이 있는 환자에서 항정신병약 사용·검토 중: 심한 과민반응 위험에 주의하세요." });
  }
  if (ap.listed || ap.bpsdDrug) {
    const reviewSet = domains.some((d) => text(s, bpsdKey(d.id, "review")));
    if (!reviewSet) flags.push({ level: "flag", text: "항정신병약 복용 중: 치매 환자에서 사망·뇌졸중 위험 증가 경고가 있습니다. 목표 증상과 재평가·감량 시점을 정하세요 (행동·심리증상 카드의 재평가일)." });
  }
  const at = fourAtScore(ctx.ddx);
  if (domains.length && at && at.score >= 4) flags.push({ level: "alert", text: `4AT ${at.score}점: 행동 증상 약물을 판단하기 전에 섬망 원인부터 확인하세요.` });
  domains.forEach((d) => {
    const drug = s[bpsdKey(d.id, "drug")];
    if ((drug === "start" || drug === "keep") && !bpsdCausesChecked(s, d.id).length && !bpsdNonpharmChecked(s, d.id).length) {
      flags.push({ level: "info", text: `${d.label}: 약물 ${drug === "start" ? "시작" : "유지"}로 표시됨. 유발 요인 확인과 비약물 중재 기록이 없습니다.` });
    }
  });
  if (domains.some((d) => d.id === "npi-depression") && ctx.depressionHigh) flags.push({ level: "info", text: "우울 증상과 노인우울척도 고점수: 우울 치료 여부를 검토하세요." });

  // Advance care planning
  const fast = fastMajor(ctx.fn.fast ?? "");
  const acpDiscussed = !!s["acp-advance"] || !!s["acp-proxy"];
  if (((cdr !== null && cdr >= 2) || (fast !== null && fast >= 6)) && !acpDiscussed) {
    flags.push({ level: "flag", text: `${cdr !== null && cdr >= 2 ? `Global CDR ${cdr}` : `FAST ${ctx.fn.fast}`}: 사전돌봄계획(대리 의사결정자, 연명의료 의향)을 논의하세요.` });
  } else if (cdr !== null && cdr >= 0.5 && cdr <= 1 && !acpDiscussed) {
    flags.push({ level: "info", text: "의사결정능력이 유지될 때 사전돌봄계획을 미리 논의하는 것이 권장됩니다." });
  }
  if (fast === 7) flags.push({ level: "info", text: "FAST 7: 편안함 중심 돌봄과 경관영양 등 침습적 처치에 대한 가족 논의를 확인하세요." });

  // Follow-up
  if (cdr !== null && !text(s, "tx-next-date")) flags.push({ level: "info", text: "다음 방문 예정일이 정해지지 않았습니다." });
  return flags;
}

// ---------- Result text ----------
const labelOf = (options: Option[], v: string) => options.find((o) => o.value === v)?.label ?? v;
const checkedLabels = (s: TreatmentState, items: readonly CheckItem[]) => items.filter((i) => on(s, i.id)).map((i) => i.label);

export function treatmentResultSections(s: TreatmentState, ctx: TreatmentContext): [string, string[]][] {
  const sections: [string, string[]][] = [];

  const goals = checkedLabels(s, goalItems);
  const reassess = checkedLabels(s, reassessItems);
  const plan = [
    goals.length ? `목표: ${goals.join(", ")}` : "",
    text(s, "tx-next-date") ? `다음 방문: ${text(s, "tx-next-date")}${reassess.length ? ` (${reassess.join(", ")})` : ""}` : reassess.length ? `다음 방문 시 재평가: ${reassess.join(", ")}` : "",
    text(s, "tx-notes") ? `메모: ${text(s, "tx-notes")}` : "",
  ].filter(Boolean);
  if (plan.length) sections.push(["[치료 목표·추적]", plan]);

  const monitoring = [
    text(s, "tx-hr") ? `맥박 ${text(s, "tx-hr")}${hrInvalid(s) ? " (입력값 확인 필요)" : ""}` : "",
    s["tx-syncope"] ? `실신·어지럼 ${labelOf(yesNo, s["tx-syncope"])}` : "",
    s["tx-weight"] ? `체중 ${labelOf(weightOptions, s["tx-weight"])}` : "",
    s["tx-gi"] ? `위장관 부작용 ${labelOf(giOptions, s["tx-gi"])}` : "",
    text(s, "tx-egfr") ? `eGFR ${text(s, "tx-egfr")}${egfrInvalid(s) ? " (입력값 확인 필요)" : ""}` : "",
  ].filter(Boolean);
  const meds = [
    monitoring.length ? `- ${monitoring.join(", ")}` : "",
    ...activeDeprescribeTargets(ctx.history).map((t) => {
      const d = s[`tx-dp-${t.id}`];
      const note = text(s, `tx-dp-${t.id}-note`);
      return `- ${t.label}: ${d ? labelOf(deprescribeOptions, d) : "결정 안 함"}${note ? ` (${note})` : ""}`;
    }),
  ].filter(Boolean);
  if (meds.length) sections.push(["[약물 점검]", meds]);

  const bpsd = bpsdDomains(ctx.fn).map((d) => {
    const causes = bpsdCausesChecked(s, d.id).map((i) => i.label);
    const np = bpsdNonpharmChecked(s, d.id).map((i) => i.label);
    const drug = s[bpsdKey(d.id, "drug")];
    const review = text(s, bpsdKey(d.id, "review"));
    const parts = [
      causes.length ? `유발 요인(${causes.join(", ")})` : "",
      np.length ? `비약물(${np.join(", ")})` : "",
      drug ? labelOf(bpsdDrugOptions, drug) : "",
      review ? `재평가 ${review}` : "",
    ].filter(Boolean);
    return parts.length ? `- ${d.label}: ${parts.join(" · ")}` : "";
  }).filter(Boolean);
  if (bpsd.length) sections.push(["[행동·심리증상 계획]", bpsd]);

  const actions = careActions(ctx).map((a) => `- ${a.text} (${s[actionKey(a.id)] ? labelOf(actionStatusOptions, s[actionKey(a.id)]) : "미정"})`);
  if (text(s, "tx-care-notes")) actions.push(`비고: ${text(s, "tx-care-notes")}`);
  if (actions.length) sections.push(["[돌봄·안전 연계]", actions]);

  const acp = [
    acpSelects.filter((f) => s[f.id]).map((f) => `${f.label} ${s[f.id]}`).join(" · "),
    text(s, "acp-notes") ? `논의 내용: ${text(s, "acp-notes")}` : "",
  ].filter(Boolean);
  if (acp.length) sections.push(["[사전돌봄계획]", acp]);

  const flags = treatmentFlags(s, ctx).map((f) => `- ${f.level === "alert" ? "[주의] " : ""}${f.text}`);
  if (flags.length && sections.length) sections.push(["[치료 계획 확인 사항]", flags]);
  return sections;
}

export const treatmentHasContent = (s: TreatmentState) => Object.values(s).some((v) => v && v.trim() !== "");
