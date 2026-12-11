// Differential-diagnosis checklist: data and pure scoring rules (no JSX, so node tests can import it).
// Every result is a "consider / check further" hint for the examiner, never a diagnosis.
// Sources: 4AT (Bellelli 2014), McKeith 2017 DLB criteria, Rascovsky 2011 bvFTD criteria,
// Gorno-Tempini 2011 PPA classification, Hachinski 1975 ischemic score, Relkin 2005 iNPH guideline,
// Scheltens MTA / Fazekas / Pasquier GCA / Koedam visual rating scales.

export type DdxState = Record<string, string>;
export type Option = { value: string; label: string };
export type CheckItem = { id: string; label: string; hint?: string; points?: number };
export type Flag = { level: "alert" | "flag" | "info"; text: string };

const on = (s: DdxState, id: string) => s[id] === "1";
const count = (s: DdxState, items: readonly CheckItem[]) => items.filter((i) => on(s, i.id)).length;

// ---------- Red flags (atypical course: rule out medical / rapidly progressive causes first) ----------
export const redFlagItems: (CheckItem & { action: string })[] = [
  { id: "rf-rapid", label: "빠른 진행", hint: "수 주~1–2년 안에 기능이 급격히 나빠짐",
    action: "MRI(DWI 포함)·EEG·뇌척수액(RT-QuIC, 14-3-3)·자가면역 뇌염 항체로 CJD·자가면역 뇌염 등 빠른진행성 치매를 감별하세요." },
  { id: "rf-early", label: "65세 이전 발병", hint: "첫 증상이 65세 이전",
    action: "비전형 알츠하이머병, 전두측두엽치매, 유전성 원인을 고려하고 가족력을 확인하세요." },
  { id: "rf-acute", label: "급성·아급성 발병 또는 뚜렷한 변동", hint: "수 일~수 주 사이에 시작, 하루 중 의식·주의력 변동",
    action: "섬망(4AT), 루이체 치매, 뇌혈관질환, 비경련성 뇌전증지속상태를 감별하세요." },
  { id: "rf-focal", label: "국소 신경징후 · 경련", hint: "편마비, 갑작스런 실어증, 시야장애, 경련, 근간대경련",
    action: "뇌 MRI로 뇌졸중·종양을 확인하고, 경련·근간대경련이 있으면 EEG를 시행하세요." },
  { id: "rf-gait", label: "초기부터 보행장애 · 잦은 낙상", hint: "인지저하와 비슷한 시기이거나 먼저 시작",
    action: "정상압수두증, 혈관성 치매, 루이체 치매·파킨슨증을 감별하세요 (아래 NPH·DLB 항목)." },
  { id: "rf-trauma", label: "최근 두부외상·낙상 또는 항응고제 복용", hint: "경미한 외상도 포함",
    action: "뇌 CT/MRI로 만성 경막하혈종을 배제하세요." },
  { id: "rf-headache", label: "새로운 두통 또는 두통 양상 변화",
    action: "경막하혈종, 뇌종양, 뇌압 상승을 영상으로 확인하세요." },
  { id: "rf-meds", label: "최근 약물 변화", hint: "항콜린제, 벤조디아제핀·진정제, 오피오이드, 스테로이드 시작·증량",
    action: "항콜린 부담과 진정제를 검토하고, 가능하면 중단·감량 후 인지 기능을 재평가하세요." },
  { id: "rf-alcohol", label: "과음 · 영양결핍", hint: "알코올 사용장애, 체중감소, 위절제술 병력",
    action: "티아민을 보충하고 베르니케-코르사코프 증후군과 비타민 B12 결핍을 확인하세요." },
  { id: "rf-systemic", label: "발열 · 전신질환 악화", hint: "감염, 저산소증, 신부전·간부전, 암, 면역억제",
    action: "감염·대사 이상에 의한 섬망이나 인지저하를 먼저 교정한 뒤 재평가하세요." },
];

export function redFlagStatus(s: DdxState) {
  const present = redFlagItems.filter((i) => s[i.id] === "1");
  const absent = redFlagItems.filter((i) => s[i.id] === "0");
  return { present, absent, unchecked: redFlagItems.length - present.length - absent.length };
}

