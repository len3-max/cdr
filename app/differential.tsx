import type { ReactNode } from "react";
import {
  biomarkerSelects, DDX_NOTES_PICK, ddxFlags, ddxPicks, depressionItems, dlbCore, dlbSupportive, fourAtItems, fourAtScore, ftdItems,
  hachinskiAnswered, hachinskiItems, hachinskiScore, imagingChecks, imagingSelects, labItems, labOptions,
  nphItems, ppaRoot, ppaVariants, redFlagItems, redFlagStatus,
  type CheckItem, type DdxState, type DepressionInput,
} from "./differential-scoring";

type Props = { value: DdxState; onChange: (id: string, value: string) => void; depression?: DepressionInput; age?: number | null };

// Bulk actions for a list of findings: mark every unanswered item as absent,
// or clear the list back to unanswered.
export function BulkBar({ ids, value, onChange, noneValue = "0" }: { ids: readonly string[]; value: Record<string, string>; onChange: (id: string, value: string) => void; noneValue?: string }) {
  const unanswered = ids.filter((id) => !value[id]);
  const answered = ids.length - unanswered.length;
  return (
    <div className="bulk-bar">
      <span>{answered}/{ids.length} 확인</span>
      <button type="button" disabled={!unanswered.length} onClick={() => unanswered.forEach((id) => onChange(id, noneValue))}>나머지 모두 없음</button>
      <button type="button" disabled={!answered} onClick={() => ids.forEach((id) => value[id] && onChange(id, ""))}>지우기</button>
    </div>
  );
}

// tri: 있음("1") / 없음("0") / 미확인(""). Pressing the active button again clears it back to 미확인.
export function Checks({ items, value, onChange, tri }: { items: readonly CheckItem[]; value: DdxState; onChange: Props["onChange"]; tri?: boolean }) {
  if (tri) return (
    <div className="ddx-checks">
      {items.length > 1 && <BulkBar ids={items.map((i) => i.id)} value={value} onChange={onChange} />}
      {items.map((item) => {
        const v = value[item.id] ?? "";
        const set = (next: "1" | "0") => onChange(item.id, v === next ? "" : next);
        return (
          <div key={item.id} className={`ddx-tri${v === "1" ? " present" : v === "0" ? " absent" : ""}`} role="group" aria-label={item.label}>
            <span>{item.label}{item.points !== undefined && <b className="ddx-points">{item.points}</b>}{item.hint && <small>{item.hint}</small>}</span>
            <div className="ddx-tri-buttons">
              <button type="button" aria-pressed={v === "1"} className="yes" onClick={() => set("1")}>있음</button>
              <button type="button" aria-pressed={v === "0"} className="no" onClick={() => set("0")}>없음</button>
            </div>
          </div>
        );
      })}
    </div>
  );
  return (
    <div className="ddx-checks">
      {items.map((item) => (
        <label key={item.id} className={value[item.id] === "1" ? "ddx-check checked" : "ddx-check"}>
          <input type="checkbox" checked={value[item.id] === "1"} onChange={(e) => onChange(item.id, e.target.checked ? "1" : "")} />
          <span>{item.label}{item.points !== undefined && <b className="ddx-points">{item.points}</b>}{item.hint && <small>{item.hint}</small>}</span>
        </label>
      ))}
    </div>
  );
}

export function Group({ title, meta, children, open }: { title: string; meta?: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="ddx-group" open={open}>
      <summary><strong>{title}</strong>{meta && <span>{meta}</span>}</summary>
      <div className="ddx-group-body">{children}</div>
    </details>
  );
}

