"use client";

import {
  certaintyLabel, diagnosisName, effectiveEtiology, etiologies, etiologyCandidates, usable,
  concernSources, criterionA, criterionB, criterionC, criterionD, domainResults, levelLabel, ncdDetermination, severityOptions, suggestB, suggestSeverity,
  type Criterion, type NcdContext, type NcdState,
} from "./ncd-data";

type Props = { value: NcdState; onChange: (id: string, value: string) => void; ctx: NcdContext };

const statusMark = { met: "✓", unmet: "✕", unknown: "?" } as const;

function Choice({ id, value, onChange, options, suggested }: { id: string; value: NcdState; onChange: Props["onChange"]; options: { value: string; label: string }[]; suggested?: string | null }) {
  const current = value[id] ?? "";
  return (
    <div className="ncd-choice" role="group">
      {options.map((o) => {
        const pressed = current === o.value || (!current && suggested === o.value);
        return (
          <button type="button" key={o.value} aria-pressed={pressed} className={!current && suggested === o.value ? "suggested" : undefined}
            onClick={() => onChange(id, current === o.value ? "" : o.value)}>
            {o.label}{!current && suggested === o.value && <small>제안</small>}
          </button>
        );
      })}
    </div>
  );
}

function Head({ letter, title, c }: { letter: string; title: string; c: Criterion }) {
  return (
    <div className="ncd-crit-head">
      <span className={`ncd-mark ${c.status}`} aria-label={c.status === "met" ? "충족" : c.status === "unmet" ? "미충족" : "미확인"}>{statusMark[c.status]}</span>
      <strong>{letter}. {title}</strong>
    </div>
  );
}