// ---------- 4AT ----------
export const fourAtItems: { id: string; label: string; hint: string; options: Option[] }[] = [
  { id: "at4-alert", label: "1. 각성 수준", hint: "면담 중 뚜렷한 졸림(깨우기 어려움) 또는 과다각성·초조가 있는지 관찰합니다.",
    options: [{ value: "0", label: "정상 (0)" }, { value: "4", label: "명백한 이상 (4)" }] },
  { id: "at4-amt", label: "2. AMT4", hint: "나이, 생년월일, 현재 장소(병원 이름), 올해 연도를 묻습니다.",
    options: [{ value: "0", label: "모두 정답 (0)" }, { value: "1", label: "1개 오답 (1)" }, { value: "2", label: "2개 이상 오답·검사 불가 (2)" }] },
  { id: "at4-attention", label: "3. 주의력 (12월부터 거꾸로 월 말하기)", hint: "\"12월부터 1월까지 거꾸로 말씀해 주세요.\" 한 번 도와줄 수 있습니다.",
    options: [{ value: "0", label: "7개월 이상 정확 (0)" }, { value: "1", label: "시작하나 7개월 미만·거부 (1)" }, { value: "2", label: "검사 불가 (2)" }] },
  { id: "at4-acute", label: "4. 급성 변화 또는 변동", hint: "최근 2주 이내 각성·인지·정신기능의 급격한 변화나 하루 중 변동이 있고 아직 지속되는지 보호자에게 확인합니다.",
    options: [{ value: "0", label: "없음 (0)" }, { value: "4", label: "있음 (4)" }] },
];

export function fourAtScore(s: DdxState): { score: number; complete: boolean } | null {
  const answered = fourAtItems.filter((i) => s[i.id] !== undefined && s[i.id] !== "");
  if (!answered.length) return null;
  return { score: answered.reduce((sum, i) => sum + Number(s[i.id]), 0), complete: answered.length === fourAtItems.length };
}

// ---------- Clinical feature groups ----------
export const dlbCore: CheckItem[] = [
  { id: "dlb-fluct", label: "인지 기능·주의력·각성의 뚜렷한 변동", hint: "좋은 날과 나쁜 날의 차이가 크고, 멍하게 있는 시간이 있음" },
  { id: "dlb-vh", label: "반복적이고 구체적인 환시", hint: "사람·동물이 생생하게 보임" },
  { id: "dlb-rbd", label: "렘수면행동장애 (꿈 내용대로 행동)", hint: "자면서 소리치거나 주먹질·발길질, 인지저하보다 먼저 시작되기도 함" },
  { id: "dlb-park", label: "파킨슨증", hint: "서동, 안정 시 떨림, 경직 중 1개 이상" },
];
export const dlbSupportive: CheckItem[] = [
  { id: "dlb-neuroleptic", label: "항정신병약에 대한 심한 과민반응" },
  { id: "dlb-autonomic", label: "자율신경 이상 (기립성 저혈압, 변비, 요실금)" },
  { id: "dlb-falls", label: "반복 낙상·실신·일시적 의식 소실" },
  { id: "dlb-hypersomnia", label: "과다수면 또는 후각저하" },
  { id: "dlb-other-psych", label: "다른 양상의 환각, 체계화된 망상, 무감동·불안·우울" },
];

export const ftdItems: CheckItem[] = [
  { id: "ftd-disinhibition", label: "초기 탈억제", hint: "사회적으로 부적절한 행동, 예절 상실, 충동적 행동" },
  { id: "ftd-apathy", label: "초기 무감동·무기력" },
  { id: "ftd-empathy", label: "초기 공감·동정심 상실", hint: "다른 사람의 감정·필요에 무관심" },
  { id: "ftd-compulsive", label: "초기 반복·상동·강박 행동", hint: "단순 반복 동작, 의례적 행동, 같은 말 반복" },
  { id: "ftd-oral", label: "과식·식습관 변화", hint: "단 음식 선호, 폭식, 음주·흡연 증가, 먹을 수 없는 것을 입에 넣음" },
  { id: "ftd-neuropsych", label: "신경심리: 실행기능 저하, 기억·시공간 기능은 상대적으로 보존" },
];

