"use client";

import { useEffect, useId, useRef, useState } from "react";
import { medicationGuides, medicationGuideGroups, medicationReviewedAt } from "./medication-data";

const tabs = [
  { id: "taking", label: "복약정보", title: "어떻게 사용하나요?" },
  { id: "approval", label: "허가정보", title: "어떤 치료에 쓰이나요?" },
  { id: "dur", label: "DUR", title: "함께 확인할 안전정보" },
  { id: "ingredient", label: "성분정보", title: "어떤 성분인가요?" },
  { id: "insurance", label: "보험정보", title: "보험 적용은 어떻게 확인하나요?" },
] as const;
type TabId = typeof tabs[number]["id"];

export function MedicationHelp({ group, name, criteria, status }: {
  group: number; name: string; criteria: string; status: string;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(medicationGuideGroups[group][0]);
  const [active, setActive] = useState<TabId>("taking");
  const [large, setLarge] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const uid = useId();
  const guide = medicationGuides.find((item) => item.id === selected)!;
  const tab = tabs.find((item) => item.id === active)!;

  useEffect(() => {
    if (!open) return;
    const node = dialog.current!;
    node.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = previousOverflow;
      trigger.current?.focus({ preventScroll: true });
    };
  }, [open]);

  return <>
    <button type="button" ref={trigger} className="medication-trigger" aria-haspopup="dialog"
      onClick={() => { setSelected(medicationGuideGroups[group][0]); setActive("taking"); setOpen(true); }}>
      <strong>{name}</strong><span>약제정보 보기 ↗</span>
    </button>
    {open && <dialog ref={dialog} className={`medication-dialog${large ? " large-text" : ""}`}
      aria-labelledby={`${uid}-title`} aria-describedby={`${uid}-description`}
      onCancel={() => setOpen(false)} onClose={() => setOpen(false)}>
      <div className="medication-head">
        <div><p>환자·보호자와 함께 보는 약제정보</p><h2 id={`${uid}-title`}>{guide.name}</h2><span>{guide.english} · {guide.form}</span></div>
        <button type="button" autoFocus className="medication-close" onClick={() => setOpen(false)} aria-label="약제정보 닫기">닫기 ×</button>
      </div>
      <div className="medication-body">
        <div className="medication-toolbar">
          <div className="medication-variants" role="group" aria-label="성분과 제형 선택">
            {medicationGuideGroups[group].map((id) => <button key={id} type="button" aria-pressed={selected === id}
              onClick={() => setSelected(id)}>{medicationGuides.find((item) => item.id === id)!.name}</button>)}
          </div>
          <button type="button" className="medication-size" aria-pressed={large} onClick={() => setLarge(!large)}>가 큰 글씨 {large ? "켜짐" : "꺼짐"}</button>
        </div>
        <p id={`${uid}-description`} className="medication-description">성분·제형별 상담 요약입니다. 실제 처방 제품과 함량은 약 봉투와 함께 확인하세요.</p>
        <div className="medication-purpose"><span>이 약은</span><p>{guide.purpose}</p></div>
        <div className="medication-tabs" role="tablist" aria-label="약제정보 항목">
          {tabs.map((item, index) => <button type="button" key={item.id} role="tab" id={`${uid}-${item.id}`}
            aria-controls={`${uid}-panel`} aria-selected={active === item.id} tabIndex={active === item.id ? 0 : -1}
            onClick={() => setActive(item.id)} onKeyDown={(event) => {
              let next: number;
              if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
              else if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = tabs.length - 1;
              else return;
              event.preventDefault(); setActive(tabs[next].id);
              document.getElementById(`${uid}-${tabs[next].id}`)?.focus();
            }}>{item.label}</button>)}
        </div>
        <section className="medication-panel" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${active}`} tabIndex={0}>
          <h3>{tab.title}</h3>
          {active === "taking" ? <>
            <div className="medication-card"><b>사용할 때</b><p>{guide.taking}</p></div>
            <div className="medication-card watch"><b>이런 변화는 알려주세요</b><p>{guide.watch}</p></div>
          </> : active === "insurance" ? <>
            <div className="medication-card"><b>현재 평가의 점수 조건 · {status}</b><p>{criteria}</p></div>
            <p>처음 투여할 때의 점수 조건만 비교한 결과입니다. 이미 투여 중인 환자는 재평가 때 MMSE가 기준보다 높아져도 지속 투여가 인정됩니다. 진단, 제형·용량, 병용 조건까지 확인해야 실제 급여 여부를 판단할 수 있습니다.</p>
            <p>보험코드·급여 상태·상한금액은 실제 제품의 원문에서 확인하세요. 상한금액은 환자가 내는 금액과 다릅니다.</p>
          </> : <div className="medication-card"><p>{guide[active]}</p></div>}
          {active === "dur" && <p className="medication-caution">DUR는 의약품 안전사용 정보입니다. 위 내용은 일부 참고사항이며 전체 DUR 목록이나 환자별 처방 점검 결과가 아닙니다. 임부금기 2등급은 명확한 사유가 있을 때만 부득이하게 사용하는 분류입니다.</p>}
        </section>
        <aside className="medication-sources" aria-label="약제정보 출처">
          <div><b>약학정보원에서 자세히 보기</b><p>아래는 참고 제품입니다. 실제 처방 제품의 허가·DUR·복약·성분·보험정보를 확인하세요.</p></div>
          <a href={guide.sourceUrl} target="_blank" rel="noopener noreferrer">{guide.sourceName} 원문 ↗<span className="sr-only"> (새 탭)</span></a>
          <a href={`https://www.health.kr/searchResult?search_word=${encodeURIComponent(guide.search)}&search_flag=all`} target="_blank" rel="noopener noreferrer">다른 제품·함량 찾기 ↗<span className="sr-only"> (새 탭)</span></a>
        </aside>
        <p className="medication-footnote">공개 허가정보 등을 참고해 작성한 상담용 요약 · 확인일 {medicationReviewedAt}<br />약학정보원 실시간 연동 정보가 아닙니다. 복용·중단·변경은 의료진의 안내를 따르세요.</p>
      </div>
    </dialog>}
  </>;
}
