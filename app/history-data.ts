// History, risk factors, medications and safety: data and pure rules (no JSX, so node tests can import it).
// Flags are reminders for the examiner, not recommendations or diagnoses.
import type { CheckItem, DdxState, Flag, Option } from "./differential-scoring";

export type HistoryState = Record<string, string>;
const on = (s: Record<string, string>, id: string) => s[id] === "1";

export type SelectField = { id: string; label: string; options: Option[]; hint?: string };
const opts = (...labels: [string, string][]): Option[] => [{ value: "", label: "미입력" }, ...labels.map(([value, label]) => ({ value, label }))];

// ---------- Informant ----------
export const informantSelects: SelectField[] = [
  { id: "inf-relation", label: "정보 제공자", options: opts(["배우자", "배우자"], ["자녀", "자녀"], ["며느리·사위", "며느리·사위"], ["형제자매", "형제자매"], ["간병인·시설", "간병인·시설"], ["기타", "기타"], ["없음(본인만)", "없음(본인만)"]) },
  { id: "inf-living", label: "동거 여부", options: opts(["동거", "동거"], ["비동거", "비동거"]) },
  { id: "inf-frequency", label: "관찰 빈도", options: opts(["매일", "매일"], ["주 1–3회", "주 1–3회"], ["월 1–3회", "월 1–3회"], ["드묾", "드묾"]) },
  { id: "inf-reliability", label: "정보 신뢰도", options: opts(["높음", "높음"], ["중간", "중간"], ["낮음", "낮음"]) },
];

// ---------- Free-text history (interview narrative) ----------
export const narrativeFields = [
  { id: "nar-cc", label: "주호소", placeholder: "환자·보호자가 표현한 그대로 기록하세요. 예: \"같은 말을 자꾸 물어봐요\" (딸)", rows: 2 },
  { id: "nar-hpi", label: "현병력", placeholder: "언제·어떤 증상으로 시작했는지, 경과(서서히·계단식·변동), 최근 악화 계기, 일상생활에서 달라진 점, 이전 진료·검사 경위", rows: 6, wide: true },
  { id: "nar-past", label: "과거력", placeholder: "신경·정신과 질환, 뇌졸중·두부외상, 내과 질환, 수술·입원력", rows: 3 },
  { id: "nar-social", label: "사회력", placeholder: "학력, 직업, 결혼·동거인, 주 돌봄자, 생활환경, 운전·경제 활동, 음주·흡연", rows: 3 },
  { id: "nar-family", label: "가족력", placeholder: "치매·파킨슨병·정신질환 등. 관계, 진단, 발병 나이", rows: 2 },
] as const;


// ---------- Onset & course ----------
export const onsetSelects: SelectField[] = [
  { id: "onset-mode", label: "시작 양상", options: opts(["서서히", "서서히"], ["갑자기", "갑자기"], ["모름", "모름"]) },
  { id: "onset-course", label: "경과", options: opts(["점진적 진행", "점진적 진행"], ["계단식 악화", "계단식 악화"], ["변동", "변동"], ["정체", "정체"], ["호전", "호전"]) },
];
export const firstSymptoms: CheckItem[] = [
  { id: "first-memory", label: "기억" },
  { id: "first-language", label: "언어 (말하기·이해)" },
  { id: "first-behavior", label: "행동·성격 변화" },
  { id: "first-visuospatial", label: "시공간·길찾기" },
  { id: "first-executive", label: "실행기능·판단" },
  { id: "first-psychosis", label: "환시·망상 등 정신증상" },
  { id: "first-motor", label: "운동·보행" },
  { id: "first-mood", label: "우울·불안" },
];

// ---------- Family history ----------
export const familyItems: CheckItem[] = [
  { id: "fh-dementia", label: "치매 가족력" },
  { id: "fh-early", label: "1차 친족 중 65세 미만 발병" },
  { id: "fh-parkinson", label: "파킨슨병·운동질환 가족력" },
  { id: "fh-psych", label: "정신질환 가족력 (조현병·양극성장애·자살 등)" },
];