export const ppaRoot: CheckItem = { id: "ppa-root", label: "언어장애가 가장 두드러진 초기 증상이며 일상생활 장애의 주원인" };
export const ppaVariants: { key: string; title: string; rule: string; required: number; items: CheckItem[] }[] = [
  { key: "nfv", title: "비유창형 (nfvPPA)", rule: "2개 중 1개 이상", required: 1, items: [
    { id: "ppa-nfv-agram", label: "실문법증 (조사·어미 생략, 짧고 단순한 문장)" },
    { id: "ppa-nfv-aos", label: "말실행증 (노력성·더듬는 말, 일관되지 않은 발음 오류)" },
  ] },
  { key: "sv", title: "의미형 (svPPA)", rule: "2개 모두", required: 2, items: [
    { id: "ppa-sv-naming", label: "대면 이름대기 장애" },
    { id: "ppa-sv-comp", label: "단어 뜻 이해 장애 (\"○○가 뭐예요?\")" },
  ] },
  { key: "lv", title: "로고페닉형 (lvPPA)", rule: "2개 모두", required: 2, items: [
    { id: "ppa-lv-retrieval", label: "자발 대화·이름대기에서 단어 찾기 곤란" },
    { id: "ppa-lv-repeat", label: "문장·구 따라 말하기 장애" },
  ] },
];

// Hachinski Ischemic Score (point weights per item).
export const hachinskiItems: CheckItem[] = [
  { id: "vas-abrupt", label: "갑작스러운 발병", points: 2 },
  { id: "vas-stepwise", label: "계단식 악화", points: 1 },
  { id: "vas-fluct", label: "변동하는 경과", points: 2 },
  { id: "vas-nocturnal", label: "야간 혼동", points: 1 },
  { id: "vas-personality", label: "인격의 상대적 보존", points: 1 },
  { id: "vas-depression", label: "우울", points: 1 },
  { id: "vas-somatic", label: "신체 증상 호소", points: 1 },
  { id: "vas-emotional", label: "감정 실금 (병적 웃음·울음)", points: 1 },
  { id: "vas-htn", label: "고혈압 병력", points: 1 },
  { id: "vas-stroke", label: "뇌졸중 병력", points: 2 },
  { id: "vas-athero", label: "동반된 죽상경화 증거", points: 1 },
  { id: "vas-focal-sx", label: "국소 신경학적 증상", points: 2 },
  { id: "vas-focal-sign", label: "국소 신경학적 징후", points: 2 },
];
export const hachinskiScore = (s: DdxState) =>
  hachinskiItems.reduce((sum, i) => sum + (on(s, i.id) ? i.points ?? 0 : 0), 0);
export const hachinskiAnswered = (s: DdxState) => hachinskiItems.some((i) => s[i.id] === "1" || s[i.id] === "0");

export const nphItems: CheckItem[] = [
  { id: "nph-gait", label: "보행장애", hint: "보폭이 짧고 발을 끌며 넓게 벌려 걸음, 돌아서기 어려움" },
  { id: "nph-urinary", label: "요절박·요실금" },
  { id: "nph-cog", label: "정신운동 지연·실행기능 저하 위주의 인지저하" },
];

export const depressionItems: CheckItem[] = [
  { id: "dep-preceded", label: "우울 증상이 인지 저하보다 먼저 시작" },
  { id: "dep-history", label: "과거 우울증 병력" },
  { id: "dep-complain", label: "인지 저하를 자세히·과장되게 호소" },
  { id: "dep-dontknow", label: "검사 중 \"모르겠다\" 반응이 많고 노력이 부족" },
  { id: "dep-clear-onset", label: "증상 시작 시점이 비교적 분명하고 진행이 빠름" },
  { id: "dep-antidep", label: "항우울제 복용 중" },
];

