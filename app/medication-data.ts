// Independently written consultation summaries, not a live KPIC data feed.
// Review date is the date of source inspection, not the provider's update date.
export const medicationReviewedAt = "2026-10-26";
export type MedicationGuide = {
  id: string; name: string; english: string; form: string;
  purpose: string; taking: string; watch: string;
  approval: string; ingredient: string; dur: string;
  sourceName: string; sourceUrl: string; search: string;
};
export const medicationGuides: MedicationGuide[] = [
  {
    id: "donepezil", name: "도네페질", english: "Donepezil", form: "3·5·10mg 경구제",
    purpose: "알츠하이머형 치매의 증상을 치료하는 약입니다.",
    taking: "처방된 함량과 복용 시간을 따르세요. 용량을 늘리거나 복용 시간을 바꿀 때는 의료진과 상의하세요.",
    watch: "속이 메스껍거나 설사, 식욕 저하가 생기면 상담하세요. 실신하거나 맥박이 크게 달라지면 즉시 진료를 받으세요.",
    approval: "알츠하이머형 치매 증상 치료에 사용합니다. 혈관성 치매에도 허가는 있으나 건강보험 급여 대상은 아닙니다. 시작 용량과 증량 간격은 제품 허가사항 및 환자 상태를 확인합니다.",
    ingredient: "도네페질 · 콜린에스테라제 억제제. 제품마다 염 형태, 함량, 첨가제가 다를 수 있습니다.",
    dur: "참고 제품에는 임부금기 2등급이 표시되어 있습니다. 심장질환 및 함께 복용하는 약도 별도로 확인해야 합니다.",
    sourceName: "아리제트정5mg (참고 제품)", sourceUrl: "https://health.kr/drug/2016072000014", search: "도네페질",
  },
  {
    id: "donepezil-patch", name: "도네페질 패취", english: "Donepezil", form: "피부에 붙이는 약",
    purpose: "알츠하이머형 치매 증상 치료를 위해 피부에 붙이는 약입니다.",
    taking: "도네리온패취는 3일과 4일 간격을 번갈아, 주 2회 교체하는 제형입니다. 처방된 교체 요일을 보호자와 함께 확인하세요.",
    watch: "먹는 약에서 패취로 바꾸는 첫날의 사용법은 처방을 따르세요. 다른 치매 패취의 교체 주기를 그대로 적용하지 마세요.",
    approval: "알츠하이머형 치매 증상 치료에 사용합니다. 도네리온패취의 허가 용법을 참고한 설명이며 제품·함량별 원문 확인이 필요합니다.",
    ingredient: "도네페질. 패취에 들어 있는 총량과 먹는 약의 하루 용량을 숫자만으로 비교하거나 바꾸면 안 됩니다.",
    dur: "제품별 DUR와 사용상 주의사항을 원문에서 확인하세요. 이 화면에서는 병용금기나 개인별 안전성을 자동 판정하지 않습니다.",
    sourceName: "도네리온패취87.5mg (참고 제품)", sourceUrl: "https://www.health.kr/drug/2021110800003", search: "도네리온",
  },
  {
    id: "rivastigmine-patch", name: "리바스티그민 패취", english: "Rivastigmine", form: "피부에 붙이는 약",
    purpose: "치매 증상 치료를 위해 피부에 붙이는 약입니다.",
    taking: "엑셀론패취는 하루 한 번 교체합니다. 기존 패취를 떼고 새 패취를 붙이며, 부착 위치를 바꾸세요.",
    watch: "피부 반응이나 구토, 식욕·체중 감소를 살펴보세요. 며칠 쉬었다 다시 붙일 때는 재시작 용량을 의료진에게 확인하세요.",
    approval: "엑셀론패취는 경도~중등도 알츠하이머형·파킨슨병 관련 치매 및 중증 알츠하이머형 치매의 증상 치료에 허가되어 있습니다. 단계별 유효 용량은 다릅니다. 파킨슨병 치매의 급여 점수 기준은 알츠하이머형 중증까지의 기준과 다릅니다(MMSE 10–26 + CDR 1–2 또는 GDS 3–5).",
    ingredient: "리바스티그민 · 콜린에스테라제 억제제. 엑셀론패취5는 총 9mg을 함유하며 24시간 방출량은 4.6mg입니다.",
    dur: "참고 제품에는 임부금기 2등급이 표시되어 있습니다. 여러 장 중복 부착과 먹는 리바스티그민의 중복 사용 여부를 확인하세요.",
    sourceName: "엑셀론패취5 (참고 제품)", sourceUrl: "https://www.health.kr/drug/A11AKP08F0803", search: "리바스티그민",
  },
  {
    id: "galantamine", name: "갈란타민", english: "Galantamine", form: "서방캡슐 참고",
    purpose: "경도~중등도 알츠하이머형 치매 증상을 치료하는 약입니다.",
    taking: "레미닐피알서방캡슐은 아침 식사 직후 하루 한 번 복용하는 제형입니다. 씹거나 부수지 말고 물과 함께 삼키세요.",
    watch: "구역·구토, 식욕 저하, 체중 감소를 살펴보세요. 발진이 나타나면 복용을 중단하고 바로 의료진과 상의하세요.",
    approval: "경도~중등도 알츠하이머형 치매 증상 치료에 사용합니다. 이 설명은 서방캡슐 기준이며 다른 제형의 복용법은 따로 확인합니다.",
    ingredient: "갈란타민 · 콜린에스테라제 억제제. 참고 제품 8mg은 갈란타민 기준 함량입니다.",
    dur: "참고 제품에는 임부금기 2등급, 하루 최대 24mg 용량주의, 분할주의가 표시되어 있습니다. 최대량은 개인에게 권장하는 용량이 아닙니다.",
    sourceName: "레미닐피알서방캡슐8mg (참고 제품)", sourceUrl: "https://www.health.kr/drug/2021063000006", search: "갈란타민",
  },
  {
    id: "rivastigmine", name: "리바스티그민 캡슐", english: "Rivastigmine", form: "먹는 캡슐",
    purpose: "치매 증상 치료에 사용하는 먹는 약입니다.",
    taking: "처방된 복용 횟수와 함량을 지키세요. 며칠 중단한 뒤에는 예전 용량으로 바로 재시작하지 말고 의료진에게 확인하세요.",
    watch: "메스꺼움이나 구토가 심하면 상담하세요. 어지러움·실신이나 맥박 변화가 있으면 진료가 필요합니다.",
    approval: "경도~중등도 알츠하이머형 치매와 파킨슨병 관련 치매의 증상 치료에 사용합니다. 제품별 허가 적응증, 시작 용량과 증량 방법을 원문에서 확인하세요. 패취와 캡슐을 같은 용량으로 바꾸어 사용하지 않습니다.",
    ingredient: "리바스티그민 · 콜린에스테라제 억제제. 참고 캡슐3mg은 리바스티그민으로서 3mg을 함유합니다.",
    dur: "함께 복용하는 약과 심장 관련 주의사항을 확인하세요. 실제 제품의 최신 DUR 목록은 약학정보원 원문에서 확인합니다.",
    sourceName: "엑셀론캡슐3mg (참고 제품)", sourceUrl: "https://health.kr/drug/A11ABBBBB1423?view=leaflet", search: "리바스티그민",
  },
  {
    id: "memantine", name: "메만틴", english: "Memantine", form: "경구제",
    purpose: "중등도~중증 알츠하이머병 치료에 사용하는 약입니다.",
    taking: "의료진이 정한 일정에 따라 용량을 서서히 늘립니다. 처방된 시간과 횟수를 지키고 보호자가 복용 여부를 함께 확인하세요.",
    watch: "신장 기능이 나쁘면 용량을 조절할 수 있습니다. 신장질환과 함께 복용하는 약을 의료진에게 알려주세요.",
    approval: "중등도~중증 알츠하이머병 치료에 허가되어 있습니다. 신장 기능에 따른 용량 조절과 주기적인 효과·내약성 평가가 필요합니다.",
    ingredient: "메만틴염산염. 참고 에빅사정은 1정에 10mg을 함유합니다. 다른 함량 제품과 구별하세요.",
    dur: "참고 제품에는 임부금기 2등급 및 하루 최대 메만틴염산염 20mg 용량주의가 표시되어 있습니다. 신장 기능에 따라 더 적은 용량이 필요할 수 있습니다.",
    sourceName: "에빅사정10mg (참고 제품)", sourceUrl: "https://www.health.kr/drug/A11AOOOOO2372", search: "메만틴",
  },
  {
    id: "donepezil-23", name: "도네페질 23mg", english: "Donepezil", form: "고함량 정제",
    purpose: "중등도~중증 알츠하이머형 치매 증상을 치료하는 약입니다.",
    taking: "23mg 정제는 쪼개거나 부수거나 씹지 말고 삼키세요. 10mg을 최소 3개월 복용한 환자에서 의료진이 전환 여부를 판단합니다.",
    watch: "용량을 높인 뒤 구역·구토가 심해지는지 살펴보세요. 실신이나 맥박 변화가 나타나면 즉시 진료를 받으세요.",
    approval: "중등도~중증 알츠하이머형 치매 증상 치료에 사용합니다. 처음부터 시작하는 용량이 아니며 기존 복용 이력을 확인합니다.",
    ingredient: "도네페질염산염 23mg. 3·5·10mg 제품과 구별하며, 정제를 나누어 낮은 함량 대신 사용하지 않습니다.",
    dur: "참고 제품에는 임부금기 2등급이 표시되어 있습니다. 분할·분쇄·씹기 금지는 허가 용법상의 주의사항입니다.",
    sourceName: "아리셉트정23mg", sourceUrl: "https://www.health.kr/drug/2013052000002", search: "아리셉트정23",
  },
  {
    id: "combination", name: "도네페질 + 메만틴", english: "Donepezil + Memantine", form: "복합제",
    purpose: "두 성분을 함께 복용해야 하는 환자를 위해 한 정에 담은 약입니다.",
    taking: "기존에 먹는 도네페질·메만틴과 성분이 겹치는지 확인하세요. 복합제로 바꿀 때 어떤 약을 계속 먹고 중단할지 의료진과 확인하세요.",
    watch: "두 성분의 주의사항을 함께 확인합니다. 신장·간질환이나 기존 약의 부작용 경험을 알려주세요.",
    approval: "중등도~중증 알츠하이머병에서 도네페질·메만틴 병용요법을 대체하는 용도입니다. 같은 성분 함량으로 전환하는지 확인합니다.",
    ingredient: "참고 제품은 도네페질염산염 10mg과 메만틴염산염 20mg의 복합제입니다. 별도의 단일제 두 알과 중복되지 않게 확인합니다.",
    dur: "두 성분에 대해 제품별 DUR와 상호작용을 확인해야 합니다. 단일제와 복합제의 중복 복용 여부를 약 목록으로 확인하세요.",
    sourceName: "디멘듀오정10/20mg (참고 제품)", sourceUrl: "https://www.health.kr/drug/2024122400009", search: "디멘듀오",
  },
];
export const medicationGuideGroups = [
  ["donepezil", "donepezil-patch"], ["rivastigmine-patch"],
  ["galantamine", "rivastigmine"], ["memantine", "donepezil-23"], ["combination"],
];
