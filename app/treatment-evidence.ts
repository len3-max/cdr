// Treatment evidence reference, independent of reimbursement (급여).
// Drafted from NICE NG97 (2018), the DLB consortium report (McKeith 2017), MFDS/press reports on Korean approvals.
// Status "검토 전" until a clinician has reviewed the wording; change evidenceReview when reviewed.
import type { MedicationDx } from "./medication-scoring";

export const evidenceReviewedAt = "2026-12-11";
export const evidenceReview: "검토 전" | "검토 완료" = "검토 전";

export type Mark = "있음" | "없음" | "확인 필요" | "점수 기준 충족 시" | "일부";
export type EvidenceDrug = { name: string; evidence: string; approval: Mark; coverage: Mark; note?: string };
export type Source = { name: string; url: string };
export type DiseaseEvidence = { title: string; lead: string; drugs: EvidenceDrug[]; cautions: string[]; sources: Source[] };

const NICE: Source = { name: "NICE NG97 치매 지침 (2018)", url: "https://www.nice.org.uk/guidance/ng97/chapter/Recommendations" };
const DLB2017: Source = { name: "DLB 진단·관리 4차 컨소시엄 보고서 (McKeith 2017)", url: "https://doi.org/10.1212/WNL.0000000000004058" };

export const diseaseEvidence: Record<MedicationDx, DiseaseEvidence> = {
  "": {
    title: "알츠하이머형 치매",
    lead: "콜린에스테라제 억제제와 메만틴은 증상 치료제이며 진행을 멈추지는 않습니다. 혼합형(알츠하이머+혈관성)은 알츠하이머형에 준해 치료하는 경우가 많습니다.",
    drugs: [
      { name: "도네페질·리바스티그민·갈란타민", evidence: "경도~중등도에서 인지·전반 기능에 효과 (NICE 권고)", approval: "있음", coverage: "점수 기준 충족 시" },
      { name: "메만틴", evidence: "중등도에서 콜린에스테라제 억제제를 못 쓸 때, 또는 중증 (NICE 권고)", approval: "있음", coverage: "점수 기준 충족 시" },
      { name: "콜린에스테라제 억제제 + 메만틴", evidence: "중등도~중증에서 병용 고려 (NICE 권고)", approval: "있음", coverage: "점수 기준 충족 시", note: "복합제 있음" },
      { name: "항아밀로이드 항체", evidence: "경도인지장애·경도 치매에서 진행 속도를 늦춤 (아래 새 치료제 안내)", approval: "일부", coverage: "없음" },
    ],
    cautions: ["서맥·실신, 위장관 부작용, 체중 감소를 추적합니다.", "중증으로 진행했다는 이유만으로 중단하지 않습니다 (NICE)."],
    sources: [NICE],
  },
  PDD: {
    title: "파킨슨병 치매",
    lead: "콜린에스테라제 억제제가 인지와 환각에 도움이 될 수 있습니다. 국내에서 허가·급여가 있는 약은 리바스티그민뿐입니다.",
    drugs: [
      { name: "리바스티그민", evidence: "경도~중등도에서 권고 (NICE)", approval: "있음", coverage: "점수 기준 충족 시" },
      { name: "도네페질", evidence: "경도~중등도에서 권고 (NICE)", approval: "없음", coverage: "없음", note: "허가 범위 밖 사용" },
      { name: "갈란타민", evidence: "도네페질·리바스티그민을 못 쓸 때만 고려 (NICE)", approval: "없음", coverage: "없음" },
      { name: "메만틴", evidence: "콜린에스테라제 억제제를 못 쓸 때 고려 (NICE)", approval: "없음", coverage: "없음" },
    ],
    cautions: ["항정신병약에 심한 과민반응이 생길 수 있습니다.", "콜린에스테라제 억제제로 떨림이 심해지는지 확인합니다.", "항콜린 작용 약물은 인지와 환각을 악화시킬 수 있습니다."],
    sources: [NICE],
  },
  DLB: {
    title: "루이소체 치매",
    lead: "콜린에스테라제 억제제가 인지·환각·변동성에 도움이 될 수 있어 지침에서 권고하지만, 국내에는 허가·급여가 있는 약이 없습니다. 일본에서는 도네페질이 허가되어 있습니다.",
    drugs: [
      { name: "도네페질·리바스티그민", evidence: "경도~중등도에서 권고, 중증에서도 고려 (NICE, DLB 컨소시엄)", approval: "없음", coverage: "없음", note: "허가 범위 밖 사용" },
      { name: "갈란타민", evidence: "도네페질·리바스티그민을 못 쓸 때만 고려 (NICE)", approval: "없음", coverage: "없음" },
      { name: "메만틴", evidence: "콜린에스테라제 억제제를 못 쓸 때 고려 (NICE)", approval: "없음", coverage: "없음" },
      { name: "레보도파 (운동증상)", evidence: "낮은 용량부터 신중히, 환각 악화 여부 확인 (DLB 컨소시엄)", approval: "확인 필요", coverage: "확인 필요" },
      { name: "멜라토닌·클로나제팜 (렘수면행동장애)", evidence: "증상 조절에 사용, 클로나제팜은 낙상·인지 저하에 주의 (DLB 컨소시엄)", approval: "확인 필요", coverage: "확인 필요" },
    ],
    cautions: ["항정신병약에 심한 과민반응(운동증상 악화, 의식 저하, 신경이완제 악성증후군)이 생길 수 있습니다. 전형 항정신병약은 피합니다.", "기립성 저혈압과 낙상 위험을 확인합니다."],
    sources: [NICE, DLB2017],
  },
  VaD: {
    title: "혈관성 치매",
    lead: "기반 치료는 혈관 위험인자 관리(혈압·당뇨·지질·금연)와 적응증에 따른 뇌졸중 2차 예방입니다. 인지 개선제의 효과는 작습니다.",
    drugs: [
      { name: "도네페질", evidence: "순수 혈관성 치매에는 일상적으로 권고하지 않음. 알츠하이머·루이소체·파킨슨병 치매 동반이 의심되면 고려 (NICE)", approval: "있음", coverage: "없음" },
      { name: "갈란타민·리바스티그민·메만틴", evidence: "순수 혈관성 치매에는 일상적으로 권고하지 않음 (NICE)", approval: "확인 필요", coverage: "없음" },
    ],
    cautions: ["알츠하이머병이 동반된 혼합형이면 알츠하이머형 기준을 확인하세요."],
    sources: [NICE],
  },
  FTD: {
    title: "전두측두엽 치매",
    lead: "인지 개선제의 효과가 입증되지 않았고, 행동증상 조절과 보호자 지원이 중심입니다.",
    drugs: [
      { name: "콜린에스테라제 억제제·메만틴", evidence: "권고하지 않음, 일부에서 행동이 악화될 수 있음 (NICE)", approval: "없음", coverage: "없음" },
      { name: "SSRI·트라조돈", evidence: "탈억제·충동·반복행동·식이 변화에 소규모 연구 근거", approval: "없음", coverage: "확인 필요", note: "우울증 등 다른 적응증의 허가는 있음" },
      { name: "항정신병약", evidence: "심한 초조·공격성에 제한적으로 사용", approval: "없음", coverage: "확인 필요" },
    ],
    cautions: ["항정신병약의 추체외로 부작용에 민감할 수 있습니다."],
    sources: [NICE],
  },
};