// ---------- Reversible causes ----------
export const labItems: { id: string; label: string }[] = [
  { id: "lab-cbc", label: "CBC" },
  { id: "lab-electrolyte", label: "전해질 (Na, Ca)" },
  { id: "lab-liver", label: "간기능" },
  { id: "lab-renal", label: "신장기능" },
  { id: "lab-glucose", label: "혈당 / HbA1c" },
  { id: "lab-thyroid", label: "갑상선기능 (TSH, fT4)" },
  { id: "lab-b12", label: "비타민 B12" },
  { id: "lab-folate", label: "엽산" },
  { id: "lab-syphilis", label: "매독 (VDRL/RPR)" },
];
export const labOptions: Option[] = [
  { value: "", label: "미입력" },
  { value: "normal", label: "정상" },
  { value: "abnormal", label: "이상" },
  { value: "not-done", label: "미시행" },
];
const labText: Record<string, string> = { normal: "정상", abnormal: "이상", "not-done": "미시행" };

// ---------- Imaging & biomarkers ----------
const range = (max: number): Option[] => [{ value: "", label: "—" }, ...Array.from({ length: max + 1 }, (_, i) => ({ value: String(i), label: String(i) }))];
export const imagingSelects: { id: string; label: string; hint: string; options: Option[] }[] = [
  { id: "img-mta-l", label: "MTA 좌", hint: "Scheltens 0–4", options: range(4) },
  { id: "img-mta-r", label: "MTA 우", hint: "Scheltens 0–4", options: range(4) },
  { id: "img-fazekas", label: "Fazekas", hint: "백질 고신호 0–3", options: range(3) },
  { id: "img-gca", label: "GCA", hint: "전반적 피질 위축 0–3", options: range(3) },
  { id: "img-koedam", label: "Koedam", hint: "두정엽 위축 0–3", options: range(3) },
  { id: "img-cmb", label: "미세출혈", hint: "SWI/GRE 개수", options: [
    { value: "", label: "—" }, { value: "0", label: "없음" }, { value: "1-4", label: "1–4개" }, { value: "5+", label: "5개 이상" }, { value: "unknown", label: "확인 불가" },
  ] },
];
export const imagingChecks: CheckItem[] = [
  { id: "img-lacune", label: "열공 경색 (다발성)" },
  { id: "img-territorial", label: "영역 경색 / 전략적 부위 경색" },
  { id: "img-ventricle", label: "불균형적 뇌실 확장 (Evans index >0.3, DESH)" },
  { id: "img-frontotemporal", label: "전두엽·측두엽 국소 위축" },
  { id: "img-siderosis", label: "피질 표면 철침착 (superficial siderosis)" },
];
export const biomarkerSelects: { id: string; label: string; options: Option[] }[] = [
  { id: "bio-amyloid", label: "아밀로이드 PET", options: [{ value: "", label: "미시행" }, { value: "pos", label: "양성" }, { value: "neg", label: "음성" }] },
  { id: "bio-ptau", label: "혈장 pTau217", options: [{ value: "", label: "미시행" }, { value: "pos", label: "양성" }, { value: "mid", label: "중간" }, { value: "neg", label: "음성" }] },
  { id: "bio-dat", label: "DAT 스캔 (기저핵 섭취)", options: [{ value: "", label: "미시행" }, { value: "low", label: "감소" }, { value: "normal", label: "정상" }] },
  { id: "bio-mibg", label: "MIBG 심근 섭취", options: [{ value: "", label: "미시행" }, { value: "low", label: "감소" }, { value: "normal", label: "정상" }] },
  { id: "bio-psg", label: "수면다원검사", options: [{ value: "", label: "미시행" }, { value: "rbd", label: "무긴장 소실 REM (RBD 확인)" }, { value: "normal", label: "RBD 소견 없음" }] },
];
const optionLabel = (options: Option[], value: string) => options.find((o) => o.value === value)?.label ?? value;

// ---------- Rules ----------
export function dlbBiomarkerCount(s: DdxState) {
  return (s["bio-dat"] === "low" ? 1 : 0) + (s["bio-mibg"] === "low" ? 1 : 0) + (s["bio-psg"] === "rbd" ? 1 : 0);
}

