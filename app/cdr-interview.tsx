import { interviewQuestions } from "./interview-questions";

type Group = { title: string; items: readonly { id: string; question: string; prompt: string }[] };
type Checks = Record<string, boolean>;
type Answers = Record<string, string>;

// Patient wording follows the same topics as the existing interview examples.
const patientPrompts: Record<string, string[]> = {
  memory: [
    "최근 가족과 나눈 중요한 이야기는 무엇이었나요? 언제 이야기했나요?",
    "최근 가족과 함께 식사하거나 외출한 일을 말씀해 주세요. 누구와 어디에 가셨나요?",
    "어디에 갔는지 생각나지 않으시면, 함께 간 사람이 누구였는지부터 떠올려 보실까요?",
    "다가오는 약속이나 약 먹을 시간을 어떻게 기억하시나요? 최근에는 누가 알려주었나요?",
    "최근 물건을 찾지 못했을 때 어디를 찾아보셨나요? 어떻게 찾으셨나요?",
    "전에 하시던 일과 함께 살았던 가족에 대해 말씀해 주세요.",
  ],
  orientation: [
    "오늘은 몇 년, 몇 월, 며칠, 무슨 요일인가요?",
    "지금은 오전인가요, 오후인가요? 어떤 계절인가요?",
    "여기는 어떤 곳이고, 오늘 무엇 때문에 오셨나요?",
    "늘 가던 가게에서 집까지 어떻게 돌아오시나요? 최근 길이 헷갈렸을 때 어떻게 하셨나요?",
    "지금 지내시는 곳에서 화장실은 어디에 있나요? 방에서 어떻게 가시나요?",
    "오늘 함께 오신 분은 누구인가요? 선생님과 어떤 관계인가요?",
  ],
  judgment: [
    "최근 물건이 고장 나거나 필요한 것을 못 찾았을 때 어떻게 해결하셨나요?",
    "최근 물건을 사고 계산하거나 공과금을 낸 과정을 말씀해 주세요. 누가 도와주었나요?",
    "최근 음식이 상했거나 가스·전기기구에 문제가 있을 때 어떻게 하셨나요?",
    "외출 준비를 어떤 순서로 하시나요? 최근 외출 때 어려웠던 부분은 무엇인가요?",
    "늘 가던 가게가 문을 닫았을 때 어떻게 하셨나요?",
    "최근 잘못 계산하거나 같은 물건을 두 번 산 일이 있나요? 어떻게 알아차리고 해결하셨나요?",
  ],
  community: [
    "최근 혼자 장을 본 과정을 설명해 주세요. 물건을 골라 계산하고 돌아오셨나요?",
    "목적지에 가고 돌아오는 과정 중 가족이 도와주는 부분은 무엇인가요?",
    "최근 어떤 모임에 다녀오셨나요? 날짜와 장소는 어떻게 챙기고, 어떻게 다녀오셨나요?",
    "오늘 병원 접수와 진료 준비는 어떻게 하셨나요? 누가 어떤 부분을 도와주었나요?",
    "필요한 사람에게 어떻게 전화를 거시나요? 최근 누구에게 무슨 일로 연락하셨나요?",
  ],
  home: [
    "예전에 맡던 집안일 중 이제 가족이 대신하는 일은 무엇이며, 왜 바뀌었나요?",
    "요즘 직접 하시는 간단한 집안일은 무엇인가요? 처음부터 끝까지 어떻게 하시나요?",
    "평소 쓰시는 리모컨이나 조리기구는 어떻게 사용하시나요? 어려워진 부분이 있나요?",
    "계속 하던 취미에서 예전처럼 못하게 된 부분이 있나요?",
    "최근 보신 TV나 책의 내용을 말씀해 주세요. 어떤 이야기였나요?",
    "하루 중 스스로 시작하는 집안일이나 취미는 무엇인가요? 누가 준비하거나 권해주나요?",
  ],
  care: [
    "오늘 세수와 양치는 언제 하셨나요? 누가 알려주거나 준비해 주었나요?",
    "목욕이나 양치는 어떤 순서로 하시나요? 누가 어떤 부분을 도와주나요?",
    "오늘 입을 옷은 어떻게 고르고 입으셨나요? 단추나 지퍼는 누가 도와주었나요?",
    "식사가 차려지면 어떻게 드시나요? 도구 사용이나 식사 중 도움이 필요한가요?",
    "화장실을 사용하고 옷을 입고 정리할 때 어떤 도움이 필요한가요?",
    "옷이 젖거나 더러워지면 어떻게 하시나요? 누구에게 도움을 요청하시나요?",
  ],
};
export const patientQuestions = Object.fromEntries(Object.entries(interviewQuestions).map(([key, items]) =>
  [key, items.map((item, index) => ({ ...item, question: patientPrompts[key][index] }))]
));
patientQuestions.memory.push({ id: "memory-history", title: "첫 증상과 경과", question: "요즘 기억력이나 생활에서 달라졌다고 느끼는 점은 무엇인가요? 언제부터 그랬나요?", alternative: "이전에는 혼자 하셨지만 요즘 가족의 도움을 받는 일이 있나요?", purpose: "본인이 느끼는 변화의 시작과 경과를 보호자 진술과 비교하세요." });
const topicOrder: Record<string, number[][]> = {
  memory: [[6], [0, 3, 4], [1, 2, 5]],
  orientation: [[0, 1], [2, 3, 4], [5]],
  judgment: [[0, 3, 4, 5], [1], [2]],
  community: [[1], [0, 3, 4], [2]],
  home: [[0, 2], [1], [3, 4, 5]],
  care: [[0, 1], [2], [3, 4, 5]],
};