// ---------- Anti-amyloid antibodies ----------
export type AntiAmyloid = { name: string; status: string; target: string; dosing: string; cost: string; safety: string; source: Source };
export const antiAmyloidDrugs: AntiAmyloid[] = [
  {
    name: "레켐비 (레카네맙)",
    status: "국내 허가 2024년 5월, 출시 2024년 11월 · 비급여",
    target: "알츠하이머병에 의한 경도인지장애 또는 경도 치매, 아밀로이드 병리 확인(PET 또는 뇌척수액) 필요",
    dosing: "2주 간격 정맥 투여. 정해진 회차 전 MRI 추적이 필요합니다 (일정은 허가사항 원문 확인).",
    cost: "약값과 검사비 모두 환자 부담, 연간 약제비 약 2,500만~3,500만 원 보도",
    safety: "ARIA(뇌부종·미세출혈): APOE ε4 동형접합, 치료 전 미세출혈이 많을수록 위험이 큽니다. 국내 실사용 연구에서 16.1% 관찰. 항응고제 복용 여부를 확인합니다.",
    source: { name: "레켐비 국내 허가 보도 (ZDNet Korea)", url: "https://zdnet.co.kr/view/?no=20240524160705" },
  },
  {
    name: "키썬라 (도나네맙)",
    status: "2025년 12월 허가 신청 · 2026년 10월 '허가 임박' 보도 · 허가 여부 확인 필요",
    target: "신청 적응증: 아밀로이드 병리가 확인된 초기 증상 알츠하이머병, APOE ε4 이형접합 또는 비보유자",
    dosing: "4주 간격 정맥 투여, 아밀로이드 제거가 확인되면 중단을 검토 (해외 허가 기준)",
    cost: "국내 가격 미정",
    safety: "ARIA 위험과 MRI 추적은 레켐비와 비슷하게 필요합니다.",
    source: { name: "키썬라 허가 임박 보도 (데일리팜)", url: "https://www.dailypharm.com/user/news/343319" },
  },
];

