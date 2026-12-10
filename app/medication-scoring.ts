// Score-only comparison against initial-use (초회) reimbursement criteria.
// Alzheimer's: donepezil·rivastigmine patch MMSE ≤26 + CDR 1–3 / GDS 3–7; galantamine·rivastigmine capsule
// MMSE 10–26 + CDR 1–2 / GDS 3–5; memantine·donepezil 23mg·combination MMSE ≤20 + CDR 2–3 / GDS 4–7.
// Parkinson's disease dementia: only rivastigmine (capsule·patch) is reimbursed, MMSE 10–26 + CDR 1–2 / GDS 3–5.
// Dementia with Lewy bodies: no cholinesterase inhibitor or memantine is approved or reimbursed for it in Korea.
export type MedicationDx = "" | "PDD" | "DLB" | "VaD" | "FTD";
export const medicationDxOptions: { value: MedicationDx; label: string }[] = [
  { value: "", label: "알츠하이머형 치매" }, { value: "PDD", label: "파킨슨병 치매" }, { value: "DLB", label: "루이소체 치매" },
  { value: "VaD", label: "혈관성 치매" }, { value: "FTD", label: "전두측두엽 치매" },
];
export const toMedicationDx = (v: string): MedicationDx => (medicationDxOptions.some((o) => o.value === v) ? (v as MedicationDx) : "");
export type MedicationStatus = "match" | "unmet" | "na";
export type MedicationRow = { name: string; criteria: string; status: MedicationStatus };
export type MedicationInput = { mmse: number | null; gds: number | null; globalCdr: number | null; dx: MedicationDx };

const inRange = (v: number | null, min: number, max: number) => v !== null && v >= min && v <= max;

export function medicationRows({ mmse, gds, globalCdr, dx }: MedicationInput): MedicationRow[] {
  const check = (mmseMin: number, mmseMax: number, gdsMin: number, gdsMax: number, cdrMin: number, cdrMax: number): MedicationStatus =>
    inRange(mmse, mmseMin, mmseMax) && (inRange(gds, gdsMin, gdsMax) || inRange(globalCdr, cdrMin, cdrMax)) ? "match" : "unmet";
  const mild = () => check(10, 26, 3, 5, 1, 2);
  const broad = () => check(0, 26, 3, 7, 1, 3);
  const severe = () => check(0, 20, 4, 7, 2, 3);
  const pdd = "파킨슨병 치매: MMSE 10–26 + CDR 1–2 또는 GDS 3–5";
  const notPdd = "파킨슨병 치매는 급여 기준 없음";
  if (dx === "VaD" || dx === "FTD") {
    const none = dx === "VaD" ? "혈관성 치매는 급여 기준 없음" : "전두측두엽 치매는 허가·급여 기준 없음";
    return [
      { name: "Donepezil 3·5·10mg / 패취", criteria: dx === "VaD" ? `${none} (도네페질은 혈관성 치매 허가 있음)` : none, status: "na" },
      { name: "Rivastigmine 패취", criteria: none, status: "na" },
      { name: "Galantamine / Rivastigmine 캡슐", criteria: none, status: "na" },
      { name: "Memantine / Donepezil 23mg", criteria: none, status: "na" },
      { name: "Donepezil + Memantine 복합제", criteria: none, status: "na" },
    ];
  }
  if (dx === "DLB") {
    const noDlb = "루이소체 치매는 국내 허가·급여 기준 없음";
    return [
      { name: "Donepezil 3·5·10mg / 패취", criteria: noDlb, status: "na" },
      { name: "Rivastigmine 패취", criteria: `${noDlb} (파킨슨병 치매 기준과 다름)`, status: "na" },
      { name: "Galantamine / Rivastigmine 캡슐", criteria: noDlb, status: "na" },
      { name: "Memantine / Donepezil 23mg", criteria: noDlb, status: "na" },
      { name: "Donepezil + Memantine 복합제", criteria: noDlb, status: "na" },
    ];
  }
  if (dx === "PDD") {
    return [
      { name: "Donepezil 3·5·10mg / 패취", criteria: notPdd, status: "na" },
      { name: "Rivastigmine 패취", criteria: pdd, status: mild() },
      { name: "Galantamine / Rivastigmine 캡슐", criteria: `${pdd} (리바스티그민 캡슐만 해당, 갈란타민은 급여 기준 없음)`, status: mild() },
      { name: "Memantine / Donepezil 23mg", criteria: notPdd, status: "na" },
      { name: "Donepezil + Memantine 복합제", criteria: notPdd, status: "na" },
    ];
  }
  return [
    { name: "Donepezil 3·5·10mg / 패취", criteria: "알츠하이머형 치매: MMSE ≤26 + CDR 1–3 또는 GDS 3–7 (혈관성 치매는 급여 대상 아님)", status: broad() },
    { name: "Rivastigmine 패취", criteria: "알츠하이머형 치매: MMSE ≤26 + CDR 1–3 또는 GDS 3–7", status: broad() },
    { name: "Galantamine / Rivastigmine 캡슐", criteria: "알츠하이머형 치매: MMSE 10–26 + CDR 1–2 또는 GDS 3–5", status: mild() },
    { name: "Memantine / Donepezil 23mg", criteria: "알츠하이머형 치매: MMSE ≤20 + CDR 2–3 또는 GDS 4–7", status: severe() },
    { name: "Donepezil + Memantine 복합제", criteria: "알츠하이머형 치매: MMSE ≤20 + CDR 2–3 또는 GDS 4–7", status: severe() },
  ];
}

export const medicationStatusLabel = (status: MedicationStatus) =>
  status === "match" ? "부합 가능" : status === "na" ? "해당 없음" : "미충족";
