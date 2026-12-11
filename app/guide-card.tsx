import { boundaryActive, type Guide } from "./guide-data";

/** Collapsible interview guide: grade boundaries, key points and common mistakes. Hidden with 설명 off. */
export function GuideCard({ guide, title = "판단 포인트 · 주의점", selected = null, scoreLabel = "" }: {
  guide: Guide; title?: string; selected?: number | null; scoreLabel?: string;
}) {
  const count = (guide.boundaries?.length ?? 0) + (guide.points?.length ?? 0) + guide.pitfalls.length;
  return (
    <details className="guide-card">
      <summary><strong>{title}</strong><span>{count}개 · 펼치기</span></summary>
      <div className="guide-body">
        {guide.boundaries && (
          <div className="guide-block">
            <b>등급 경계</b>
            <ul className="guide-bounds">
              {guide.boundaries.map((b) => (
                <li key={b.between.join("-")} className={boundaryActive(b, selected) ? "active" : undefined}>
                  <em>{scoreLabel}{b.between[0]} ↔ {b.between[1]}</em><span>{b.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {guide.points && (
          <div className="guide-block">
            <b>판단 포인트</b>
            <ul>{guide.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        )}
        <div className="guide-block warn">
          <b>자주 하는 실수</b>
          <ul>{guide.pitfalls.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      </div>
    </details>
  );
}

/** Cross-checks between entered values; shown only while something needs a second look. */
export function GuideHints({ hints }: { hints: { id: string; text: string }[] }) {
  if (!hints.length) return null;
  return (
    <div className="guide-hints" role="status">
      <b>입력 내용 확인 {hints.length}개</b>
      <ul>{hints.map((h) => <li key={h.id}>{h.text}</li>)}</ul>
    </div>
  );
}