export type AntiAmyloidHint = { level: "info" | "warn"; text: string };
// Stage-only screen: never says a patient is eligible, only whether the stage is in the label range.
export function antiAmyloidHint(dx: MedicationDx, globalCdr: number | null, mmse: number | null): AntiAmyloidHint | null {
  if (dx !== "") return { level: "info", text: "항아밀로이드 항체는 알츠하이머병에만 허가되어 있습니다." };
  if (globalCdr === null) return null;
  if (globalCdr >= 2) return { level: "warn", text: `Global CDR ${globalCdr}: 중등도 이상은 허가 대상 단계가 아닙니다.` };
  if (globalCdr === 0) return { level: "info", text: "Global CDR 0: 증상이 있는 단계가 아니어서 허가 대상이 아닙니다." };
  const mmseNote = mmse !== null && mmse < 22 ? ` MMSE ${mmse}점은 임상시험 기준(22–30)보다 낮아 신중한 판단이 필요합니다.` : "";
  return { level: "info", text: `Global CDR ${globalCdr}: 허가 대상 단계에 해당할 수 있습니다. 아밀로이드 확인, APOE 검사, MRI(미세출혈·표재성 철침착), 항응고제 여부를 먼저 확인합니다.${mmseNote}` };
}

// ---------- BPSD drug classes ----------
export type BpsdDrugClass = { id: string; name: string; use: string; approval: string; caution: string };
export const bpsdDrugClasses: BpsdDrugClass[] = [
  { id: "antipsychotic", name: "항정신병약",
    use: "자신·타인에게 위해 위험이 있거나 심한 고통을 주는 초조·공격성·정신병 증상에서, 비약물 중재를 먼저 시도한 뒤 고려 (NICE)",
    approval: "리스페리돈: 중등도~중증 알츠하이머형 치매의 초조·공격성·정신병 증상 단기치료(6주까지) 허가. 쿠에티아핀·올란자핀·아리피프라졸 등은 치매 행동증상 허가 없음",
    caution: "고령 치매 환자에서 사망·뇌졸중 위험 증가 경고. 최저 용량·최단 기간, 6주 이내 재평가. 루이소체·파킨슨병 치매는 심한 과민반응 위험" },
  { id: "ssri", name: "SSRI 항우울제",
    use: "중등도 이상 우울이나 기존 우울증. 초조에 시탈로프람 일부 근거. 경도~중등도 치매의 경도~중등도 우울에는 일상적으로 권고하지 않음 (NICE)",
    approval: "우울증 등 허가 있음, 치매 행동증상 허가 없음",
    caution: "저나트륨혈증, 낙상, 위장관 출혈. 시탈로프람은 QT 연장으로 고령에서 용량 제한" },
  { id: "trazodone", name: "트라조돈",
    use: "수면 문제·야간 초조에 낮은 용량으로 사용, 근거는 제한적",
    approval: "우울증 허가, 치매 수면·행동증상 허가 없음",
    caution: "기립성 저혈압, 낙상, 진정" },
  { id: "benzo", name: "벤조디아제핀·Z-drug",
    use: "피합니다. 짧은 위기 상황 외에는 권고하지 않음",
    approval: "불안·불면 허가 있음",
    caution: "인지 저하, 낙상, 섬망, 역설적 흥분" },
  { id: "valproate", name: "발프로산",
    use: "초조·공격성에 권고하지 않음 (NICE)",
    approval: "치매 행동증상 허가 없음",
    caution: "진정, 낙상, 혈소판 감소" },
  { id: "melatonin", name: "멜라토닌",
    use: "알츠하이머병 불면에는 권고하지 않음 (NICE). 루이소체 치매의 렘수면행동장애에는 사용",
    approval: "국내 서방정은 55세 이상 불면증 허가",
    caution: "대체로 내약성 좋음" },
  { id: "cognitive", name: "콜린에스테라제 억제제·메만틴",
    use: "기존 치료를 최적화하면 행동증상에도 일부 도움. 루이소체·파킨슨병 치매의 환각에 특히 고려",
    approval: "치매 허가 범위 안에서 사용",
    caution: "서맥·실신, 위장관 부작용" },
];

