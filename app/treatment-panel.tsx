import { Checks, Group, Select } from "./differential";
import type { Option } from "./differential-scoring";
import {
  acpSelects, actionKey, actionStatusOptions, activeDeprescribeTargets, bpsdCauseItems, bpsdDomains, bpsdDrugOptions, bpsdKey,
  bpsdNonpharmItems, careActions, deprescribeOptions, egfrInvalid, giOptions, goalItems, hrInvalid, reassessItems,
  treatmentFlags, weightOptions, yesNo,
  type TreatmentContext, type TreatmentState,
} from "./treatment-data";
import { bpsdDrugClasses, bpsdDrugHint, bpsdSources, evidenceReview, evidenceReviewedAt } from "./treatment-evidence";

type Props = { value: TreatmentState; onChange: (id: string, value: string) => void; context: TreatmentContext };

function Buttons({ id, options, value, onChange, label }: { id: string; options: Option[]; value: TreatmentState; onChange: Props["onChange"]; label?: string }) {
  return (
    <div className="ddx-radio-row" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} aria-pressed={value[id] === o.value} className={value[id] === o.value ? "selected" : ""}
          onClick={() => onChange(id, value[id] === o.value ? "" : o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function TreatmentPanel({ value, onChange, context }: Props) {
  const h = context.history;
  const onCholinesterase = h["med-cholinesterase"] === "1";
  const targets = activeDeprescribeTargets(h);
  const domains = bpsdDomains(context.fn);
  const actions = careActions(context);
  const flags = treatmentFlags(value, context);
  const pendingDp = targets.filter((t) => !value[`tx-dp-${t.id}`]).length;
  const pendingActions = actions.filter((a) => !value[actionKey(a.id)]).length;
  const goalCount = goalItems.filter((g) => value[g.id] === "1").length;

  return (
    <div className="ddx">
      <Group title="치료 목표와 추적 계획" meta={value["tx-next-date"] ? `다음 방문 ${value["tx-next-date"]}` : goalCount ? `목표 ${goalCount}개` : undefined}>
        <p className="ddx-lead help">이번 방문의 치료 목표와 다음 방문에서 다시 볼 항목을 정합니다.</p>
        <h4>치료 목표</h4>
        <Checks items={goalItems} value={value} onChange={onChange} />
        <div className="ddx-labs">
          <label>다음 방문 예정일<input type="date" value={value["tx-next-date"] ?? ""} onChange={(e) => onChange("tx-next-date", e.target.value)} /></label>
        </div>
        <h4>다음 방문에서 재평가</h4>
        <Checks items={reassessItems} value={value} onChange={onChange} />
        <label className="ddx-note">메모<textarea value={value["tx-notes"] ?? ""} onChange={(e) => onChange("tx-notes", e.target.value)} placeholder="치료 방향, 환자·보호자와 합의한 내용" /></label>
      </Group>

      <Group title="약물 점검" meta={pendingDp ? `결정 대기 ${pendingDp}개` : targets.length ? `${targets.length}개 결정함` : undefined}>
        <h4>치매 약물 모니터링</h4>
        {onCholinesterase ? (
          <div className="ddx-labs">
            <label>맥박 (회/분)
              <input type="number" inputMode="numeric" min="20" max="220" value={value["tx-hr"] ?? ""} aria-invalid={hrInvalid(value)} onChange={(e) => onChange("tx-hr", e.target.value)} placeholder="예: 68" />
              {hrInvalid(value) && <small className="field-error" role="alert">20–220 사이의 정수를 입력하세요.</small>}
            </label>
            <fieldset className="ddx-radio"><legend>실신·어지럼</legend><Buttons id="tx-syncope" options={yesNo} value={value} onChange={onChange} label="실신·어지럼" /></fieldset>
            <label>최근 체중 변화
              <select value={value["tx-weight"] ?? ""} onChange={(e) => onChange("tx-weight", e.target.value)}>{weightOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>위장관 부작용 (구역·설사·식욕 저하)
              <select value={value["tx-gi"] ?? ""} onChange={(e) => onChange("tx-gi", e.target.value)}>{giOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </label>
            <label>eGFR<small>메만틴 사용 시</small>
              <input type="number" inputMode="decimal" min="0" max="200" value={value["tx-egfr"] ?? ""} aria-invalid={egfrInvalid(value)} onChange={(e) => onChange("tx-egfr", e.target.value)} placeholder="mL/min/1.73m²" />
              {egfrInvalid(value) && <small className="field-error" role="alert">0–200 사이의 값을 입력하세요.</small>}
            </label>
          </div>
        ) : (
          <p className="ddx-lead">병력의 주의 약물에서 &lsquo;현재 치매 약물 복용 중&rsquo;을 체크하면 맥박·체중·부작용 항목이 표시됩니다.</p>
        )}
        <h4>약물 정리 <span>병력에서 체크한 주의 약물</span></h4>
        {targets.length ? (
          <div className="tx-list">
            {targets.map((t) => (
              <div key={t.id} className={value[`tx-dp-${t.id}`] ? "tx-row" : "tx-row pending"}>
                <div><strong>{t.label}</strong><small>{t.hint}</small></div>
                <Buttons id={`tx-dp-${t.id}`} options={deprescribeOptions} value={value} onChange={onChange} label={`${t.label} 결정`} />
                <input type="text" aria-label={`${t.label} 사유·대체`} value={value[`tx-dp-${t.id}-note`] ?? ""} onChange={(e) => onChange(`tx-dp-${t.id}-note`, e.target.value)} placeholder="사유·대체 약·감량 계획" />
              </div>
            ))}
          </div>
        ) : (
          <p className="ddx-lead">병력에 체크된 주의 약물(항콜린제, 벤조디아제핀, 오피오이드, 항정신병약)이 없습니다.</p>
        )}
      </Group>

      <Group title="행동·심리증상 관리 계획" meta={domains.length ? `${domains.length}개 증상` : undefined}>
        <p className="ddx-lead">순서: <b>유발 요인 확인 → 비약물 중재 → 필요하면 약물 → 재평가</b>. 보호자 고통이 큰 증상부터 표시합니다.</p>
        <details className="bpsd-drugs">
          <summary><strong>행동·심리증상 약물 참고</strong><span>{evidenceReview} · {evidenceReviewedAt}</span></summary>
          <div className="bpsd-drug-list">
            {bpsdDrugClasses.map((c) => (
              <article key={c.id}>
                <h5>{c.name}</h5>
                <p><b>사용</b>{c.use}</p>
                <p><b>국내 허가</b>{c.approval}</p>
                <p className="caution"><b>주의</b>{c.caution}</p>
              </article>
            ))}
          </div>
          <small>약물 선택이나 용량 권고가 아닙니다. 허가 범위 밖 사용은 비급여 또는 허가초과 사용 절차가 필요합니다.</small>
          <div className="source-links">{bpsdSources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>)}</div>
        </details>
        {domains.length ? domains.map((d) => (
          <article key={d.id} className="tx-card">
            <header><strong>{d.label}</strong><span>중증도 {d.severity}{d.distress !== null ? ` · 보호자 고통 ${d.distress}` : ""}</span></header>
            <h4>확인한 유발 요인</h4>
            <Checks items={bpsdCauseItems(d.id)} value={value} onChange={onChange} />
            <h4>비약물 중재</h4>
            <Checks items={bpsdNonpharmItems(d.id)} value={value} onChange={onChange} />
            {(() => {
              const hint = bpsdDrugHint(d.id);
              if (!hint.classes.length && !hint.note) return null;
              return (
                <p className="bpsd-drug-hint"><b>약물 참고</b>
                  {hint.classes.length > 0 && `${hint.classes.map((c) => (c.id === "benzo" || c.id === "valproate" ? `${c.name}(권고하지 않음)` : c.name)).join(", ")}. 근거·허가·주의는 위 '행동·심리증상 약물 참고'에서 확인하세요. `}{hint.note ?? ""}
                </p>
              );
            })()}
            <div className="tx-card-foot">
              <fieldset className="ddx-radio"><legend>약물</legend><Buttons id={bpsdKey(d.id, "drug")} options={bpsdDrugOptions} value={value} onChange={onChange} label={`${d.label} 약물`} /></fieldset>
              <label>재평가 예정일<input type="date" value={value[bpsdKey(d.id, "review")] ?? ""} onChange={(e) => onChange(bpsdKey(d.id, "review"), e.target.value)} /></label>
            </div>
          </article>
        )) : (
          <p className="ddx-lead help">기능·행동 섹션의 신경정신증상(NPI-Q)에서 증상을 표시하면 증상별 계획 카드가 생깁니다.</p>
        )}
      </Group>

      <Group title="돌봄·안전·제도 연계" meta={actions.length ? (pendingActions ? `할 일 ${pendingActions}개 미정` : `할 일 ${actions.length}개 정리됨`) : undefined}>
        <p className="ddx-lead help">병력의 안전 항목, Global CDR, Barthel, 보호자 부담에서 할 일을 만듭니다. 각 항목의 진행 상태를 고르세요. 지원 기준은 지자체·공단 안내로 확인하세요.</p>
        {actions.length ? (
          <div className="tx-list">
            {actions.map((a) => (
              <div key={a.id} className={`tx-row${value[actionKey(a.id)] ? "" : " pending"}${a.urgent ? " urgent" : ""}`}>
                <div><strong>{a.text}</strong><small>근거: {a.reason}</small></div>
                <Buttons id={actionKey(a.id)} options={actionStatusOptions} value={value} onChange={onChange} label={`${a.text} 상태`} />
              </div>
            ))}
          </div>
        ) : (
          <p className="ddx-lead">아직 만들어진 할 일이 없습니다. CDR 평가, 병력의 안전 항목, 보호자 부담을 입력하면 표시됩니다.</p>
        )}
        <label className="ddx-note">비고<textarea value={value["tx-care-notes"] ?? ""} onChange={(e) => onChange("tx-care-notes", e.target.value)} placeholder="연계 기관, 담당자, 안내한 내용" /></label>
      </Group>

      <Group title="사전돌봄계획" meta={value["acp-advance"] ? `연명의료 의향서 ${value["acp-advance"]}` : undefined}>
        <p className="ddx-lead">의사결정능력이 유지될 때 미리 논의하는 것이 좋습니다. 대리 의사결정자, 연명의료에 대한 뜻, 선호하는 돌봄 장소를 기록합니다.</p>
        <div className="ddx-labs">
          {acpSelects.map((f) => <Select key={f.id} field={f} value={value} onChange={onChange} />)}
        </div>
        <label className="ddx-note">논의 내용<textarea value={value["acp-notes"] ?? ""} onChange={(e) => onChange("acp-notes", e.target.value)} placeholder="환자의 가치관, 가족 의견, 다음 논의 계획" /></label>
      </Group>

      {flags.length > 0 && (
        <section className="ddx-summary" aria-live="polite">
          <strong>치료 계획 확인 사항</strong>
          <ul>{flags.map((f) => <li key={f.text} className={`ddx-flag ${f.level}`}>{f.text}</li>)}</ul>
          <small>약물 선택이나 용량 권고가 아닙니다. 기준값은 기관 기준과 최신 허가사항으로 확인하세요.</small>
        </section>
      )}
    </div>
  );
}
