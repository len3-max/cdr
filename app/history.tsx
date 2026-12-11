import { Checks, Group, Select } from "./differential";
import {
  alcoholSelect, apoeSelect, familyItems, firstSymptoms, hearingSelect, historyFlags, informantSelects,
  medicationItems, narrativeFields, onsetSelects, otherHistory, safetyItems, smokingSelect, vascularItems, visionSelect,
  type HistoryContext, type HistoryState,
} from "./history-data";
import type { CheckItem } from "./differential-scoring";

type Props = { value: HistoryState; onChange: (id: string, value: string) => void; context: HistoryContext };

export function HistoryPanel({ value, onChange, context }: Props) {
  const count = (items: readonly CheckItem[]) => items.filter((i) => value[i.id] === "1").length;
  const flags = historyFlags(value, context);
  const text = (id: string, label: string, placeholder: string, extra?: { type?: string; inputMode?: "numeric" }) => (
    <label>{label}<input type={extra?.type ?? "text"} inputMode={extra?.inputMode} value={value[id] ?? ""} onChange={(e) => onChange(id, e.target.value)} placeholder={placeholder} /></label>
  );
  const onsetAge = value["onset-age"]?.trim() ? Number(value["onset-age"]) : null;
  const onsetAgeInvalid = onsetAge !== null && !(Number.isInteger(onsetAge) && onsetAge >= 18 && onsetAge <= 110);

  return (
    <div className="ddx">
      <div className="narrative-fields">
        {narrativeFields.map((f) => (
          <label key={f.id} className={"wide" in f && f.wide ? "narrative wide" : "narrative"}>{f.label}
            <textarea rows={f.rows} value={value[f.id] ?? ""} onChange={(e) => onChange(f.id, e.target.value)} placeholder={f.placeholder} />
          </label>
        ))}
      </div>
      <h3 className="history-structured-title">항목별 체크 <small>감별진단·안전 알림에 쓰입니다. 필요한 항목만 펼쳐 표시하세요.</small></h3>
      <Group title="정보 제공자" meta={value["inf-relation"] || undefined} open>
        <div className="ddx-labs">{informantSelects.map((f) => <Select key={f.id} field={f} value={value} onChange={onChange} />)}</div>
      </Group>

      <Group title="증상 시작과 경과" meta={value["onset-age"] ? `${value["onset-age"]}세 발병` : undefined} open>
        <div className="ddx-labs">
          {text("onset-time", "시작 시점", "예: 2024년 봄, 약 2년 전")}
          <label>발병 나이<input type="number" inputMode="numeric" min="18" max="110" value={value["onset-age"] ?? ""} aria-invalid={onsetAgeInvalid} onChange={(e) => onChange("onset-age", e.target.value)} placeholder="세" />
            {onsetAgeInvalid && <small className="field-error" role="alert">18–110 사이의 정수를 입력하세요.</small>}</label>
          {onsetSelects.map((f) => <Select key={f.id} field={f} value={value} onChange={onChange} />)}
        </div>
        <h4>첫 증상 (해당하는 것 모두)</h4>
        <Checks items={firstSymptoms} value={value} onChange={onChange} />
      </Group>

      <Group title="가족력" meta={count(familyItems) ? `${count(familyItems)}개` : undefined}>
        <Checks items={familyItems} value={value} onChange={onChange} />
        <div className="ddx-labs">{text("fh-detail", "관계·진단·발병 나이", "예: 모친, 알츠하이머병, 70세")}</div>
      </Group>

      <Group title="혈관 위험인자" meta={count(vascularItems) ? `${count(vascularItems) + (value["vr-smoking"] === "현재 흡연" ? 1 : 0)}개` : undefined}>
        <Checks items={vascularItems} value={value} onChange={onChange} />
        <div className="ddx-labs"><Select field={smokingSelect} value={value} onChange={onChange} /></div>
      </Group>

      <Group title="기타 병력 · 감각기능" meta={count(otherHistory) ? `${count(otherHistory)}개` : undefined}>
        <div className="ddx-labs">
          <Select field={alcoholSelect} value={value} onChange={onChange} />
          <Select field={hearingSelect} value={value} onChange={onChange} />
          <Select field={visionSelect} value={value} onChange={onChange} />
        </div>
        <h4>병력</h4>
        <Checks items={otherHistory} value={value} onChange={onChange} />
      </Group>

      <Group title="복용약 · APOE" meta={count(medicationItems) ? `${count(medicationItems)}개` : undefined}>
        <p className="ddx-lead help">인지 기능에 영향을 줄 수 있는 약과 항아밀로이드 치료 시 확인할 항목입니다.</p>
        <Checks items={medicationItems} value={value} onChange={onChange} />
        <div className="ddx-labs"><Select field={apoeSelect} value={value} onChange={onChange} /></div>
        <label className="ddx-note">복용약 목록<textarea value={value["med-list"] ?? ""} onChange={(e) => onChange("med-list", e.target.value)} placeholder="약 이름, 용량, 복용 기간. 최근 시작·변경한 약을 표시하세요." /></label>
      </Group>

      <Group title="안전" meta={count(safetyItems) ? `${count(safetyItems)}개` : undefined}>
        <Checks items={safetyItems} value={value} onChange={onChange} />
        <label className="ddx-note">비고<textarea value={value["safe-notes"] ?? ""} onChange={(e) => onChange("safe-notes", e.target.value)} placeholder="사고 사례, 현재 대책, 연계한 서비스" /></label>
      </Group>

      {flags.length > 0 && (
        <section className="ddx-summary" aria-live="polite">
          <strong>병력·안전 확인 사항</strong>
          <ul>{flags.map((f) => <li key={f.text} className={`ddx-flag ${f.level}`}>{f.text}</li>)}</ul>
          <small>참고용 알림입니다. 처방 변경이나 운전 중단 여부는 임상적으로 판단하세요.</small>
        </section>
      )}
    </div>
  );
}