// ---------- Vascular risk ----------
export const vascularItems: CheckItem[] = [
  { id: "vr-htn", label: "고혈압" },
  { id: "vr-dm", label: "당뇨" },
  { id: "vr-lipid", label: "이상지질혈증" },
  { id: "vr-af", label: "심방세동" },
  { id: "vr-stroke", label: "뇌졸중·일과성 허혈발작" },
  { id: "vr-cad", label: "관상동맥질환·심부전" },
  { id: "vr-obesity", label: "비만 (BMI ≥25)" },
];
export const smokingSelect: SelectField = { id: "vr-smoking", label: "흡연", options: opts(["비흡연", "비흡연"], ["과거 흡연", "과거 흡연"], ["현재 흡연", "현재 흡연"]) };

// ---------- Other history ----------
export const alcoholSelect: SelectField = { id: "hx-alcohol", label: "음주", hint: "과음: 남성 주 14잔, 여성 주 7잔 초과",
  options: opts(["안 함", "안 함"], ["적정", "적정"], ["과음", "과음"], ["알코올 사용장애", "알코올 사용장애"]) };
export const hearingSelect: SelectField = { id: "hx-hearing", label: "청력", options: opts(["정상", "정상"], ["저하 · 보청기 사용", "저하 · 보청기 사용"], ["저하 · 보청기 미사용", "저하 · 보청기 미사용"]) };
export const visionSelect: SelectField = { id: "hx-vision", label: "시력", options: opts(["정상", "정상"], ["저하 · 교정됨", "저하 · 교정됨"], ["저하 · 교정 안 됨", "저하 · 교정 안 됨"]) };
export const otherHistory: CheckItem[] = [
  { id: "hx-tbi", label: "두부외상 (의식 소실 동반)" },
  { id: "hx-osa", label: "수면무호흡 (진단 또는 의심)", hint: "심한 코골이, 수면 중 무호흡 목격, 낮 졸림" },
  { id: "hx-depression", label: "우울증·정신과 치료 병력" },
  { id: "hx-thyroid", label: "갑상선질환" },
  { id: "hx-epilepsy", label: "뇌전증" },
  { id: "hx-parkinson", label: "파킨슨병 진단" },
  { id: "hx-organ", label: "만성 신장·간 질환" },
  { id: "hx-cancer", label: "암·항암치료 병력" },
  { id: "hx-delirium", label: "과거 섬망 (수술·입원 중)" },
];

// ---------- Medications ----------
export const medicationItems: CheckItem[] = [
  { id: "med-anticholinergic", label: "항콜린 작용 약물", hint: "과민성방광약(옥시부티닌·톨테로딘), 1세대 항히스타민제, 삼환계 항우울제, 일부 진경제" },
  { id: "med-benzo", label: "벤조디아제핀·Z-drug (졸피뎀 등)" },
  { id: "med-antipsychotic", label: "항정신병약" },
  { id: "med-opioid", label: "오피오이드 진통제" },
  { id: "med-antiepileptic", label: "항경련제" },
  { id: "med-anticoagulant", label: "항응고제 (와파린, DOAC)" },
  { id: "med-antiplatelet", label: "항혈소판제 (아스피린, 클로피도그렐)" },
  { id: "med-cholinesterase", label: "현재 치매 약물 복용 중", hint: "도네페질·리바스티그민·갈란타민·메만틴" },
];

// ---------- Anti-amyloid related ----------
export const apoeSelect: SelectField = { id: "apoe", label: "APOE 유전형", options: opts(["none", "ε4 비보유"], ["hetero", "ε4 이형접합 (1개)"], ["homo", "ε4 동형접합 (2개)"]) };
const apoeText: Record<string, string> = { none: "ε4 비보유", hetero: "ε4 이형접합", homo: "ε4 동형접합" };

// ---------- Safety ----------
export const safetyItems: CheckItem[] = [
  { id: "safe-alone", label: "혼자 거주" },
  { id: "safe-driving", label: "현재 운전 중" },
  { id: "safe-wandering", label: "배회·실종 경험" },
  { id: "safe-fire", label: "화재·가스 사고 또는 위험" },
  { id: "safe-finance", label: "금전 피해·사기 또는 의심스러운 거래" },
  { id: "safe-falls", label: "최근 1년 낙상" },
  { id: "safe-meds", label: "복약 관리 문제 (중복·누락)" },
  { id: "safe-abuse", label: "학대·방임 의심" },
  { id: "safe-caregiver", label: "보호자 소진·돌봄 부담 심함" },
];