export function mtaMax(s: DdxState): number | null {
  const values = [s["img-mta-l"], s["img-mta-r"]].filter((v) => v !== undefined && v !== "").map(Number);
  return values.length ? Math.max(...values) : null;
}

export type DepressionInput = { scale: string; score: number | null };

export function ddxFlags(s: DdxState, depression?: DepressionInput, age?: number | null): Flag[] {
  const flags: Flag[] = [];

  const rf = redFlagStatus(s);
  if (rf.present.length) {
    flags.push({ level: "alert", text: `레드플래그 ${rf.present.length}개 (${rf.present.map((i) => i.label).join(", ")}): 전형적인 퇴행성 치매 경과가 아닐 수 있습니다. CDR·GDS 해석 전에 의학적·가역적 원인과 빠른진행성 치매를 먼저 배제하세요.` });
    rf.present.forEach((i) => flags.push({ level: "flag", text: `${i.label}: ${i.action}` }));
    if (rf.present.some((i) => i.id === "rf-acute") && !fourAtScore(s)) flags.push({ level: "flag", text: "급성 발병·변동이 있으나 4AT가 시행되지 않았습니다. 4AT로 섬망을 먼저 선별하세요." });
  } else if (rf.absent.length === redFlagItems.length) {
    flags.push({ level: "info", text: `레드플래그 ${redFlagItems.length}개 모두 없음 확인.` });
  }

  const at = fourAtScore(s);
  if (at) {
    if (at.score >= 4) flags.push({ level: "alert", text: `4AT ${at.score}점: 섬망 가능성. 원인을 평가하고, 섬망이 해결될 때까지 중등도 평가(CDR·GDS) 해석을 보류하세요.` });
    else if (at.complete && at.score >= 1) flags.push({ level: "info", text: `4AT ${at.score}점: 인지장애 가능성 (섬망 가능성은 낮음).` });
  }

  const core = count(s, dlbCore);
  const bio = dlbBiomarkerCount(s);
  if (core >= 2 || (core >= 1 && bio >= 1)) flags.push({ level: "flag", text: `DLB: probable 기준에 해당할 수 있음 (핵심 특징 ${core}개, 지표 바이오마커 ${bio}개). 항정신병약 사용에 주의하세요.` });
  else if (core === 1 || bio >= 1) flags.push({ level: "flag", text: `DLB: possible 기준에 해당할 수 있음 (핵심 특징 ${core}개, 지표 바이오마커 ${bio}개).` });

  const ftd = count(s, ftdItems);
  if (ftd >= 3) flags.push({ level: "flag", text: `bvFTD: possible 기준에 해당할 수 있음 (6개 중 ${ftd}개). 기능저하와 전두·측두엽 위축·저대사가 확인되면 probable.${on(s, "img-frontotemporal") ? " 영상에서 전두·측두엽 위축 표시됨." : ""}` });

  if (on(s, ppaRoot.id)) {
    const matched = ppaVariants.filter((v) => count(s, v.items) >= v.required).map((v) => v.title);
    flags.push({ level: "flag", text: matched.length ? `PPA: ${matched.join(", ")} 핵심 특징 충족.` : "PPA 가능성: 아형 핵심 특징을 확인하세요." });
  }

  if (hachinskiAnswered(s)) {
    const h = hachinskiScore(s);
    if (h >= 7) flags.push({ level: "flag", text: `Hachinski ${h}점 (≥7): 혈관성 치매를 시사합니다.` });
    else if (h >= 5) flags.push({ level: "flag", text: `Hachinski ${h}점 (5–6): 경계 범위로, 혼합형 가능성을 고려하세요.` });
    else flags.push({ level: "info", text: `Hachinski ${h}점 (≤4): 퇴행성 원인을 시사합니다.` });
  }
  const fazekas = s["img-fazekas"];
  if (fazekas === "2" || fazekas === "3" || on(s, "img-lacune") || on(s, "img-territorial")) {
    flags.push({ level: "flag", text: `영상에서 혈관성 병변이 확인됩니다${fazekas ? ` (Fazekas ${fazekas})` : ""}. 혈관성 또는 혼합형 치매를 고려하세요.` });
  }

  const nph = count(s, nphItems);
  if (on(s, "nph-gait") && nph >= 2) flags.push({ level: "flag", text: `NPH 감별 필요: 보행장애 + ${nph - 1}개 동반${on(s, "img-ventricle") ? ", 영상에서 뇌실 확장 표시됨. 요추천자 배액 검사(tap test)를 고려하세요." : ". 뇌실 확장(Evans index, DESH)을 확인하세요."}` });
  else if (on(s, "img-ventricle")) flags.push({ level: "info", text: "영상에서 뇌실 확장 표시됨. 보행·배뇨 증상을 확인하세요." });

  const dep = count(s, depressionItems);
  const depCut = depression?.scale === "S-GDS" ? 8 : depression?.scale === "GDS-K" ? 18 : null;
  const depHigh = depCut !== null && depression?.score !== null && depression?.score !== undefined && depression.score >= depCut;
  if (dep >= 2 || depHigh) {
    flags.push({ level: "flag", text: `우울에 의한 인지저하(가성치매) 감별 필요: 체크 ${dep}개${depHigh ? `, ${depression!.scale} ${depression!.score}점 (참고 cut-off ${depCut} 이상)` : ""}.` });
  }

  const abnormalLabs = labItems.filter((l) => s[l.id] === "abnormal").map((l) => l.label);
  if (abnormalLabs.length) flags.push({ level: "alert", text: `가역적 원인 검사 이상: ${abnormalLabs.join(", ")}. 교정 후 인지 기능을 재평가하세요.` });
  const pendingLabs = labItems.filter((l) => !s[l.id] || s[l.id] === "not-done").length;
  const anyLab = labItems.some((l) => s[l.id]);
  if (anyLab && pendingLabs) flags.push({ level: "info", text: `가역적 원인 검사 ${labItems.length}개 중 ${pendingLabs}개 미시행·미입력.` });

  const mta = mtaMax(s);
  if (mta !== null && age !== null && age !== undefined) {
    const cut = age < 75 ? 2 : 3;
    if (mta >= cut) flags.push({ level: "flag", text: `MTA ${mta}: ${age}세 기준(≥${cut}) 이상 소견. 내측 측두엽 위축은 알츠하이머병을 시사할 수 있습니다.` });
  } else if (mta !== null && mta >= 2) flags.push({ level: "info", text: `MTA ${mta}: 75세 미만이면 ≥2, 75세 이상이면 ≥3을 이상 소견으로 봅니다. 평가정보에 나이를 입력하면 자동 판정합니다.` });
  if (s["bio-amyloid"] === "pos" || s["bio-ptau"] === "pos") flags.push({ level: "info", text: "알츠하이머병 병리 바이오마커 양성." });
  if (s["img-cmb"] === "5+" || on(s, "img-siderosis")) flags.push({ level: "info", text: "미세출혈 5개 이상 또는 피질 표면 철침착: 항아밀로이드 치료 시 ARIA 위험을 확인하세요." });

  return flags;
}

