import type { MedicationDx } from "./medication-scoring";
import { antiAmyloidDrugs, antiAmyloidHint, diseaseEvidence, evidenceReview, evidenceReviewedAt, type Mark } from "./treatment-evidence";

type Props = { dx: MedicationDx; globalCdr: number | null; mmse: number | null; includeInResult: boolean; onIncludeChange: (on: boolean) => void };

const markClass = (m: Mark) => (m === "있음" || m === "점수 기준 충족 시" ? "yes" : m === "없음" ? "no" : "check");

export function TreatmentEvidence({ dx, globalCdr, mmse, includeInResult, onIncludeChange }: Props) {
  const d = diseaseEvidence[dx];
  const hint = antiAmyloidHint(dx, globalCdr, mmse);
  return (
    <div className="evidence">
      <div className="evidence-head">
        <div>
          <h3>치료약제 근거 참고 · {d.title}</h3>
          <p>급여와 별개로 지침상 근거와 국내 허가 여부를 정리했습니다. 처방 권고가 아니며, 허가 범위 밖 사용은 비급여 또는 허가초과 사용 절차가 필요합니다.</p>
        </div>
        <span className={evidenceReview === "검토 전" ? "evidence-badge pending" : "evidence-badge"}>{evidenceReview} · {evidenceReviewedAt}</span>
      </div>
      <p className="evidence-lead">{d.lead}</p>
      <div className="evidence-table" role="table" aria-label={`${d.title} 치료약제 근거`}>
        <div className="evidence-row evidence-row-head" role="row">
          <span role="columnheader">약제</span><span role="columnheader">지침상 근거</span><span role="columnheader">국내 허가</span><span role="columnheader">급여</span>
        </div>
        {d.drugs.map((x) => (
          <div className="evidence-row" role="row" key={x.name}>
            <strong role="cell">{x.name}{x.note && <small>{x.note}</small>}</strong>
            <span role="cell">{x.evidence}</span>
            <span role="cell" className={`evidence-mark ${markClass(x.approval)}`}>{x.approval}</span>
            <span role="cell" className={`evidence-mark ${markClass(x.coverage)}`}>{x.coverage}</span>
          </div>
        ))}
      </div>
      {d.cautions.length > 0 && <ul className="evidence-cautions">{d.cautions.map((c) => <li key={c}>{c}</li>)}</ul>}

      <details className="evidence-amyloid" open={dx === ""}>
        <summary><strong>새 치료제: 항아밀로이드 항체</strong><span>알츠하이머병 초기 단계</span></summary>
        {hint && <p className={`evidence-hint ${hint.level}`}>{hint.text}</p>}
        <div className="evidence-amyloid-grid">
          {antiAmyloidDrugs.map((a) => (
            <article key={a.name}>
              <h4>{a.name}</h4>
              <p className="evidence-status">{a.status}</p>
              <dl>
                <dt>대상</dt><dd>{a.target}</dd>
                <dt>투여</dt><dd>{a.dosing}</dd>
                <dt>비용</dt><dd>{a.cost}</dd>
                <dt>안전성</dt><dd>{a.safety}</dd>
              </dl>
              <a href={a.source.url} target="_blank" rel="noopener noreferrer">{a.source.name} ↗<span className="sr-only"> (새 탭)</span></a>
            </article>
          ))}
        </div>
        <small>단계만 보고 띄우는 안내이며, 투여 대상 여부는 아밀로이드 검사·MRI·병용약을 포함해 판단합니다.</small>
      </details>

      <div className="evidence-foot">
        <label className="evidence-toggle"><input type="checkbox" checked={includeInResult} onChange={(e) => onIncludeChange(e.target.checked)} /> 결과 복사에 치료약제 근거 요약 포함</label>
        <div className="source-links">{d.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>)}</div>
      </div>
    </div>
  );
}