// ---------- Rules ----------
export type HistoryContext = { age: number | null; globalCdr: number | null; ddx: DdxState };

export function historyFlags(h: HistoryState, ctx: HistoryContext): Flag[] {
  const flags: Flag[] = [];
  const onsetAge = h["onset-age"]?.trim() ? Number(h["onset-age"]) : null;
  if (onsetAge !== null && Number.isFinite(onsetAge) && onsetAge < 65) {
    flags.push({ level: "flag", text: `조기 발병 (${onsetAge}세): 비전형 치매(FTD, 비전형 AD)와 유전성 원인을 고려하세요.${on(h, "fh-early") ? " 1차 친족 조기 발병 가족력이 있어 유전 상담을 고려하세요." : ""}` });
  } else if (on(h, "fh-early")) {
    flags.push({ level: "info", text: "1차 친족 중 65세 미만 발병 가족력: 유전성 원인 가능성을 확인하세요." });
  }
  if (h["onset-mode"] === "갑자기" || h["onset-course"] === "계단식 악화") flags.push({ level: "flag", text: `갑작스러운 시작 또는 계단식 악화: 혈관성 원인·섬망·기타 급성 원인을 확인하세요.` });
  if (on(h, "first-behavior") || on(h, "first-language")) flags.push({ level: "info", text: `첫 증상이 ${[on(h, "first-behavior") && "행동·성격", on(h, "first-language") && "언어"].filter(Boolean).join("·")}: 감별진단의 bvFTD·PPA 항목을 확인하세요.` });
  if (on(h, "first-psychosis") || on(h, "first-motor")) flags.push({ level: "info", text: "첫 증상이 정신증상 또는 운동·보행: 감별진단의 DLB·NPH 항목을 확인하세요." });

  const vascular = vascularItems.filter((i) => on(h, i.id)).length + (h["vr-smoking"] === "현재 흡연" ? 1 : 0);
  if (vascular >= 3) flags.push({ level: "info", text: `혈관 위험인자 ${vascular}개: 혈관성·혼합형 치매 가능성과 위험인자 조절을 확인하세요.` });

  const cognitiveMeds = [on(h, "med-anticholinergic") && "항콜린 작용 약물", on(h, "med-benzo") && "벤조디아제핀·Z-drug", on(h, "med-opioid") && "오피오이드"].filter(Boolean);
  if (cognitiveMeds.length) flags.push({ level: "flag", text: `${cognitiveMeds.join(", ")}: 인지 저하에 기여할 수 있습니다. 필요성과 감량·대체를 검토하세요.` });
  if (h["hx-alcohol"] === "과음" || h["hx-alcohol"] === "알코올 사용장애") flags.push({ level: "flag", text: `음주(${h["hx-alcohol"]}): 알코올 관련 인지장애와 티아민 결핍을 고려하세요.` });
  if (on(h, "hx-osa")) flags.push({ level: "info", text: "수면무호흡 (진단 또는 의심): 수면다원검사와 치료가 인지에 영향을 줄 수 있습니다." });
  const sensory = [h["hx-hearing"] === "저하 · 보청기 미사용" && "청력", h["hx-vision"] === "저하 · 교정 안 됨" && "시력"].filter(Boolean);
  if (sensory.length) flags.push({ level: "info", text: `교정되지 않은 ${sensory.join("·")} 저하: 검사 수행과 일상기능 평가에 영향을 줄 수 있습니다.` });

  // Anti-amyloid therapy considerations (ARIA risk factors).
  const aria: string[] = [];
  if (h.apoe === "homo") aria.push("APOE ε4 동형접합");
  if (on(h, "med-anticoagulant")) aria.push("항응고제 복용");
  if (ctx.ddx["img-cmb"] === "5+") aria.push("미세출혈 5개 이상");
  if (ctx.ddx["img-siderosis"] === "1") aria.push("피질 표면 철침착");
  if (aria.length) flags.push({ level: "flag", text: `항아밀로이드 치료 고려 시 ARIA 위험 요인: ${aria.join(", ")}.` });

  const cdr = ctx.globalCdr;
  if (on(h, "safe-driving")) flags.push({ level: cdr !== null && cdr >= 1 ? "alert" : "info", text: cdr !== null && cdr >= 1 ? `Global CDR ${cdr}에서 운전 중: 운전 중단 또는 운전 능력 평가를 상담하세요.` : "현재 운전 중: 경과에 따라 운전 안전을 재확인하세요." });
  if (on(h, "safe-alone") && cdr !== null && cdr >= 1) flags.push({ level: "flag", text: `Global CDR ${cdr}에서 혼자 거주: 돌봄 공백과 안전 대책을 확인하세요.` });
  const urgent = [on(h, "safe-abuse") && "학대·방임 의심", on(h, "safe-finance") && "금전 피해", on(h, "safe-wandering") && "배회·실종", on(h, "safe-fire") && "화재·가스 위험"].filter(Boolean);
  if (urgent.length) flags.push({ level: "alert", text: `안전 문제: ${urgent.join(", ")}. 보호자 교육과 지역 자원(치매안심센터 등) 연계를 확인하세요.` });
  if (on(h, "safe-caregiver")) flags.push({ level: "info", text: "보호자 돌봄 부담이 큼: 지원 서비스와 휴식 지원을 안내하세요." });

  return flags;
}