export function patientAnswerLines(domain: string, checks: Checks, answers: Answers): string[] {
  return patientQuestions[domain].flatMap(item => checks[item.id] || answers[item.id]?.trim()
    ? [`- ${checks[item.id] ? "[면담 완료] " : ""}${item.question}`, `  환자 답변: ${answers[item.id]?.trim() || "미기록"}`] : []);
}

function QuestionField({ id, question, hint, respondent, checked, answer, onCheck, onAnswer }: {
  id: string; question: string; hint: string; respondent: string; checked: boolean; answer: string;
  onCheck: (value: boolean) => void; onAnswer: (value: string) => void;
}) {
  return <div className={`comparison-question${checked ? " is-complete" : ""}`}>
    <p id={`${id}-question`} className="comparison-prompt">{question}</p>
    <p className="comparison-hint">{hint}</p>
    <label className="comparison-check"><input type="checkbox" checked={checked} onChange={e => onCheck(e.target.checked)} aria-label={`${respondent} · ${question} 면담 완료`} />면담 완료</label>
    <label className="comparison-answer" htmlFor={`${id}-answer`}>{respondent} 답변·메모</label>
    <textarea id={`${id}-answer`} aria-describedby={`${id}-question`} rows={3} value={answer} onChange={e => onAnswer(e.target.value)} placeholder={respondent === "보호자" ? "관찰한 실제 사례, 시점, 빈도, 필요한 도움…" : "환자의 실제 답변, 단서 제공 전후 반응…"} />
  </div>;
}

export function CdrInterview({ domain, title, groups, checks, answers, onCheck, onAnswer, patientChecks, patientAnswers, onPatientCheck, onPatientAnswer }: {
  domain: string; title: string; groups: readonly Group[]; checks: Checks; answers: Answers;
  onCheck: (id: string, value: boolean) => void; onAnswer: (id: string, value: string) => void;
  patientChecks: Checks; patientAnswers: Answers;
  onPatientCheck: (id: string, value: boolean) => void; onPatientAnswer: (id: string, value: string) => void;
}) {
  const items = groups.flatMap(group => group.items);
  const patients = patientQuestions[domain];
  return <section className="cdr-interview" aria-label={`${title} 보호자·환자 통합 면담`}>
    <div className="comparison-heading"><div><h4>보호자·환자 통합 면담</h4><p>같은 주제의 진술을 비교하며 기록하세요.</p></div><span>보호자 {items.filter(item => checks[item.id]).length}/{items.length} · 환자 {patients.filter(item => patientChecks[item.id]).length}/{patients.length} 완료</span></div>
    <p className="comparison-guide">체크는 면담 완료를 뜻합니다. 점수는 위에서 별도로 선택하세요. 답변은 체크 여부와 관계없이 결과 복사·저장에 포함됩니다. 작성 내용은 이 탭에 임시 보관되며, 탭을 닫기 전 결과를 복사하거나 저장하세요.</p>
    {groups.map((group, index) => <details className="comparison-topic" open key={group.title}>
      <summary><span>{index + 1}. {group.title}</span><small>질문 접기 / 펼치기</small></summary>
      <div className="comparison-columns">
        <section className="comparison-person informant" aria-label={`${group.title} 보호자 질문`}>
          <h5>보호자에게 묻기 <span>실제 생활에서 관찰한 변화</span></h5>
          {group.items.map(item => <QuestionField key={item.id} id={`${domain}-caregiver-${item.id}`} question={item.question} hint={item.prompt} respondent="보호자" checked={checks[item.id] ?? false} answer={answers[item.id] ?? ""} onCheck={value => onCheck(item.id, value)} onAnswer={value => onAnswer(item.id, value)} />)}
        </section>
        <section className="comparison-person patient" aria-label={`${group.title} 환자 질문`}>
          <h5>환자에게 묻기 <span>직접 답변과 수행 과정</span></h5>
          {topicOrder[domain][index].map(questionIndex => patients[questionIndex]).map(item => <div key={item.id}>
            <QuestionField id={`${item.id}-patient`} question={item.question} hint={item.purpose} respondent="환자" checked={patientChecks[item.id] ?? false} answer={patientAnswers[item.id] ?? ""} onCheck={value => onPatientCheck(item.id, value)} onAnswer={value => onPatientAnswer(item.id, value)} />
            <details className="comparison-extra"><summary>추가·대체 질문 참고</summary><p>{item.alternative}</p><small>환자 또는 보호자에게 상황에 맞게 확인하고 위 메모에 응답자를 함께 기록하세요.</small></details>
          </div>)}
        </section>
      </div>
    </details>)}
  </section>;
}

// Number of interview questions answered or marked done for one domain, used
// by the brief view to show that guide-mode records exist.
export function interviewRecordedCount(domain: string, groups: readonly Group[], checks: Checks, answers: Answers, patientChecks: Checks, patientAnswers: Answers) {
  const caregiver = groups.flatMap(group => group.items).filter(item => checks[item.id] || answers[item.id]?.trim()).length;
  const patient = patientQuestions[domain].filter(item => patientChecks[item.id] || patientAnswers[item.id]?.trim()).length;
  return { recorded: caregiver + patient, total: groups.flatMap(group => group.items).length + patientQuestions[domain].length };
}