// Result-text sections: [title, lines][]
export function ddxResultSections(s: DdxState, depression?: DepressionInput, age?: number | null): [string, string[]][] {
  const sections: [string, string[]][] = [];
  const checked = (items: readonly CheckItem[]) => items.filter((i) => on(s, i.id)).map((i) => `- ${i.label}`);
  // Pertinent negatives: items the examiner explicitly marked 없음 ("0").
  const negatives = (items: readonly CheckItem[]) => {
    const neg = items.filter((i) => s[i.id] === "0").map((i) => i.label);
    return neg.length ? [`- 없음 확인: ${neg.join(", ")}`] : [];
  };
  const tri = (items: readonly CheckItem[]) => [...checked(items), ...negatives(items)];

  const rf = redFlagStatus(s);
  if (rf.present.length || rf.absent.length) sections.push(["[레드플래그 · 비전형 경과]", [
    ...rf.present.map((i) => `- 있음: ${i.label}`),
    ...(rf.absent.length ? [`- 없음 확인: ${rf.absent.map((i) => i.label).join(", ")}`] : []),
    ...(rf.unchecked ? [`- 미확인 ${rf.unchecked}개`] : []),
  ]]);

  const at = fourAtScore(s);
  if (at) sections.push(["[섬망 선별 · 4AT]", [
    ...fourAtItems.filter((i) => s[i.id]).map((i) => `- ${i.label}: ${optionLabel(i.options, s[i.id])}`),
    `총점: ${at.score} / 12${at.complete ? "" : " (일부 문항 미평가)"}`,
  ]]);

  const features: string[] = [];
  const addGroup = (title: string, lines: string[]) => { if (lines.length) features.push(`${title}`, ...lines.map((l) => `  ${l}`)); };
  addGroup("DLB 핵심 특징", tri(dlbCore));
  addGroup("DLB 지지 특징", tri(dlbSupportive));
  addGroup("bvFTD", tri(ftdItems));
  if (on(s, ppaRoot.id)) addGroup("PPA", [`- ${ppaRoot.label}`, ...ppaVariants.flatMap((v) => tri(v.items).map((l) => `${l} [${v.title}]`))]);
  else addGroup("PPA", negatives([ppaRoot]));
  if (hachinskiAnswered(s)) addGroup(`Hachinski 허혈점수 ${hachinskiScore(s)}점`, [...hachinskiItems.filter((i) => on(s, i.id)).map((i) => `- ${i.label} (${i.points})`), ...negatives(hachinskiItems)]);
  addGroup("NPH", tri(nphItems));
  addGroup("우울 감별", tri(depressionItems));
  if (features.length) sections.push(["[감별진단 임상 소견]", features]);

  const labs = labItems.filter((l) => s[l.id]).map((l) => `- ${l.label}: ${labText[s[l.id]]}`);
  if (s["lab-notes"]?.trim()) labs.push(`비고: ${s["lab-notes"].trim()}`);
  if (labs.length) sections.push(["[가역적 원인 검사]", labs]);

  const imaging = [
    s["img-modality"] ? `검사: ${s["img-modality"]}${s["img-date"] ? ` (${s["img-date"]})` : ""}` : "",
    ...imagingSelects.filter((i) => s[i.id]).map((i) => `- ${i.label}: ${optionLabel(i.options, s[i.id])}`),
    ...tri(imagingChecks),
    ...biomarkerSelects.filter((b) => s[b.id]).map((b) => `- ${b.label}: ${optionLabel(b.options, s[b.id])}`),
    s["img-notes"]?.trim() ? `영상 소견: ${s["img-notes"].trim()}` : "",
  ].filter(Boolean);
  if (imaging.length) sections.push(["[영상·바이오마커]", imaging]);

  const summary = ddxSummaryLines(s, depression, age);
  if (summary.length) sections.push(["[감별진단 요약]", summary]);
  return sections;
}

// ---------- 감별 요약: lines and the examiner's picks for the brief copy ----------
export const DDX_NOTES_PICK = "__ddx-notes";
export const flagLine = (f: Flag) => `- ${f.level === "alert" ? "[주의] " : ""}${f.text}`;

/** Lines of the 감별진단 요약. With `picks`, only the picked flags (by text) and,
 * if picked, the 감별 소견 note; picks whose flag no longer exists are ignored. */
export function ddxSummaryLines(s: DdxState, depression?: DepressionInput, age?: number | null, picks?: readonly string[]): string[] {
  const keep = (key: string) => !picks || picks.includes(key);
  const lines = ddxFlags(s, depression, age).filter((f) => keep(f.text)).map(flagLine);
  if (s["ddx-notes"]?.trim() && keep(DDX_NOTES_PICK)) lines.push(`감별 소견: ${s["ddx-notes"].trim()}`);
  return lines;
}

export function ddxPicks(s: DdxState): string[] {
  try {
    const parsed = JSON.parse(s["ddx-picks"] ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export const ddxHasContent = (s: DdxState) => Object.values(s).some((v) => v && v.trim() !== "");