export function mtaAbnormal(age: number | null, mtaMax: number | null): boolean | null {
  if (age === null || mtaMax === null) return null;
  return mtaMax >= (age < 75 ? 2 : 3);
}

const checked = (h: HistoryState, items: readonly CheckItem[]) => items.filter((i) => on(h, i.id)).map((i) => i.label);
const selectText = (h: HistoryState, f: SelectField) => (h[f.id] ? `${f.label}: ${f.id === "apoe" ? apoeText[h[f.id]] : h[f.id]}` : "");

export function historyResultSections(h: HistoryState, ctx: HistoryContext): [string, string[]][] {
  const sections: [string, string[]][] = [];
  const line = (label: string, values: string[]) => (values.length ? `${label}: ${values.join(", ")}` : "");

  const narrative = narrativeFields
    .filter((f) => h[f.id]?.trim())
    .map((f) => `${f.label}: ${h[f.id].trim()}`);
  if (narrative.length) sections.push(["[병력 서술]", narrative]);

  const info = informantSelects.map((f) => selectText(h, f)).filter(Boolean).join(" · ");
  const history = [
    info ? `정보 제공: ${info}` : "",
    h["onset-time"]?.trim() || h["onset-age"]?.trim() ? `증상 시작: ${[h["onset-time"]?.trim(), h["onset-age"]?.trim() && `${h["onset-age"].trim()}세`].filter(Boolean).join(" / ")}` : "",
    [selectText(h, onsetSelects[0]), selectText(h, onsetSelects[1])].filter(Boolean).join(" · "),
    line("첫 증상", checked(h, firstSymptoms)),
    line("가족력", checked(h, familyItems)) + (h["fh-detail"]?.trim() ? ` (${h["fh-detail"].trim()})` : ""),
    line("혈관 위험인자", [...checked(h, vascularItems), ...(h["vr-smoking"] ? [h["vr-smoking"]] : [])]),
    [selectText(h, alcoholSelect), selectText(h, hearingSelect), selectText(h, visionSelect)].filter(Boolean).join(" · "),
    line("기타 병력", checked(h, otherHistory)),
  ].filter(Boolean);
  if (history.length) sections.push(["[병력·위험인자]", history]);

  const meds = [
    line("주의 약물", checked(h, medicationItems)),
    h["med-list"]?.trim() ? `복용약 목록: ${h["med-list"].trim()}` : "",
    selectText(h, apoeSelect),
  ].filter(Boolean);
  if (meds.length) sections.push(["[복용약·APOE]", meds]);

  const safety = checked(h, safetyItems);
  if (safety.length || h["safe-notes"]?.trim()) sections.push(["[안전]", [...safety.map((s) => `- ${s}`), ...(h["safe-notes"]?.trim() ? [`비고: ${h["safe-notes"].trim()}`] : [])]]);

  const flags = historyFlags(h, ctx).map((f) => `- ${f.level === "alert" ? "[주의] " : ""}${f.text}`);
  if (flags.length) sections.push(["[병력·안전 확인 사항]", flags]);
  return sections;
}

export const historyHasContent = (h: HistoryState) => Object.values(h).some((v) => v && v.trim() !== "");