// Which classes to point at for each NPI-Q domain (ids from function-data npiDomains).
const domainClasses: Record<string, string[]> = {
  "npi-delusion": ["cognitive", "antipsychotic"],
  "npi-hallucination": ["cognitive", "antipsychotic"],
  "npi-agitation": ["ssri", "antipsychotic", "valproate"],
  "npi-irritability": ["ssri", "antipsychotic"],
  "npi-depression": ["ssri"],
  "npi-anxiety": ["ssri", "benzo"],
  "npi-disinhibition": ["ssri", "antipsychotic"],
  "npi-motor": ["ssri", "antipsychotic"],
  "npi-night": ["trazodone", "melatonin", "benzo"],
  "npi-elation": ["antipsychotic"],
};
const domainNotes: Record<string, string> = {
  "npi-apathy": "무감동에 효과가 확실한 약은 없습니다 (메틸페니데이트 소규모 근거). 활동 참여가 우선입니다.",
  "npi-appetite": "식욕·식습관 변화에 권고되는 약은 없습니다. 삼킴·구강 문제와 약물 부작용을 먼저 확인합니다.",
};
export function bpsdDrugHint(domainId: string): { classes: BpsdDrugClass[]; note?: string } {
  const ids = domainClasses[domainId] ?? [];
  return { classes: bpsdDrugClasses.filter((c) => ids.includes(c.id)), note: domainNotes[domainId] };
}
export const bpsdSources: Source[] = [
  NICE,
  { name: "리스페리돈 허가사항 (식약처 의약품통합정보시스템)", url: "https://nedrug.mfds.go.kr/pbp/CCBBB01/getItemDetail?itemSeq=202102656" },
];

// ---------- Result text ----------
export function evidenceResultLines(dx: MedicationDx): string[] {
  const d = diseaseEvidence[dx];
  return [
    ...d.drugs.map((x) => `- ${x.name}: ${x.evidence} · 국내 허가 ${x.approval} · 급여 ${x.coverage}`),
    `(${evidenceReview} · 확인일 ${evidenceReviewedAt})`,
  ];
}
