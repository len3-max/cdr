import { formatPercentile } from "./cerad-percentile";
import { CeradExplanation } from "./cerad-explanations";

export const ceradTests = [
  { key: "ceradFluency", label: "J1 · 언어유창성 (동물)", additional: false },
  { key: "ceradNaming", label: "J2 · 보스턴 이름대기", additional: false },
  { key: "ceradMmse", label: "J3 · MMSE-KC", additional: false },
  { key: "ceradWordMemory", label: "J4 · 단어목록 기억", additional: false },
  { key: "ceradPraxis", label: "J5 · 구성행동", additional: false },
  { key: "ceradWordRecall", label: "J6 · 단어목록 회상", additional: false },
  { key: "ceradWordRecognition", label: "J7 · 단어목록 재인", additional: false },
  { key: "ceradPraxisRecall", label: "J8 · 구성회상", additional: false },
  { key: "ceradSupermarket", label: "언어유창성 · 가게 물건", additional: true },
  { key: "ceradTrailA", label: "길 만들기 · TMT-A", additional: true },
  { key: "ceradTrailB", label: "길 만들기 · TMT-B", additional: true },
  { key: "ceradStroopWord", label: "Stroop · 단어 읽기", additional: true },
  { key: "ceradStroopColor", label: "Stroop · 색상 읽기", additional: true },
] as const;

type Values = Record<(typeof ceradTests)[number]["key"], string>;

export function parseZScore(value: string): number | null {
  if (!value.trim()) return null;
  const score = Number(value);
  return Number.isFinite(score) ? score : null;
}

const scoreBands = [
  { maximum: -1.5, className: "cerad-label-red", label: "z ≤ −1.5" },
  { maximum: -1, className: "cerad-label-orange", label: "−1.5 < z ≤ −1" },
  { maximum: -0.5, className: "cerad-label-purple", label: "−1 < z ≤ −0.5" },
  { maximum: 0, className: "cerad-label-blue", label: "−0.5 < z ≤ 0" },
];

const chartMin = -3;
const chartMax = 1;
const chartTicks = [-3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1];
const chartPosition = (score: number) => ((score - chartMin) / (chartMax - chartMin)) * 100;

export function CeradProfile({ values }: { values: Values }) {
  const rows = ceradTests.map((test) => ({ ...test, score: parseZScore(values[test.key]) }));
  const count = rows.filter((row) => row.score !== null).length;
  const referencePosition = `${chartPosition(-1.5)}%`;
  return (
    <section className="cerad-profile" aria-label="CERAD z-score 막대그래프">
      <div className="cerad-profile-heading"><h3>인지기능 프로파일</h3><span>{count} / {rows.length} 입력</span></div>
      <p>0 = 규준 평균 · 왼쪽은 평균 미만, 오른쪽은 평균 이상 · 점선 = −1.5 · 빨간 막대 = −1.5 이하</p>
      {!count && <div className="cerad-empty" role="status">z-score를 입력하면 검사별 막대그래프가 표시됩니다.</div>}
      <div className="cerad-chart" role="list" aria-label="검사별 z-score">
        <div className="cerad-chart-axis" aria-hidden="true"><span>검사</span><div>{chartTicks.map((tick) => <span key={tick} className={Number.isInteger(tick) ? undefined : "cerad-minor-tick"} style={{ left: `${chartPosition(tick)}%` }}>{tick > 0 ? `+${tick}` : tick}</span>)}<span className="cerad-reference-label" style={{ left: referencePosition }}>−1.5</span></div><span className="cerad-result-heading"><span>z-score</span><span>백분위</span></span></div>
        {rows.map(({ key, label, score }) => {
          const band = score === null ? undefined : scoreBands.find(band => score <= band.maximum);
          const clipped = Math.max(chartMin, Math.min(chartMax, score ?? 0));
          const display = score === null ? "미입력" : `${score > 0 ? "+" : ""}${score.toFixed(2)}`;
          const percentile = score === null ? "—" : formatPercentile(score);
          return (
            <div key={key} role="listitem"><details className="cerad-chart-detail"><summary className="cerad-chart-row" aria-label={`${label}: ${display}${score === null ? "" : `, 백분위 ${percentile}`}. 검사 설명 펼치기 또는 접기`}>
              <span className={`cerad-chart-label${band ? ` ${band.className}` : ""}`} title={band ? `소검사 이름 색상: ${band.label}` : undefined}>{label}<span className="cerad-help-hint">검사 설명</span></span>
              <div className="cerad-chart-track" aria-hidden="true">
                <i className="cerad-zero-line" style={{ left: `${chartPosition(0)}%` }} />
                <i className="cerad-reference-line" style={{ left: referencePosition }} />
                {score !== null && <span className={`cerad-bar ${score <= -1.5 ? "low-score" : score < 0 ? "negative" : "positive"} ${score === 0 ? "zero" : ""}`} style={{ left: `${chartPosition(Math.min(0, clipped))}%`, width: `${Math.abs(chartPosition(clipped) - chartPosition(0))}%` }} />}
              </div>
              <span className="cerad-result-values"><span className={`cerad-chart-value ${score === null ? "missing" : ""}`}>{display}{score !== null && (score < chartMin || score > chartMax) ? "*" : ""}</span><span className="cerad-percentile">{percentile}</span></span>
              </summary><CeradExplanation testKey={key} /></details>
            </div>
          );
        })}
      </div>
      <p className="cerad-chart-note">백분위는 입력한 z-score를 표준정규분포로 환산한 추정치이며, 검사 규준표의 백분위와 다를 수 있습니다. 막대 표시 범위 −3~+1 · −2~0 구간을 확대하여 표시합니다. 범위를 벗어나면 막대 끝에서 제한하고 실제 수치에 *를 표시합니다. 미입력은 0점과 구분됩니다. 빨간 막대는 z-score −1.5 이하를 나타내며, 색상만으로 진단·중증도를 판정하지 않습니다.</p>
    </section>
  );
}
