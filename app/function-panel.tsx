import { BulkBar, Group } from "./differential";
import {
  barthelItems, barthelLevel, barthelScore, compareWithPrevious, fastStages, functionFlags, npiDistress, npiDomains,
  npiSeverity, npiTotals, zbiInterpretation, zbiValue, zbiVersions,
  type FunctionContext, type FunctionState,
} from "./function-data";

type Props = { value: FunctionState; onChange: (id: string, value: string) => void; context: FunctionContext };

function Buttons({ id, options, value, onChange }: { id: string; options: { value: string; label: string }[]; value: FunctionState; onChange: Props["onChange"] }) {
  return (
    <div className="ddx-radio-row">
      {options.map((o) => (
        <button type="button" key={o.value} aria-pressed={value[id] === o.value} className={value[id] === o.value ? "selected" : ""}
          onClick={() => onChange(id, value[id] === o.value ? "" : o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function FunctionPanel({ value, onChange, context }: Props) {
  const bi = barthelScore(value);
  const npi = npiTotals(value);
  const zbi = zbiValue(value);
  const cmp = compareWithPrevious(value, context.now);
  const flags = functionFlags(value, context);
  const fast = fastStages.find((f) => f.value === value.fast);

  return (
    <div className="ddx">
      <Group title="기본 일상생활능력 · Barthel Index" meta={bi ? `${bi.score} / 100${bi.complete ? ` · ${barthelLevel(bi.score)}` : ""}` : undefined}>
        <p className="ddx-lead">K-IADL(도구적 일상생활)과 함께 중등도 이후 단계를 구분합니다. 100 독립 · 91–99 경도 · 61–90 중등도 · 21–60 중증 · 0–20 완전 의존</p>
        <div className="ddx-fourat">
          {barthelItems.map((item) => (
            <fieldset key={item.id} className="ddx-radio">
              <legend>{item.label}</legend>
              <Buttons id={item.id} options={item.options} value={value} onChange={onChange} />
            </fieldset>
          ))}
        </div>
      </Group>

      <Group title="신경정신증상 · NPI-Q 영역" meta={npi.answered ? `${npi.present.length}개 증상 · 중증도 ${npi.severity} · 고통 ${npi.distress}` : undefined}>
        <p className="ddx-lead help">최근 1개월 동안 새로 생기거나 달라진 증상을 보호자에게 확인합니다. 있으면 중증도와 보호자 고통 정도를 선택하세요.</p>
        <BulkBar ids={npiDomains.map((d) => d.id)} value={value} onChange={(id, v) => { onChange(id, v); if (!v || v === "0") onChange(`${id}-d`, ""); }} />
        <div className="npi-list">
          {npiDomains.map((d) => (
            <div key={d.id} className={Number(value[d.id] ?? 0) > 0 ? "npi-row present" : "npi-row"}>
              <div><strong>{d.label}</strong><small>{d.hint}</small></div>
              <Buttons id={d.id} options={npiSeverity} value={value} onChange={(id, v) => { onChange(id, v); if (!v || v === "0") onChange(`${id}-d`, ""); }} />
              {Number(value[d.id] ?? 0) > 0 && (
                <select aria-label={`${d.label} 보호자 고통`} value={value[`${d.id}-d`] ?? ""} onChange={(e) => onChange(`${d.id}-d`, e.target.value)}>
                  {npiDistress.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              )}
            </div>
          ))}
        </div>
        <label className="ddx-note">비고<textarea value={value["npi-notes"] ?? ""} onChange={(e) => onChange("npi-notes", e.target.value)} placeholder="증상 시작 시점, 빈도, 유발 상황, 현재 대처" /></label>
      </Group>

      <Group title="FAST 기능평가 단계" meta={value.fast ? `FAST ${value.fast}` : undefined}>
        <p className="ddx-lead">알츠하이머병에서는 기능이 순서대로 떨어집니다. 연속으로 해당하는 가장 높은 단계를 선택하고, 신체 질환으로 인한 기능 저하는 제외하세요.{context.now.gds !== null ? ` 현재 GDS ${context.now.gds}.` : ""}</p>
        <div className="fast-grid">
          {fastStages.map((f) => (
            <button type="button" key={f.value} aria-pressed={value.fast === f.value} className={value.fast === f.value ? "fast-stage selected" : "fast-stage"}
              onClick={() => onChange("fast", value.fast === f.value ? "" : f.value)}>
              <em>{f.label}</em><span>{f.desc}</span>
            </button>
          ))}
        </div>
        {fast && <p className="ddx-lead">선택: FAST {fast.value} · {fast.desc}</p>}
      </Group>

      <Group title="보호자 부담" meta={zbi && !zbi.invalid ? `${zbi.version} ${zbi.score}점` : undefined}>
        <p className="ddx-lead help">Zarit 부담척도(ZBI)는 별도 설문지로 시행한 뒤 총점만 입력합니다.</p>
        <div className="ddx-labs">
          <label>척도
            <select value={value["zbi-version"] ?? ""} onChange={(e) => onChange("zbi-version", e.target.value)}>
              <option value="">선택</option>
              {zbiVersions.map((v) => <option key={v.value} value={v.value}>{v.label} (0–{v.max})</option>)}
            </select>
          </label>
          <label>총점
            <input type="number" inputMode="numeric" min="0" value={value["zbi-score"] ?? ""} aria-invalid={zbi?.invalid ?? false} onChange={(e) => onChange("zbi-score", e.target.value)} placeholder={zbi ? `0–${zbi.max}` : "척도를 먼저 선택"} />
            {zbi?.invalid && <small className="field-error" role="alert">0–{zbi.max} 사이의 정수를 입력하세요.</small>}
          </label>
          {zbi && !zbi.invalid && <p className="zbi-result">{zbiInterpretation(zbi.version, zbi.score)}</p>}
        </div>
      </Group>

      <Group title="이전 평가와 비교" meta={cmp.rows.length ? `${cmp.rows.length}개 지표` : undefined}>
        <p className="ddx-lead help">이전 기록의 점수를 입력하면 이번 평가 점수와의 변화와 연간 변화량을 계산합니다.</p>
        <div className="ddx-labs">
          <label>이전 평가일<input type="date" value={value["prev-date"] ?? ""} onChange={(e) => onChange("prev-date", e.target.value)} /></label>
          <label>이전 MMSE<input type="number" inputMode="numeric" min="0" max="30" value={value["prev-mmse"] ?? ""} onChange={(e) => onChange("prev-mmse", e.target.value)} placeholder="0–30" /></label>
          <label>이전 CDR-SB<input type="number" inputMode="decimal" min="0" max="18" step="0.5" value={value["prev-cdrsb"] ?? ""} onChange={(e) => onChange("prev-cdrsb", e.target.value)} placeholder="0–18" /></label>
          <label>이전 Global CDR
            <select value={value["prev-cdr"] ?? ""} onChange={(e) => onChange("prev-cdr", e.target.value)}>
              <option value="">—</option>{["0", "0.5", "1", "2", "3"].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
          <label>이전 GDS
            <select value={value["prev-gds"] ?? ""} onChange={(e) => onChange("prev-gds", e.target.value)}>
              <option value="">—</option>{["1", "2", "3", "4", "5", "6", "7"].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </label>
        </div>
        {cmp.rows.length > 0 && (
          <table className="compare-table">
            <thead><tr><th>지표</th><th>이전</th><th>현재</th><th>변화</th><th>연간</th></tr></thead>
            <tbody>{cmp.rows.map((r) => (
              <tr key={r.label} className={r.worse ? "worse" : undefined}>
                <td>{r.label}</td><td>{r.prev}</td><td>{r.current}</td><td>{r.change > 0 ? "+" : ""}{r.change}</td><td>{r.perYear === null ? "—" : `${r.perYear > 0 ? "+" : ""}${r.perYear}`}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {value["prev-date"] && cmp.years === null && <small className="field-error">이전 평가일이 이번 평가일보다 앞서야 합니다.</small>}
      </Group>

      {flags.length > 0 && (
        <section className="ddx-summary" aria-live="polite">
          <strong>기능·행동 확인 사항</strong>
          <ul>{flags.map((f) => <li key={f.text} className={`ddx-flag ${f.level}`}>{f.text}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