export function Select({ field, value, onChange }: { field: { id: string; label: string; hint?: string; options: { value: string; label: string }[] }; value: Record<string, string>; onChange: Props["onChange"] }) {
  return (
    <label>{field.label}{field.hint && <small>{field.hint}</small>}
      <select value={value[field.id] ?? ""} onChange={(e) => onChange(field.id, e.target.value)}>
        {field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function DeliriumScreening({ value, onChange }: Pick<Props, "value" | "onChange">) {
  const at = fourAtScore(value);

  return (
    <div className="ddx">
      <Group title="4AT 문항" meta={at ? `${at.score}점${at.complete ? "" : " (진행 중)"}` : "미평가"}>
        <p className="ddx-lead">섬망이 있으면 CDR·GDS가 실제보다 심하게 평가됩니다. 중등도 평가 전에 시행하세요. ≥4 섬망 가능성 · 1–3 인지장애 가능성 · 0 가능성 낮음</p>
        <div className="bulk-bar">
          <span>{fourAtItems.filter((i) => value[i.id]).length}/{fourAtItems.length} 확인</span>
          <button type="button" onClick={() => fourAtItems.forEach((i) => onChange(i.id, "0"))}>모두 정상 (0점)</button>
          <button type="button" disabled={!fourAtItems.some((i) => value[i.id])} onClick={() => fourAtItems.forEach((i) => value[i.id] && onChange(i.id, ""))}>지우기</button>
        </div>
        <div className="ddx-fourat">
          {fourAtItems.map((item) => (
            <fieldset key={item.id} className="ddx-radio">
              <legend>{item.label}<small>{item.hint}</small></legend>
              <div>
                {item.options.map((o) => (
                  <button type="button" key={o.value} aria-pressed={value[item.id] === o.value} className={value[item.id] === o.value ? "selected" : ""}
                    onClick={() => onChange(item.id, value[item.id] === o.value ? "" : o.value)}>{o.label}</button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Group>
    </div>
  );
}

function RedFlags({ value, onChange, age }: Pick<Props, "value" | "onChange" | "age">) {
  const rf = redFlagStatus(value);
  const meta = rf.present.length ? `있음 ${rf.present.length}` : rf.absent.length === redFlagItems.length ? "모두 없음" : `${redFlagItems.length - rf.unchecked} / ${redFlagItems.length} 확인`;
  return (
    <details className={`ddx-group ddx-redflags${rf.present.length ? " alert" : ""}`} open>
      <summary><strong>레드플래그 · 비전형 경과</strong><span>{meta}</span></summary>
      <div className="ddx-group-body">
        <p className="ddx-lead">하나라도 있으면 전형적인 퇴행성 치매로 단정하기 전에 의학적·가역적 원인과 빠른진행성 치매를 먼저 배제합니다. 확인한 항목은 있음/없음을 모두 표시하세요.{age !== null && age !== undefined && age < 65 ? ` 평가정보 나이 ${age}세: 65세 이전 발병 여부를 확인하세요.` : ""}</p>
        <Checks items={redFlagItems} value={value} onChange={onChange} tri />
      </div>
    </details>
  );
}

export function DifferentialDiagnosis({ value, onChange, depression, age, briefCopy = false }: Props & { briefCopy?: boolean }) {
  const count = (items: readonly CheckItem[]) => items.filter((i) => value[i.id] === "1").length;
  const flags = ddxFlags(value, depression, age);
  // Lines the examiner picked for the brief copy; stale picks are dropped from view.
  const pickKeys = [...flags.map((f) => f.text), ...(value["ddx-notes"]?.trim() ? [DDX_NOTES_PICK] : [])];
  const picks = ddxPicks(value).filter((p) => pickKeys.includes(p));
  const setPicks = (next: string[]) => onChange("ddx-picks", next.length ? JSON.stringify(next) : "");
  const togglePick = (key: string) => setPicks(picks.includes(key) ? picks.filter((p) => p !== key) : [...picks, key]);
  const allPicked = pickKeys.length > 0 && pickKeys.every((k) => picks.includes(k));
  const pickButton = (pickKey: string, label: string) => briefCopy ? (
    <button type="button" className={`ddx-pick${picks.includes(pickKey) ? " on" : ""}`} aria-pressed={picks.includes(pickKey)} aria-label={`${label} 결과 복사에 ${picks.includes(pickKey) ? "포함됨" : "추가"}`} onClick={() => togglePick(pickKey)}>
      {picks.includes(pickKey) ? "✓ 포함됨" : "+ 추가"}
    </button>
  ) : null;

  return (
    <div className="ddx">
      <RedFlags value={value} onChange={onChange} age={age} />
      <Group title="루이체 치매 (DLB)" meta={`핵심 ${count(dlbCore)} / 4`}>
        <p className="ddx-lead">McKeith 2017 · 핵심 특징 2개 이상, 또는 1개 + 지표 바이오마커(DAT·MIBG·수면다원검사, 아래 영상 항목) 1개 이상 → probable</p>
        <h4>핵심 특징</h4>
        <Checks items={dlbCore} value={value} onChange={onChange} tri />
        <h4>지지 특징</h4>
        <Checks items={dlbSupportive} value={value} onChange={onChange} tri />
      </Group>

      <Group title="행동변이형 전두측두치매 (bvFTD)" meta={`${count(ftdItems)} / 6`}>
        <p className="ddx-lead">Rascovsky 2011 · 6개 중 3개 이상 → possible. &quot;초기&quot;는 대개 증상 시작 후 3년 이내를 뜻합니다.</p>
        <Checks items={ftdItems} value={value} onChange={onChange} tri />
      </Group>

      <Group title="원발진행실어증 (PPA)" meta={value[ppaRoot.id] === "1" ? "기본 조건 충족" : undefined}>
        <p className="ddx-lead">Gorno-Tempini 2011 · 기본 조건을 먼저 확인한 뒤 아형별 핵심 특징을 체크합니다.</p>
        <Checks items={[ppaRoot]} value={value} onChange={onChange} tri />
        {value[ppaRoot.id] === "1" && ppaVariants.map((v) => (
          <div key={v.key} className="ddx-subgroup">
            <h4>{v.title} <span>{v.rule}</span></h4>
            <Checks items={v.items} value={value} onChange={onChange} tri />
          </div>
        ))}
      </Group>

      <Group title="혈관성 치매 · Hachinski 허혈점수" meta={hachinskiAnswered(value) ? `${hachinskiScore(value)}점` : undefined}>
        <p className="ddx-lead">≤4 퇴행성 시사 · 5–6 경계(혼합형 고려) · ≥7 혈관성 시사. 숫자는 항목별 배점입니다.</p>
        <Checks items={hachinskiItems} value={value} onChange={onChange} tri />
      </Group>

      <Group title="정상압수두증 (NPH)" meta={`${count(nphItems)} / 3`}>
        <p className="ddx-lead">보행장애가 먼저 나타나는 경우가 많습니다. 영상의 뇌실 확장과 함께 판단하세요.</p>
        <Checks items={nphItems} value={value} onChange={onChange} tri />
      </Group>

      <Group title="우울에 의한 인지저하 감별" meta={`${count(depressionItems)} / 6`}>
        <p className="ddx-lead">평가정보의 노인우울척도 점수도 함께 반영합니다 (참고 cut-off: S-GDS ≥8, GDS-K ≥18).{depression?.score !== null && depression?.score !== undefined && depression.scale ? ` 현재 ${depression.scale} ${depression.score}점.` : ""}</p>
        <Checks items={depressionItems} value={value} onChange={onChange} tri />
      </Group>

      <Group title="가역적 원인 검사" meta={`${labItems.filter((l) => value[l.id] === "normal" || value[l.id] === "abnormal").length} / ${labItems.length} 확인`}>
        <div className="ddx-labs">
          {labItems.map((l) => (
            <label key={l.id} className={value[l.id] === "abnormal" ? "abnormal" : undefined}>{l.label}
              <select value={value[l.id] ?? ""} onChange={(e) => onChange(l.id, e.target.value)}>
                {labOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          ))}
        </div>
        <label className="ddx-note">비고<textarea value={value["lab-notes"] ?? ""} onChange={(e) => onChange("lab-notes", e.target.value)} placeholder="이상 수치, HIV 등 추가 검사, 복용약(항콜린제·벤조디아제핀) 확인 내용" /></label>
      </Group>

      <Group title="영상 · 바이오마커">
        <div className="ddx-labs">
          <label>검사 종류
            <select value={value["img-modality"] ?? ""} onChange={(e) => onChange("img-modality", e.target.value)}>
              <option value="">미입력</option><option value="MRI">MRI</option><option value="CT">CT</option><option value="미시행">미시행</option>
            </select>
          </label>
          <label>검사일<input type="date" value={value["img-date"] ?? ""} onChange={(e) => onChange("img-date", e.target.value)} /></label>
          {imagingSelects.map((i) => (
            <label key={i.id}>{i.label}<small>{i.hint}</small>
              <select value={value[i.id] ?? ""} onChange={(e) => onChange(i.id, e.target.value)}>
                {i.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          ))}
        </div>
        <p className="ddx-lead">MTA 이상 기준: 75세 미만 ≥2, 75세 이상 ≥3{age !== null && age !== undefined ? ` · 현재 ${age}세 → ≥${age < 75 ? 2 : 3}` : " · 평가정보에 나이를 입력하면 자동 판정"}</p>
        <Checks items={imagingChecks} value={value} onChange={onChange} tri />
        <h4>바이오마커</h4>
        <div className="ddx-labs">
          {biomarkerSelects.map((b) => (
            <label key={b.id}>{b.label}
              <select value={value[b.id] ?? ""} onChange={(e) => onChange(b.id, e.target.value)}>
                {b.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          ))}
        </div>
        <label className="ddx-note">영상 소견<textarea value={value["img-notes"] ?? ""} onChange={(e) => onChange("img-notes", e.target.value)} placeholder="FDG-PET 저대사 양상, 판독 요약 등" /></label>
      </Group>

      <section className="ddx-summary" aria-live="polite">
        <div className="ddx-summary-head">
          <strong>감별 요약</strong>
          {pickKeys.length > 0 && (briefCopy ? (
            <span className="ddx-pick-tools">
              <small>{picks.length}/{pickKeys.length} 결과에 포함</small>
              <button type="button" className="ddx-pick" onClick={() => setPicks(allPicked ? [] : pickKeys)}>{allPicked ? "모두 빼기" : "모두 추가"}</button>
            </span>
          ) : <small className="ddx-pick-note">전체 포함 중 · 간단 복사를 켜면 골라서 넣을 수 있습니다</small>)}
        </div>
        {flags.length ? (
          <ul>{flags.map((f) => <li key={f.text} className={`ddx-flag ${f.level}${briefCopy ? " pickable" : ""}`}><span>{f.text}</span>{pickButton(f.text, f.text)}</li>)}</ul>
        ) : <p>항목을 체크하면 해당하는 진단 기준과 추가 확인이 필요한 사항이 여기에 정리됩니다.</p>}
        {briefCopy && value["ddx-notes"]?.trim() && (
          <div className="ddx-pick-notes"><span>아래 ‘감별 소견’ 메모</span>{pickButton(DDX_NOTES_PICK, "감별 소견 메모")}</div>
        )}
        <small>기준 충족 여부를 정리한 참고 정보이며 진단이 아닙니다. 병력, 신경학적 진찰, 검사 결과를 종합해 판단하세요.</small>
      </section>
      <label className="note">감별 소견<textarea value={value["ddx-notes"] ?? ""} onChange={(e) => onChange("ddx-notes", e.target.value)} placeholder="가장 가능성 높은 원인과 근거, 배제한 진단, 추가로 필요한 검사를 기록하세요." /></label>
    </div>
  );
}