export function NcdPanel({ value, onChange, ctx }: Props) {
  const doms = domainResults(value, ctx);
  const a = criterionA(value, ctx), b = criterionB(value, ctx), c = criterionC(value, ctx), d = criterionD(value, ctx);
  const det = ncdDetermination(value, ctx);
  const bSug = suggestB(ctx);
  const sevSug = suggestSeverity(ctx);
  const finalKind = value["final"] || (det.kind === "major" || det.kind === "mild" ? det.kind : "");
  const showSeverity = finalKind === "major" || det.kind === "conflict";
  const cands = etiologyCandidates(value, ctx);
  const etio = effectiveEtiology(value, ctx);
  const etioDef = etio ? etiologies.find((e) => e.key === etio.key) : null;
  const topSuggestion = cands.filter(usable)[0]?.key ?? null;
  const sevValue = (value["severity"] || sevSug) as string | null;
  const sevLabel = finalKind === "major" && sevValue ? severityOptions.find((o) => o.value === sevValue)?.label ?? "" : "";
  const fullName = diagnosisName(finalKind, etio, sevLabel);
  const familyHint = ctx.history["fh-early"] === "1";

  return (
    <div className="ncd">
      <div className={`ncd-verdict ${det.kind}`} aria-live="polite">
        <div>
          <small>자동 판정 (제안)</small>
          <strong>{det.label}{det.kind === "major" && det.severity ? `, ${severityOptions.find((o) => o.value === det.severity)?.label}` : ""}</strong>
          {det.detail && <p>{det.detail}</p>}
          {fullName && <p className="ncd-fullname">진단명: {fullName}</p>}
        </div>
        <ul className="ncd-verdict-marks" aria-label="기준 충족 여부">
          {([["A", a], ["B", b], ["C", c], ["D", d]] as const).map(([l, x]) => <li key={l} className={x.status}>{l} {statusMark[x.status]}</li>)}
        </ul>
      </div>

      <section className="ncd-crit">
        <Head letter="A" title="인지 저하" c={a} />
        <p className="ncd-lead help">한 개 이상 인지 영역에서 이전 수준보다 저하. 누군가의 우려와 객관적 검사 저하가 모두 필요합니다. z ≤ −2는 주요 수준, −2 &lt; z ≤ −1은 경도 수준으로 봅니다.</p>
        <div className="ncd-concern" role="group" aria-label="인지 저하에 대한 우려">
          <span>우려 제기</span>
          {concernSources.map((s) => (
            <label key={s.id}><input type="checkbox" checked={value[s.id] === "1"} onChange={(e) => onChange(s.id, e.target.checked ? "1" : "")} />{s.label}</label>
          ))}
        </div>
        {ctx.ceradSkipped && <p className="ncd-warn">CERAD를 시행하지 않아 영역별 판정을 직접 고르세요.</p>}
        <div className="ncd-domains">
          {doms.map((dm) => (
            <div key={dm.key} className={`ncd-domain ${dm.level ?? "unrated"}`}>
              <div className="ncd-domain-name">
                <strong>{dm.label}</strong>
                <small>{dm.worst ? `최저 ${dm.worst.label} z ${dm.worst.z.toFixed(2)} → ${levelLabel[dm.auto!]}` : dm.key === "social" ? "검사 없음 · 병력·관찰로 판단" : ctx.ceradSkipped ? "CERAD 미시행" : "z점수 미입력"}</small>
              </div>
              <Choice id={`dom-${dm.key}`} value={value} onChange={onChange} suggested={dm.auto}
                options={[{ value: "major", label: "주요" }, { value: "mild", label: "경도" }, { value: "none", label: "없음" }]} />
            </div>
          ))}
        </div>
      </section>

      <section className="ncd-crit">
        <Head letter="B" title="일상생활 독립성" c={b} />
        <p className="ncd-lead help">독립성이 저해되면 주요, 독립적이지만 더 많은 노력·보상전략이 필요하면 경도입니다.{bSug.reasons.length ? ` 근거: ${bSug.reasons.join(", ")} (K-IADL 0.43 이상 또는 CDR 사회활동·집안생활 1 이상이면 저해로 제안)` : " K-IADL이나 CDR 사회활동·집안생활을 입력하면 제안이 표시됩니다."}</p>
        <Choice id="b" value={value} onChange={onChange} suggested={bSug.value}
          options={[{ value: "interferes", label: "독립성 저해 (주요)" }, { value: "independent", label: "독립성 유지 (경도)" }]} />
      </section>

      <section className="ncd-crit">
        <Head letter="C" title="섬망 배제" c={c} />
        {c.warn && <p className="ncd-warn">{c.warn}</p>}
        <Choice id="c" value={value} onChange={onChange}
          options={[{ value: "1", label: "섬망 상황에서만 나타나는 것이 아님" }, { value: "0", label: "섬망으로 설명됨" }]} />
      </section>

      <section className="ncd-crit">
        <Head letter="D" title="다른 정신질환 배제" c={d} />
        {d.warn && <p className="ncd-warn">{d.warn}</p>}
        <Choice id="d" value={value} onChange={onChange}
          options={[{ value: "1", label: "다른 정신질환으로 더 잘 설명되지 않음" }, { value: "0", label: "우울장애 등으로 더 잘 설명됨" }]} />
      </section>

      <section className="ncd-crit">
        <div className="ncd-crit-head"><strong>원인 아형</strong>{etio && <span className="ncd-etio-now">{etio.label}{etio.certainty ? ` · ${etio.certainty}` : ""}{etio.suggested ? " (제안)" : ""}</span>}</div>
        <p className="ncd-lead help">07 감별진단과 01a 병력에서 원인 후보를 찾아 확실성(probable·possible)과 함께 제안합니다. 직접 고르면 그 선택이 우선하고, 09 약제기준의 대상 질환도 함께 맞춰집니다.</p>
        {cands.length ? (
          <ul className="ncd-cands">
            {cands.map((c) => (
              <li key={c.key} className={etio?.key === c.key ? "current" : undefined}>
                <div>
                  <strong>{c.label}</strong>
                  {c.certainty ? <span className={`ncd-cert ${c.certainty}`}>{c.certainty}</span> : etiologies.find((e) => e.key === c.key)?.certainty && <span className="ncd-cert none">근거 부족</span>}
                  <small>{c.reasons.join(" · ")}</small>
                  {c.missing.length > 0 && <small className="ncd-missing">{c.missing.join(" · ")}</small>}
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="ncd-empty">07 감별진단이나 병력에서 원인 후보가 아직 없습니다. 직접 고를 수 있습니다.</p>}
        <div className="ncd-sub"><span>주 원인</span>
          <Choice id="etiology" value={value} onChange={onChange} suggested={topSuggestion}
            options={[...etiologies.map((e) => ({ value: e.key, label: e.label })), { value: "undetermined", label: "원인 미정" }]} />
        </div>
        {etioDef?.certainty && (
          <div className="ncd-sub"><span>확실성</span>
            <Choice id="certainty" value={value} onChange={onChange} suggested={cands.find((c) => c.key === etio?.key)?.certainty ?? null}
              options={(["probable", "possible"] as const).map((v) => ({ value: v, label: certaintyLabel[v] }))} />
          </div>
        )}
        {etio && (
          <div className="ncd-sub"><span>동반 원인 <small>2개 이상이면 다중 원인으로 표기</small></span>
            <div className="ncd-concern">
              {etiologies.filter((e) => e.key !== etio.key).map((e) => (
                <label key={e.key}><input type="checkbox" checked={etio.others.includes(e.label)} onChange={(ev) => {
                  // First manual tick freezes the auto co-etiologies into explicit choices.
                  if (!etiologies.some((x) => value[`etio2-${x.key}`] === "1") && !value["etiology"]) {
                    etiologies.forEach((x) => { if (x.key !== etio.key && etio.others.includes(x.label) && x.key !== e.key) onChange(`etio2-${x.key}`, "1"); });
                  }
                  onChange(`etio2-${e.key}`, ev.target.checked ? "1" : "");
                }} />{e.label}</label>
              ))}
            </div>
          </div>
        )}
        <label className="ncd-genetic"><input type="checkbox" checked={value["genetic"] === "1"} onChange={(e) => onChange("genetic", e.target.checked ? "1" : "")} />원인 유전자 변이 근거 있음 (가족력 또는 유전자 검사)
          {familyHint && <small>병력에 ‘1차 친족 중 65세 미만 발병’이 있습니다. 유전자 검사나 가계로 확인되면 체크하세요.</small>}
        </label>
      </section>

      <section className="ncd-crit ncd-final">
        <div className="ncd-crit-head"><strong>최종 진단</strong></div>
        <p className="ncd-lead help">자동 판정과 다르게 진단하려면 직접 고르세요. 고르지 않으면 자동 판정이 결과에 들어갑니다.</p>
        <Choice id="final" value={value} onChange={onChange} suggested={det.kind === "major" || det.kind === "mild" ? det.kind : null}
          options={[{ value: "major", label: "주요 신경인지장애" }, { value: "mild", label: "경도 신경인지장애" }, { value: "none", label: "해당 없음" }]} />
        {showSeverity && (
          <div className="ncd-severity">
            <span>중증도</span>
            <Choice id="severity" value={value} onChange={onChange} suggested={sevSug}
              options={severityOptions.map((o) => ({ value: o.value, label: `${o.label} · ${o.desc}` }))} />
            {sevSug && <small>Global CDR {ctx.cdr.global} 기준 제안</small>}
          </div>
        )}
        <label className="note">진단 소견<textarea value={value["notes"] ?? ""} onChange={(e) => onChange("notes", e.target.value)} placeholder="판정 근거, 자동 판정과 다르게 진단한 이유, 추가로 확인할 점" /></label>
        <label className="ncd-confirm"><input type="checkbox" checked={value["confirmed"] === "1"} onChange={(e) => onChange("confirmed", e.target.checked ? "1" : "")} />임상의가 진단을 확정함 <small>체크하지 않으면 결과에 ‘자동 제안 · 확정 전’으로 표시됩니다.</small></label>
      </section>
      <small className="ncd-disclaimer">DSM-5-TR 기준을 요약해 정리한 참고 도구입니다. 판정과 원인 아형은 임상의가 확인하는 제안이며, 행동·심리증상 명시자는 아직 포함하지 않습니다.</small>
    </div>
  );
}
