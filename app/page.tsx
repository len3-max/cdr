"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { CeradTestHelp } from "./cerad-explanations";
import { CeradProfile, ceradTests } from "./cerad-profile";
import { GuideCard, GuideHints } from "./guide-card";
import { cdrHints, gdsHints } from "./guide-hints";
import { cdrDomainGuides, sectionGuides } from "./guide-data";
import { CdrInterview, interviewRecordedCount, patientAnswerLines } from "./cdr-interview";
import { MedicationHelp } from "./medication-help";
import { medicationDxOptions, medicationRows as scoreMedications, medicationStatusLabel, toMedicationDx, type MedicationDx } from "./medication-scoring";
import { TreatmentEvidence } from "./treatment-evidence-panel";
import { evidenceResultLines } from "./treatment-evidence";
import { allowedScores, CDR_SB_STAGES, cdrSbStageIndex, GLOBAL_CDR_LABELS, globalCdrFromRecord, type CdrScore } from "./cdr-scoring";
import { DeliriumScreening, DifferentialDiagnosis } from "./differential";
import { HistoryPanel } from "./history";
import { fitAllTextareas, useAutoGrowTextareas } from "./auto-grow";
import { FunctionPanel } from "./function-panel";
import { barthelScore, functionFlags, functionHasContent, functionResultSections, type FunctionState } from "./function-data";
import { historyFlags, historyHasContent, historyResultSections, type HistoryState } from "./history-data";
import { TreatmentPanel } from "./treatment-panel";
import { treatmentHasContent, treatmentPending, treatmentResultSections, type TreatmentState } from "./treatment-data";
import { NcdPanel } from "./ncd-panel";
import { effectiveEtiology, etiologyMedicationDx, ncdDetermination, ncdHasContent, ncdResultSection, type NcdState } from "./ncd-data";
import { ddxFlags, ddxHasContent, ddxPicks, ddxResultSections, ddxSummaryLines, depressionItems, fourAtScore, type DdxState } from "./differential-scoring";

type Score = CdrScore;
type Domain = { key: string; title: string; subtitle: string; options: Record<string, string>; questions: string[] };
type SaveFilePickerWindow = Window & {
  showSaveFilePicker?: (options: {
    suggestedName: string;
    types: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<{
    createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }>;
  }>;
};

const gds = [
  ["인지장애 없음", "기억장애 호소가 없고 면담에서도 객관적 장애가 나타나지 않음"],
  ["매우 경미한 인지장애", "물건 둔 곳이나 익숙한 이름을 잊는다고 호소하나 객관적 증거와 생활의 문제는 없음"],
  ["경미한 인지장애", "자세한 면담에서 객관적 기억·집중력 저하가 드러나나 일상생활은 대체로 유지됨"],
  ["중등도 인지장애", "최근 사건·중요한 과거사·계산에 장애가 있고 복잡한 일, 외출 또는 금전 관리가 어려움"],
  ["초기 중증 인지장애", "도움 없이는 독립생활이 어렵고 주소·가까운 가족 이름·시간/장소 지남력을 자주 잊음"],
  ["중증 인지장애", "최근 기억이 거의 없고 ADL·외출에 상당한 도움이 필요하며 실금이나 행동 변화가 나타날 수 있음"],
  ["후기 중증 인지장애", "언어와 기본 정신운동 능력이 상실되고 화장실·식사 등 전반적 돌봄이 필요함"],
] as const;

const gdsDetails = [
  {
    label: "인지장애 없음 · 임상적으로 정상",
    criteria: ["주관적으로 기억장애를 호소하지 않음", "임상 면담에서도 기억장애가 나타나지 않음"],
    notes: ["MMSE 등 객관적 검사에서 이상이 없고 보호자도 이상이 없다고 보고함"],
    questions: ["기억력이 예전보다 떨어졌다고 느끼시나요?", "보호자가 관찰한 기억력이나 생활기능의 변화가 있나요?"],
  },
  {
    label: "매우 경미한 인지장애 · 건망증의 시기",
    criteria: ["물건을 둔 곳을 잊음", "전부터 잘 알던 사람이나 물건의 이름이 생각나지 않음", "임상 면담에서 기억장애의 객관적 증거는 없음"],
    notes: ["직장이나 사회생활에는 문제가 없음", "자신의 증상에 적절한 관심을 보임", "보호자 보고와 MMSE 등 객관적 검사는 정상"],
    questions: ["물건을 어디에 두었는지 찾는 일이 늘었나요?", "익숙한 사람 이름이나 물건 이름이 바로 떠오르지 않나요?", "직장·사회생활에 실제 지장이 생겼나요?"],
  },
  {
    label: "경미한 인지장애 · 분명한 장애의 가장 초기 단계",
    criteria: ["새로 소개받은 사람의 이름을 기억하기 어려움", "책을 읽어도 예전보다 기억하는 내용이 적음", "단어나 이름이 바로 떠오르지 않는 것을 주위에서 알아차림", "귀중품을 엉뚱한 곳에 두거나 잃어버림", "낯선 곳에서 길을 잃은 적이 있음", "검사에서 집중력 감퇴가 보일 수 있음", "직업·사회생활의 수행 능력이 감퇴함", "동료가 일 수행 능력 저하를 느낌"],
    notes: ["환자가 문제를 부인할 수 있음", "경도 또는 중등도 불안이 동반될 수 있음", "해결하기 어려운 사회적 요구에 직면하면 불안이 증가함", "주관적 변화와 객관적 변화가 있으나 기본적 일상생활은 유지됨"],
    questions: ["새로 만난 사람의 이름을 나중에 기억하나요?", "책이나 뉴스를 본 뒤 핵심 내용을 설명할 수 있나요?", "귀중품을 잘못 두거나 낯선 곳에서 길을 잃은 일이 있나요?", "가족·동료가 일 처리 능력의 저하를 느끼나요?"],
  },
  {
    label: "중등도 인지장애 · 후기 혼동의 시기",
    criteria: ["최근 생활 사건과 시사 문제를 잘 기억하지 못함", "자신의 중요한 과거사를 잊기도 함", "100-7, 93-7과 같은 순차적 빼기에서 집중력 장애가 관찰됨", "혼자 외출하거나 금전을 관리하는 데 지장이 있음", "복잡한 일을 효율적이고 정확하게 수행할 수 없음"],
    notes: ["대개 시간·사람에 대한 지남력은 유지됨", "잘 아는 사람과 낯선 사람을 구분함", "익숙한 길은 다닐 수 있음", "자신의 문제를 부정하고 감정이 무디어지며 도전적인 상황을 피하려 함"],
    questions: ["최근 가족 행사나 중요한 뉴스를 기억하나요?", "과거 직업이나 이전 주소 같은 중요한 개인사를 말할 수 있나요?", "100에서 7씩 연속으로 빼보시겠어요?", "혼자 외출하고 공과금·용돈을 관리할 수 있나요?"],
  },
  {
    label: "초기 중증 인지장애 · 초기 치매",
    criteria: ["다른 사람의 도움 없이는 더 이상 독립적으로 지내기 어려움", "집 주소·전화번호·손자 등 가까운 친지 이름 또는 졸업한 학교를 기억하기 어려움", "날짜·요일·계절 또는 장소에 대한 지남력이 자주 상실됨", "40에서 4씩 또는 20에서 2씩 거꾸로 빼지 못하기도 함"],
    notes: ["자신과 타인에 관한 주요 정보는 대체로 간직함", "자신의 이름과 대개 배우자·자녀 이름을 알고 있음", "화장실 사용과 식사는 스스로 가능함", "적절한 옷 선택이나 옷 입기에서 문제가 생길 수 있음"],
    questions: ["집 주소·전화번호와 가까운 가족 이름을 말해보세요.", "오늘 날짜·요일·계절과 현재 장소를 알고 있나요?", "40에서 4씩 또는 20에서 2씩 거꾸로 빼보세요.", "충분한 용돈만 주면 보호자 도움 없이 혼자 생활할 수 있나요?"],
  },
  {
    label: "중증 인지장애 · 중기 치매",
    criteria: ["전적으로 의존하는 배우자의 이름을 종종 잊음", "최근 사건이나 경험을 거의 기억하지 못함", "오래된 일은 일부 기억하나 매우 피상적임", "주변 상황·연도·계절을 대체로 알지 못함", "1부터 10 또는 10부터 1까지 세는 데 어려움이 있음", "일상생활에 상당한 도움이 필요하며 대소변 실수가 있을 수 있음", "외출 시 도움이 필요하나 때로 익숙한 곳에 혼자 가기도 함", "낮과 밤의 리듬이 자주 깨짐"],
    notes: ["거의 항상 자신의 이름은 기억함", "잘 아는 사람과 낯선 사람을 대개 구분함", "망상·강박적 반복행동·불안·초조·난폭행동·무의지증이 나타날 수 있음"],
    questions: ["배우자나 주 보호자의 이름을 기억하나요?", "오늘 오전에 있었던 일을 오후에도 기억하나요?", "1부터 10까지, 다시 10부터 1까지 세어보세요.", "옷입기·목욕·외출·배변에 어느 정도 도움이 필요한가요?", "망상·환각·초조·수면 리듬 변화가 있나요?"],
  },
  {
    label: "후기 중증 인지장애 · 말기 치매",
    criteria: ["모든 언어 구사 능력이 상실됨", "말은 거의 없고 알아들을 수 없는 소리만 내기도 함", "요실금이 있고 화장실 사용과 식사에도 도움이 필요함", "걷기 등 기본적인 정신운동 능력이 상실됨", "뇌가 신체에 적절한 명령을 전달하지 못하는 것처럼 보임", "전반적 피질성 또는 국소적 신경학적 징후나 증상이 자주 나타남"],
    notes: ["전반적인 일상생활과 신체 돌봄에 지속적이고 광범위한 도움이 필요한 단계"],
    questions: ["의미 있는 단어나 문장으로 의사표현이 가능한가요?", "도움 없이 걷거나 앉은 자세를 유지할 수 있나요?", "식사·화장실·개인위생에 전적인 도움이 필요한가요?", "대소변 조절이 가능한가요?"],
  },
] as const;

const domains: Domain[] = [
  { key: "memory", title: "기억력", subtitle: "Memory", options: {
    "0": "장애가 없거나 드문 건망증만 있음",
    "0.5": "지속적인 경미한 건망증. 사건은 부분 회상하며 양성 건망증",
    "1": "중등도 장애. 최근 사건에서 더 심하고 일상생활에 지장",
    "2": "심한 장애. 고도로 학습된 정보만 보존, 새 정보는 금방 잊음",
    "3": "심한 기억상실. 단편적 기억만 남음",
  }, questions: ["기억 장애가 있습니까? 언제부터, 갑자기 또는 서서히 시작됐나요?", "최근 1주일과 3개월 내 기억할 만한 사건을 말씀해 주세요.", "오늘 아침 식사, 병원에 온 시간·교통수단·동행자를 기억하나요?", "배우자·자녀·손자녀 이름, 마지막 직업과 은퇴 시점을 말해보세요.", "힌트를 주면 기억해 내나요? 기억 저하가 실제 생활에 지장을 주나요?"] },
  { key: "orientation", title: "지남력", subtitle: "Orientation", options: {
    "0": "정상",
    "0.5": "시간에 대한 경미한 장애 외에는 정상",
    "1": "시간에 중등도 장애. 검사상 장소는 알지만 실생활 길찾기 장애",
    "2": "시간 지남력은 상실, 장소도 자주 혼동",
    "3": "사람에 대한 지남력만 유지",
  }, questions: ["지금 몇 년, 몇 월, 며칠, 무슨 요일이며 어느 계절인가요?", "지금 있는 나라·도시와 이곳이 무엇을 하는 곳인지 말해보세요.", "낯선 곳, 동네, 아파트 동·호수 또는 집 안에서 길을 잃은 적이 있나요?", "아는 사람을 다른 사람과 혼동한 적이 있나요?", "일어난 사건의 앞뒤 순서를 혼동하나요?"] },
  { key: "judgment", title: "판단력과 문제해결", subtitle: "Judgment & problem solving", options: {
    "0": "일상 문제, 사업·재정 문제를 잘 해결하며 판단력 양호",
    "0.5": "문제해결, 유사성·상이성 해석에 경미한 장애",
    "1": "중등도 문제해결 장애. 사회적 판단력은 대체로 유지",
    "2": "사회생활 판단력이 대부분 손상",
    "3": "판단이나 문제해결이 불가능",
  }, questions: ["길에서 주민등록증을 주우면 어떻게 하시겠습니까?", "집에 불이 나거나 길을 잃으면 어떻게 하시겠습니까?", "냉장고 식품·용돈·공과금·영수증을 적절히 관리하나요?", "200원은 10원짜리 몇 개이며, 하루 500원씩 7일 모으면 얼마인가요?", "개와 호랑이, 연필과 붓, 눈과 귀의 공통점은 무엇인가요?"] },
  { key: "community", title: "사회활동", subtitle: "Community affairs", options: {
    "0": "직장·봉사·쇼핑·사회활동을 독립적으로 수행",
    "0.5": "활동에 경미하거나 약간의 장애",
    "1": "일부 참여하지만 독립적 수행은 사실상 불가능",
    "2": "집 밖의 독립 활동 불가. 외견상 가능해 보일 수 있음",
    "3": "집 밖의 독립 활동 불가. 외견상으로도 불가능",
  }, questions: ["현재 일이나 봉사활동을 이전 수준으로 수행하나요?", "운전 중 접촉사고나 판단 실수가 늘었나요?", "혼자 마트에서 필요한 물건을 사고 계산할 수 있나요?", "종교·친목·경로당 활동에 독립적으로 참여하나요?", "집 밖 활동을 보호자가 제한하거나 동행해야 하나요?"] },
  { key: "home", title: "집안생활과 취미", subtitle: "Home & hobbies", options: {
    "0": "집안생활·취미·지적 관심이 잘 유지",
    "0.5": "경미하지만 분명한 손상",
    "1": "분명한 장애. 복잡한 집안일이나 취미는 포기",
    "2": "아주 간단한 집안일만 가능, 관심과 흥미가 매우 제한",
    "3": "집안에서 의미 있는 기능 수행이 없음",
  }, questions: ["찌개 만들기·빨래·청소·설거지·장보기 수준이 변했나요?", "쓰레기 분리와 화초 관리 같은 익숙한 일을 실수 없이 하나요?", "독서·바둑·화투·운동·뜨개질 등 취미를 계속하나요?", "복잡한 집안일은 어렵지만 간단한 청소는 가능한가요?", "집에서 의미 있는 활동 없이 대부분 누워 지내나요?"] },
  { key: "care", title: "위생 및 몸치장", subtitle: "Personal care", options: {
    "0": "정상",
    "1": "가끔 개인위생에 대한 권고가 필요",
    "2": "옷 입기·개인위생·소지품 유지에 도움 필요",
    "3": "개인위생에 많은 도움 필요, 자주 실금",
  }, questions: ["세수·목욕·옷 입기를 혼자 할 수 있나요?", "말하지 않아도 속옷을 갈아입고 씻나요?", "단추 채우기와 옷의 앞뒤·계절 선택이 가능한가요?", "화장실을 혼자 찾아 사용하고 뒤처리할 수 있나요?", "식사를 먹여주거나 기저귀가 필요한가요?"] },
];

const memoryCaregiverGroups = [
  {
    title: "일반 정보와 첫 증상",
    items: [
      { id: "living", question: "환자와 동거해서 함께 지내시나요?", prompt: "동거 여부와 평소 관찰 빈도를 기록하세요." },
      { id: "first", question: "맨 처음 이상하다고 느낀 증상은 무엇이었습니까?", prompt: "기억·성격·언어·방향감각·판단력·이해력 변화 중 구체적인 예" },
      { id: "onset", question: "그 증상은 언제부터 시작되어 어떻게 진행되어 왔습니까?", prompt: "시작 시점과 이후 변화의 시간 순서를 기록하세요." },
    ],
  },
  {
    title: "기억장애의 특징과 경과",
    items: [
      { id: "presence", question: "기억장애가 있습니까?", prompt: "예 / 아니요와 보호자가 관찰한 근거" },
      { id: "forgot", question: "주로 무엇을 잊습니까? 구체적인 예를 말씀해 주세요.", prompt: "약속·물건·대화·식사·방문·복약 등 실제 사례" },
      { id: "speed", question: "기억장애가 갑자기 생겼습니까, 서서히 생겼습니까?", prompt: "갑자기 / 서서히" },
      { id: "course", question: "점차 심해집니까, 좋아집니까, 그대로입니까, 굴곡 또는 계단형 변화가 있습니까?", prompt: "점차 진행 / 호전 / 그대로 / 굴곡 / 계단형" },
      { id: "insight", question: "환자는 자신의 기억장애를 어떻게 인식합니까?", prompt: "알고 괴로워함 / 약간 인정하나 대수롭지 않게 여김 / 전혀 모름" },
    ],
  },
  {
    title: "단기기억과 장기기억 비교",
    items: [
      { id: "week", question: "최근 1주일 동안 환자가 기억할 만한 사건은 무엇입니까?", prompt: "주말 일정, 어제 한 일, 오늘 아침 식사, 병원 도착 시간·교통수단·동행자" },
      { id: "months", question: "최근 3개월 동안 기억할 만한 중요한 사건은 무엇입니까?", prompt: "생일·친구모임·결혼식·장례식·여행·명절·병원 방문" },
      { id: "family", question: "배우자와 자녀·손자녀의 이름을 정확히 기억합니까?", prompt: "보호자가 정답을 먼저 기록한 뒤 환자 반응과 비교하세요." },
      { id: "career", question: "과거 마지막 직업과 은퇴 시점을 기억합니까?", prompt: "직업이 없었다면 배우자의 직업과 은퇴 시점" },
      { id: "cue", question: "사건을 틀리거나 잊었을 때 힌트를 주면 기억해 냅니까?", prompt: "힌트 없이 회상 / 힌트 후 회상 / 힌트를 줘도 회상 못함" },
    ],
  },
] as const;

const memoryScoreExamples = [
  { score: "0", criterion: "기억장애가 없거나 자세하고 사소한 일을 드물게 잊는 정도", example: "정상이세요." },
  { score: "0.5", criterion: "중요한 사건은 기억하지만 세부를 지속적으로 잊음. 힌트를 주면 회상", example: "2주 전 생신 모임의 음식은 잘못 말했지만, 힌트를 주자 바로 기억했어요." },
  { score: "1", criterion: "최근의 중요한 사건도 잊고 힌트를 줘도 잘 기억하지 못하며 생활에 지장", example: "2주 전 생신 모임 자체를 기억하지 못하고, 아무도 오지 않았다고 하셨어요." },
  { score: "2", criterion: "오전의 대부분 일을 오후에 잊거나 거의 돌아서면 잊는 정도", example: "오전에 딸이 온다고 말씀드렸는데 오후에 같은 질문으로 전화를 여러 번 했어요." },
  { score: "3", criterion: "최근 기억이 상실되고 옛날 일도 잘 기억하지 못하며 단편만 남음", example: "요즘 일도 옛날 일도 거의 잊고 조각조각 일부만 기억하세요." },
] as const;

const orientationCaregiverGroups = [
  {
    title: "시간과 사건 순서",
    items: [
      { id: "date", question: "년·월·일·요일을 혼동할 때가 있습니까?", prompt: "가끔 / 자주 / 항상, 실제로 틀린 날짜의 예" },
      { id: "sequence", question: "먼저 일어난 일과 나중에 일어난 일을 혼동할 때가 있습니까?", prompt: "사건 순서를 뒤바꾸어 말한 구체적인 사례" },
      { id: "daytime", question: "오전·오후 또는 계절을 혼동할 때가 있습니까?", prompt: "낮과 밤, 봄과 가을 등 시간대·계절 혼동 사례" },
    ],
  },
  {
    title: "장소와 길찾기",
    items: [
      { id: "spatial", question: "방향감각이나 시공간능력에 장애가 있습니까?", prompt: "예 / 아니요와 보호자가 관찰한 구체적인 내용" },
      { id: "unfamiliar", question: "익숙하지 않은 곳에서 길을 잃은 적이 있습니까?", prompt: "장소, 빈도, 어떻게 귀가했는지 기록" },
      { id: "neighborhood", question: "동네에서 길을 잃은 적이 있습니까?", prompt: "익숙한 상점·정류장·귀갓길 혼동 사례" },
      { id: "apartment", question: "아파트에서 자기 동이나 호수를 찾지 못한 적이 있습니까?", prompt: "다른 동·층·호수로 간 사례" },
      { id: "home", question: "집 안에서 화장실을 찾지 못하는 정도입니까?", prompt: "집 안의 방이나 화장실 위치 혼동 여부" },
    ],
  },
  {
    title: "사람 지남력",
    items: [
      { id: "people", question: "아는 사람이 누군지 혼동할 때가 있습니까?", prompt: "배우자·자녀·친척·보호자를 다른 사람으로 착각한 사례" },
      { id: "recognition", question: "얼굴을 보면 가족과 낯선 사람을 구분할 수 있습니까?", prompt: "이름은 잊어도 관계나 친숙함을 알아보는지 기록" },
    ],
  },
] as const;

const orientationScoreExamples = [
  { score: "0", criterion: "시간·장소·사람에 대한 지남력이 정상", example: "정상이세요." },
  { score: "0.5", criterion: "시간에 대한 경미한 장애가 있으나 길찾기에는 문제가 없음", example: "오늘이 며칠, 무슨 요일인지 가끔 헷갈리지만 길 찾기는 문제없어요." },
  { score: "1", criterion: "시간에 중등도 장애가 있고 실생활에서 낯선 곳의 길찾기 장애", example: "오늘 날짜와 요일을 모르고, 낯선 곳에 가면 길을 자주 잃어요." },
  { score: "2", criterion: "시간은 완전히 혼동하고 장소도 자주 혼동", example: "계절도 모르고 익숙한 곳에서도 길을 잃으며 아들 집과 딸 집을 자주 헷갈려요." },
  { score: "3", criterion: "시간·장소는 완전히 혼동하지만 사람에 대한 지남력만 유지", example: "여기가 어디인지 전혀 모르지만 아들·딸 얼굴은 알아봐요." },
] as const;

const judgmentCaregiverGroups = [
  {
    title: "일상생활의 판단과 상황 대처",
    items: [
      { id: "refrigerator", question: "냉장고 안의 물건이 상하거나 쌓여 나가는 일이 있습니까?", prompt: "유통기한 확인, 식재료 정리와 중복 구매 사례" },
      { id: "farming", question: "농사나 일을 할 때 상황에 맞지 않는 행동을 합니까?", prompt: "계절·날씨·작업 순서와 맞지 않았던 구체적인 사례" },
      { id: "clothing", question: "날씨와 상황에 맞는 옷을 고를 수 있습니까?", prompt: "계절·외출 목적과 맞지 않는 옷을 선택한 사례" },
      { id: "social-role", question: "가족·친목 모임에서 자신의 역할과 예절을 적절히 지킵니까?", prompt: "대화, 식사, 경조사 등 사회적 상황에서의 판단 변화" },
    ],
  },
  {
    title: "금전과 업무 관리",
    items: [
      { id: "change", question: "물건을 사고 거스름돈이나 잔돈을 정확히 확인합니까?", prompt: "금액 계산, 중복 지불, 거스름돈 실수 사례" },
      { id: "allowance", question: "용돈을 계획하고 적절히 관리할 수 있습니까?", prompt: "과소비, 반복 인출, 돈을 둔 곳을 잊은 사례" },
      { id: "finance", question: "집세·공과금·영수증·전기세·관리비를 처리할 수 있습니까?", prompt: "납부 누락, 중복 납부, 보호자 개입이 필요한 정도" },
      { id: "scam", question: "전화금융사기나 부적절한 계약을 구별하고 거절할 수 있습니까?", prompt: "보이스피싱, 방문판매, 개인정보 제공 등 위험 사례" },
    ],
  },
  {
    title: "안전과 응급상황 대처",
    items: [
      { id: "emergency", question: "집에 불이 나거나 갑자기 환자가 생기면 적절히 대처할 수 있습니까?", prompt: "119 신고, 대피, 가족 연락 등 실제 또는 가상 상황" },
      { id: "hazard", question: "가스·전기·수도·불 사용 후 안전하게 끌 수 있습니까?", prompt: "불을 끄지 못하거나 수도를 잠그지 못한 사례" },
      { id: "toilet", question: "화장실에서 변기와 세면대를 용도에 맞게 사용합니까?", prompt: "변기에 손을 씻거나 부적절한 장소에 용변을 보는 사례" },
    ],
  },
] as const;

const judgmentScoreExamples = [
  { score: "0", criterion: "일상 문제와 재정 문제를 적절히 해결하며 사회적 판단력이 정상", example: "정상이세요." },
  { score: "0.5", criterion: "문제해결과 유사성·상이성 판단에 경미한 장애가 있고 잔돈관리에서 실수가 나타남", example: "잔돈 계산에서 가끔 실수하고, 모양이 비슷하면 기능도 같다고 생각할 때가 있어요." },
  { score: "1", criterion: "문제해결과 추상적 사고에 중등도 장애가 있으나 익숙한 사회 규칙은 대체로 유지", example: "주간보호센터의 기본 규칙은 지키지만 개와 호랑이, 연필과 붓의 공통점을 설명하지 못해요." },
  { score: "2", criterion: "사회생활 판단력이 대부분 손상되어 규칙과 물건의 용도를 자주 혼동", example: "시설 규칙을 이해하지 못하고 식용유 대신 퐁퐁을 사용하려 한 적이 있어요." },
  { score: "3", criterion: "판단과 문제해결이 불가능해 위험 상황과 물건의 기본 용도에도 대처하지 못함", example: "불이 나도 끄지 못하고 수도를 잠그지 못하며, 변기에서 손을 씻기도 해요." },
] as const;

const communityCaregiverGroups = [
  {
    title: "직업과 운전",
    items: [
      { id: "work", question: "직업이나 맡은 일을 이전처럼 수행할 수 있습니까?", prompt: "일 처리 속도, 실수, 동료의 도움 또는 업무 중단 여부" },
      { id: "driving", question: "운전 중 접촉사고나 길 찾기·상황판단 실수가 늘었습니까?", prompt: "사고 빈도, 낯선 길 회피, 운전 중단 또는 가족의 제한 여부" },
      { id: "transport", question: "대중교통이나 택시를 혼자 이용할 수 있습니까?", prompt: "노선·목적지·요금 지불과 귀가 가능 여부" },
    ],
  },
  {
    title: "외출과 쇼핑",
    items: [
      { id: "outing", question: "집 밖에 혼자 안전하게 나갔다가 돌아올 수 있습니까?", prompt: "외출 목적, 길 잃음, 엉뚱한 행동, 보호자 동행 필요 여부" },
      { id: "shopping", question: "혼자 마트나 시장에서 필요한 물건을 사고 계산할 수 있습니까?", prompt: "물건 선택, 수량, 계산, 거스름돈과 귀가 과정" },
      { id: "errands", question: "은행·병원·관공서 같은 외부 용무를 처리할 수 있습니까?", prompt: "예약, 번호표, 서류, 순서 이해와 도움 필요 정도" },
    ],
  },
  {
    title: "종교·친목·가족 모임",
    items: [
      { id: "religion", question: "종교활동에 이전처럼 독립적으로 참여합니까?", prompt: "예배·미사·법회 참석, 헌금, 사람들과의 상호작용 변화" },
      { id: "friends", question: "친구·친척을 만나거나 경로당·계모임·동창모임에 참여합니까?", prompt: "참여 빈도, 약속 관리, 대화와 역할 수행의 변화" },
      { id: "family-visit", question: "친척집 방문이나 가족 행사에 적절히 참여할 수 있습니까?", prompt: "방문 준비, 이동, 사람 알아보기, 예절과 행동 변화" },
      { id: "restriction", question: "보호자가 사고 위험 때문에 외출이나 사회활동을 제한합니까?", prompt: "제한하기 전 실제 사고·실종·부적절한 행동 사례" },
    ],
  },
] as const;

const communityScoreExamples = [
  { score: "0", criterion: "직업·운전·쇼핑·종교 및 친목활동을 독립적으로 정상 수행", example: "정상이세요." },
  { score: "0.5", criterion: "사회활동에 경미한 장애가 있어 업무 실수나 운전 중 접촉사고가 나타남", example: "운전하면서 접촉사고가 늘고, 일할 때 작은 실수가 생기기 시작했어요." },
  { score: "1", criterion: "겉보기에는 활동하지만 독립적인 수행은 사실상 어렵고 일부 활동을 중단", example: "교회는 다니지만 예전처럼 적극적으로 참여하지 못하고, 운전과 경비 일은 그만두었어요." },
  { score: "2", criterion: "집 밖의 독립 활동이 불가능하지만 외견상 가능해 보일 수 있음", example: "밖에 나가려 하지만 엉뚱한 행동을 자주 하고, 혼자서는 마트에서 물건을 사지 못해요." },
  { score: "3", criterion: "집 밖의 독립 활동이 불가능하며 외견상으로도 분명히 어려움", example: "밖에 나가면 사고가 날까 걱정돼 혼자 내보낼 수 없고, 외출을 항상 막아야 해요." },
] as const;

const homeCaregiverGroups = [
  {
    title: "요리와 식사 준비",
    items: [
      { id: "cooking", question: "김치 담그기나 찌개 만들기 등 익숙한 요리를 이전처럼 할 수 있습니까?", prompt: "재료 준비, 순서, 간 맞추기, 불 끄기와 가족의 도움 여부" },
      { id: "simple-meal", question: "간단한 식사나 반찬을 혼자 준비할 수 있습니까?", prompt: "밥 짓기, 데우기, 상 차리기 등 현재 가능한 수준" },
      { id: "kitchen-safety", question: "가스·전기 조리기구를 안전하게 사용하고 정리합니까?", prompt: "불을 켜둠, 냄비를 태움, 조리기구 사용 혼동 사례" },
    ],
  },
  {
    title: "세탁·청소·장보기",
    items: [
      { id: "laundry", question: "빨래를 분류하고 세탁기 사용과 건조·정리를 할 수 있습니까?", prompt: "세제 사용, 작동 순서, 빨래 널기와 개기 변화" },
      { id: "cleaning", question: "집 안 청소와 설거지를 이전 수준으로 할 수 있습니까?", prompt: "복잡한 청소, 간단한 쓸기·닦기, 반복 또는 미완성 여부" },
      { id: "shopping-list", question: "필요한 물건을 정해 장을 보고 적절한 양을 살 수 있습니까?", prompt: "목록 작성, 중복 구매, 필요 없는 물건 구입 사례" },
      { id: "trash", question: "쓰레기를 분리하고 정해진 장소와 시간에 버릴 수 있습니까?", prompt: "분리배출, 음식물 처리와 배출 규칙 수행 여부" },
    ],
  },
  {
    title: "취미와 지적 관심",
    items: [
      { id: "reading", question: "독서·신문·TV 프로그램에 관심을 갖고 내용을 이해합니까?", prompt: "관심 감소, 줄거리 이해와 대화 참여 변화" },
      { id: "games", question: "바둑·화투·카드·퍼즐 같은 규칙 있는 취미를 계속할 수 있습니까?", prompt: "규칙 이해, 차례 지키기, 전략과 계산 능력 변화" },
      { id: "exercise", question: "산책이나 운동을 스스로 계획하고 지속합니까?", prompt: "빈도, 준비, 길 찾기와 보호자 동행 필요 여부" },
      { id: "craft-garden", question: "뜨개질·수예·목공·화초 가꾸기 같은 익숙한 취미를 유지합니까?", prompt: "도구 사용, 순서, 완성도와 화초 관리 실패 사례" },
      { id: "meaningful-activity", question: "집 안에서 의미 있는 활동 없이 대부분 누워 있거나 가만히 지냅니까?", prompt: "하루 중 활동 시간과 스스로 시작하는 행동의 정도" },
    ],
  },
] as const;

const homeScoreExamples = [
  { score: "0", criterion: "집안생활·취미·지적 관심이 병전 수준으로 정상 유지", example: "정상이세요." },
  { score: "0.5", criterion: "집안일이나 취미활동의 관심과 수행에 경미하지만 분명한 저하", example: "집안일과 취미에 대한 관심이 조금씩 줄어들었어요." },
  { score: "1", criterion: "집안활동에 분명한 장애가 있고 바둑 같은 복잡한 취미는 수행하지 못함", example: "예전에는 바둑을 두고 화초를 키웠지만 이제는 하지 못하고 화초도 모두 말라 죽었어요." },
  { score: "2", criterion: "아주 간단한 집안일만 가능하고 관심과 흥미가 매우 제한됨", example: "집에서 간단한 청소를 겨우 하는 정도예요." },
  { score: "3", criterion: "집 안에서 의미 있는 기능이나 활동을 수행하지 못함", example: "집 안에서 거의 누워서만 지내요." },
] as const;

const careCaregiverGroups = [
  {
    title: "세수·목욕과 자발성",
    items: [
      { id: "washing", question: "세수를 혼자서 순서에 맞게 할 수 있습니까?", prompt: "세면도구 준비, 비누·수건 사용과 마무리 도움 여부" },
      { id: "bathing", question: "목욕이나 샤워를 혼자 안전하게 할 수 있습니까?", prompt: "물 온도 조절, 씻는 순서, 넘어짐 위험과 직접 도움 정도" },
      { id: "initiative", question: "씻거나 속옷을 갈아입으라고 말하지 않아도 스스로 합니까?", prompt: "말로 권고 / 반복 지시 / 직접 도움 중 필요한 수준" },
      { id: "grooming", question: "양치·면도·머리 빗기 등 몸치장을 스스로 합니까?", prompt: "도구 선택, 빠뜨리는 과정과 마무리 상태" },
    ],
  },
  {
    title: "옷 입기와 개인 소지품",
    items: [
      { id: "dressing", question: "옷을 혼자 골라 입고 벗을 수 있습니까?", prompt: "계절과 상황에 맞는 선택, 앞뒤·안팎 구분 여부" },
      { id: "fasteners", question: "단추·지퍼·벨트·신발끈을 스스로 사용할 수 있습니까?", prompt: "말로 알려주기 또는 손으로 직접 도와야 하는 정도" },
      { id: "belongings", question: "안경·보청기·틀니 등 개인 소지품을 적절히 사용하고 보관합니까?", prompt: "분실, 엉뚱한 사용, 세척과 보관 도움 여부" },
    ],
  },
  {
    title: "화장실·실금과 식사",
    items: [
      { id: "toileting", question: "화장실을 혼자 찾아 사용하고 뒤처리할 수 있습니까?", prompt: "옷 내리기, 닦기, 물 내리기, 손 씻기 도움 여부" },
      { id: "continence", question: "대소변 실수나 기저귀 사용이 있습니까?", prompt: "빈도, 낮·밤 차이, 화장실 유도와 기저귀 교환 필요 정도" },
      { id: "eating", question: "수저를 사용해 식사를 혼자 할 수 있습니까?", prompt: "음식 자르기, 흘림, 삼킴, 먹여주기 필요 여부" },
      { id: "inappropriate", question: "위생이나 화장실 사용에서 부적절한 행동이 나타납니까?", prompt: "변기에서 손 씻기, 성인용 기저귀를 잘못 착용하는 등 실제 사례" },
    ],
  },
] as const;

const careScoreExamples = [
  { score: "0", criterion: "개인위생·몸치장·화장실 사용이 정상", example: "정상이세요." },
  { score: "1", criterion: "가끔 개인위생에 대한 말로 된 권고나 확인이 필요", example: "단추를 잘못 채울 때가 있고, 샤워하라고 말해주어야 해요." },
  { score: "2", criterion: "옷 입기·개인위생·개인 소지품 유지에 직접적인 도움이 필요", example: "옷 입기와 샤워를 옆에서 조금씩 도와드려야 해요." },
  { score: "3", criterion: "개인위생과 몸치장에 많은 도움이 필요하고 자주 실금함", example: "성인용 기저귀를 사용하고 식사는 먹여드려야 해요." },
] as const;

// Global CDR follows the WashU scoring rules; see ./cdr-scoring.ts and tests/cdr-scoring.test.mjs.
function globalCdr(scores: Record<string, Score | null>): Score | null {
  return globalCdrFromRecord(scores, domains.slice(1).map((d) => d.key));
}

function CdrScoreboard({ scores, cdrSb, global, deliriumAlert }: { scores: Record<string, Score | null>; cdrSb: number | null; global: Score | null; deliriumAlert: boolean }) {
  const rated = domains.filter((d) => scores[d.key] !== null && scores[d.key] !== undefined);
  const partial = rated.reduce((sum, d) => sum + (scores[d.key] ?? 0), 0);
  const complete = rated.length === domains.length;
  const stage = cdrSbStageIndex(cdrSb);
  return (
    <div className={`cdr-board${complete ? " complete" : ""}`} aria-live="polite">
      <div className="cdr-board-metric">
        <span>CDR-SB</span>
        <strong>{rated.length ? partial : "—"}<small>/ 18</small></strong>
        <p>{complete ? (stage >= 0 ? `${CDR_SB_STAGES[stage].label} 범위` : "") : rated.length ? `${rated.length}/6 영역 부분합` : "미평가"}</p>
      </div>
      <div className="cdr-board-metric primary">
        <span>Global CDR</span>
        <strong>{global ?? "—"}</strong>
        <p>{global !== null ? GLOBAL_CDR_LABELS[global] : `${rated.length}/6 영역 평가 · 6개 모두 평가해야 판정됩니다`}</p>
      </div>
      <div className="cdr-board-stages">
        <span>CDR-SB 단계 <small>O&apos;Bryant 2008 · 참고용</small></span>
        <ol>
          {CDR_SB_STAGES.map((s, i) => (
            <li key={s.range} className={i === stage ? "active" : undefined} aria-current={i === stage ? "true" : undefined}><b>{s.range}</b>{s.label}</li>
          ))}
        </ol>
        {deliriumAlert && <p className="cdr-board-warning" role="alert">4AT ≥4: 섬망이 해결될 때까지 점수 해석을 보류하세요.</p>}
      </div>
    </div>
  );
}

const DRAFT_KEY = "jnuh-dementia-assessment-draft-v1";

const UI_PREFS_KEY = "cdr-ui-prefs";
const navShortTitle: Record<string, string> = { memory: "기억", orientation: "지남", judgment: "판단", community: "사회", home: "집안", care: "위생" };
const navSections = ["patient-info", "history", "cerad", "four-at", "gds", "cdr", "function", "ddx", "diagnosis", "medication", "treatment", "result"];
const THEME_KEY = "jnuh-psy-theme"; // shared with jnuhpsy.com/dx

export default function Home() {
  const [gdsScore, setGdsScore] = useState<number | null>(null);
  const [activeDomain, setActiveDomain] = useState(domains[0].key);
  const selectDomainInPlace = (key: string) => {
    if (key === activeDomain) return;
    const { scrollX, scrollY } = window;
    const tabsBottom = document.querySelector(".domain-tabs")?.getBoundingClientRect().bottom ?? 0;
    // Commit the height change before restoring the viewport. Instant scrolling
    // overrides the page's smooth anchor navigation and browser scroll anchoring.
    flushSync(() => setActiveDomain(key));
    const panel = document.getElementById(`cdr-${key}`);
    // A sticky tab may be clicked far down an expanded questionnaire. Keep
    // the new panel below the same tab bar instead of landing in the results.
    const panelTop = panel ? panel.getBoundingClientRect().top + window.scrollY : scrollY;
    const top = Math.min(scrollY, Math.max(0, panelTop - tabsBottom));
    window.scrollTo({ left: scrollX, top, behavior: "instant" });
  };
  const handleDomainTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number;
    switch (event.key) {
      case "ArrowLeft": nextIndex = (index + domains.length - 1) % domains.length; break;
      case "ArrowRight": nextIndex = (index + 1) % domains.length; break;
      case "Home": nextIndex = 0; break;
      case "End": nextIndex = domains.length - 1; break;
      default: return;
    }

    event.preventDefault();
    const key = domains[nextIndex].key;
    selectDomainInPlace(key);
    const tab = document.getElementById(`cdr-tab-${key}`);
    tab?.focus({ preventScroll: true });
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const [scores, setScores] = useState<Record<string, Score | null>>(
    Object.fromEntries(domains.map((d) => [d.key, null]))
  );
  const [patientInterviewAnswers, setPatientInterviewAnswers] = useState<Record<string, string>>({});
  const [patientInterviewChecks, setPatientInterviewChecks] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [memoryChecks, setMemoryChecks] = useState<Record<string, boolean>>({});
  const [memoryAnswers, setMemoryAnswers] = useState<Record<string, string>>({});
  const [orientationChecks, setOrientationChecks] = useState<Record<string, boolean>>({});
  const [orientationAnswers, setOrientationAnswers] = useState<Record<string, string>>({});
  const [judgmentChecks, setJudgmentChecks] = useState<Record<string, boolean>>({});
  const [judgmentAnswers, setJudgmentAnswers] = useState<Record<string, string>>({});
  const [communityChecks, setCommunityChecks] = useState<Record<string, boolean>>({});
  const [communityAnswers, setCommunityAnswers] = useState<Record<string, string>>({});
  const [homeChecks, setHomeChecks] = useState<Record<string, boolean>>({});
  const [homeAnswers, setHomeAnswers] = useState<Record<string, string>>({});
  const [careChecks, setCareChecks] = useState<Record<string, boolean>>({});
  const [careAnswers, setCareAnswers] = useState<Record<string, string>>({});
  const [ddx, setDdx] = useState<DdxState>({});
  const [history, setHistory] = useState<HistoryState>({});
  const [func, setFunc] = useState<FunctionState>({});
  const [treatment, setTreatment] = useState<TreatmentState>({});
  const [ncd, setNcd] = useState<NcdState>({});
  const interviewByDomain: Record<string, { groups: typeof memoryCaregiverGroups | typeof orientationCaregiverGroups | typeof judgmentCaregiverGroups | typeof communityCaregiverGroups | typeof homeCaregiverGroups | typeof careCaregiverGroups; examples: readonly { score: string; criterion: string; example: string }[]; checks: Record<string, boolean>; answers: Record<string, string>; onCheck: (id: string, value: boolean) => void; onAnswer: (id: string, value: string) => void }> = {
    memory: { groups: memoryCaregiverGroups, examples: memoryScoreExamples, checks: memoryChecks, answers: memoryAnswers, onCheck: (id, value) => setMemoryChecks(previous => ({ ...previous, [id]: value })), onAnswer: (id, value) => setMemoryAnswers(previous => ({ ...previous, [id]: value })) },
    orientation: { groups: orientationCaregiverGroups, examples: orientationScoreExamples, checks: orientationChecks, answers: orientationAnswers, onCheck: (id, value) => setOrientationChecks(previous => ({ ...previous, [id]: value })), onAnswer: (id, value) => setOrientationAnswers(previous => ({ ...previous, [id]: value })) },
    judgment: { groups: judgmentCaregiverGroups, examples: judgmentScoreExamples, checks: judgmentChecks, answers: judgmentAnswers, onCheck: (id, value) => setJudgmentChecks(previous => ({ ...previous, [id]: value })), onAnswer: (id, value) => setJudgmentAnswers(previous => ({ ...previous, [id]: value })) },
    community: { groups: communityCaregiverGroups, examples: communityScoreExamples, checks: communityChecks, answers: communityAnswers, onCheck: (id, value) => setCommunityChecks(previous => ({ ...previous, [id]: value })), onAnswer: (id, value) => setCommunityAnswers(previous => ({ ...previous, [id]: value })) },
    home: { groups: homeCaregiverGroups, examples: homeScoreExamples, checks: homeChecks, answers: homeAnswers, onCheck: (id, value) => setHomeChecks(previous => ({ ...previous, [id]: value })), onAnswer: (id, value) => setHomeAnswers(previous => ({ ...previous, [id]: value })) },
    care: { groups: careCaregiverGroups, examples: careScoreExamples, checks: careChecks, answers: careAnswers, onCheck: (id, value) => setCareChecks(previous => ({ ...previous, [id]: value })), onAnswer: (id, value) => setCareAnswers(previous => ({ ...previous, [id]: value })) },
  };
  const emptyPatient = () => ({
    id: "", date: new Date().toISOString().slice(0, 10), examiner: "", age: "", sex: "", education: "", handedness: "",
    mmse: "", kiadl: "", reference: "",
    depressionScale: "", depressionScore: "", ceradDate: "", ceradFluency: "", ceradNaming: "",
    ceradMmse: "", ceradWordMemory: "", ceradWordRecall: "", ceradWordRecognition: "",
    ceradPraxis: "", ceradPraxisRecall: "", ceradNotes: "",
    ceradSupermarket: "", ceradTrailA: "", ceradTrailB: "", ceradStroopWord: "", ceradStroopColor: "",
    medicationDx: "" as MedicationDx, medicationDxManual: "", includeEvidence: "", ceradSkipped: "",
  });
  const [patient, setPatient] = useState(emptyPatient);
  const [copied, setCopied] = useState(false);
  useAutoGrowTextareas();
  // Display preferences (not patient data): kept in localStorage across visits.
  const [cdrMode, setCdrMode] = useState<"brief" | "guide">("brief");
  const [hideHelp, setHideHelp] = useState(false);
  const [briefCopy, setBriefCopy] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // The inline script in layout.tsx already set data-theme before paint.
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);
  const [activeSection, setActiveSection] = useState("patient-info");
  const navRef = useRef<HTMLElement>(null);
  const [navFade, setNavFade] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      // The active section is the last one whose top is in the upper third of the viewport.
      let current = navSections[0];
      for (const id of navSections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= Math.max(140, window.innerHeight * 0.35)) current = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = "result";
      setActiveSection(current);
      const nav = navRef.current;
      setNavFade(!!nav && nav.scrollHeight - nav.clientHeight - nav.scrollTop > 4);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const nav = navRef.current;
    nav?.addEventListener("scroll", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      nav?.removeEventListener("scroll", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { window.localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
  };
  const prefsLoaded = useRef(false);
  useEffect(() => {
    try {
      const prefs = JSON.parse(window.localStorage.getItem(UI_PREFS_KEY) ?? "{}");
      /* eslint-disable react-hooks/set-state-in-effect */
      if (prefs.cdrMode === "guide") setCdrMode("guide");
      if (prefs.hideHelp === true) setHideHelp(true);
      if (prefs.briefCopy === true) setBriefCopy(true);
      /* eslint-enable react-hooks/set-state-in-effect */
    } catch {
      // Storage unavailable: use defaults.
    }
    prefsLoaded.current = true;
  }, []);
  useEffect(() => {
    if (!prefsLoaded.current) return;
    try { window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify({ cdrMode, hideHelp, briefCopy })); } catch { /* ignore */ }
  }, [cdrMode, hideHelp, briefCopy]);
  const draftLoaded = useRef(false);
  const draft = {
    version: 1, gdsScore, activeDomain, scores, notes, patient,
    patientInterviewAnswers, patientInterviewChecks,
    memoryChecks, memoryAnswers, orientationChecks, orientationAnswers,
    judgmentChecks, judgmentAnswers, communityChecks, communityAnswers,
    homeChecks, homeAnswers, careChecks, careAnswers, ddx, history, func, treatment, ncd,
  };
  const draftJson = JSON.stringify(draft);
  const hasContent = gdsScore !== null
    || Object.values(scores).some((v) => v !== null)
    || [notes, patientInterviewAnswers, memoryAnswers, orientationAnswers, judgmentAnswers, communityAnswers, homeAnswers, careAnswers]
      .some((record) => Object.values(record).some((v) => v?.trim()))
    || [patientInterviewChecks, memoryChecks, orientationChecks, judgmentChecks, communityChecks, homeChecks, careChecks]
      .some((record) => Object.values(record).some(Boolean))
    || ddxHasContent(ddx)
    || historyHasContent(history)
    || functionHasContent(func)
    || treatmentHasContent(treatment)
    || ncdHasContent(ncd)
    || Object.entries(patient).some(([key, v]) => key !== "date" && String(v).trim() !== "");

  // Restore a draft kept in this browser tab (sessionStorage: survives reload, cleared when the tab closes).
  // Storage is only readable after hydration, so restoring state inside a mount effect is intended here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_KEY);
      const saved = raw ? JSON.parse(raw) : null;
      if (saved && saved.version === 1) {
        const savedScores: Record<string, Score | null> = { ...Object.fromEntries(domains.map((d) => [d.key, null])), ...(saved.scores ?? {}) };
        domains.forEach((d) => {
          const v = savedScores[d.key];
          if (v !== null && !allowedScores(d.key).includes(v as Score)) savedScores[d.key] = null;
        });
        setGdsScore(typeof saved.gdsScore === "number" && saved.gdsScore >= 1 && saved.gdsScore <= 7 ? saved.gdsScore : null);
        if (domains.some((d) => d.key === saved.activeDomain)) setActiveDomain(saved.activeDomain);
        setScores(savedScores);
        setNotes(saved.notes ?? {});
        setPatient({ ...emptyPatient(), ...(saved.patient ?? {}) });
        setPatientInterviewAnswers(saved.patientInterviewAnswers ?? {});
        setPatientInterviewChecks(saved.patientInterviewChecks ?? {});
        setMemoryChecks(saved.memoryChecks ?? {}); setMemoryAnswers(saved.memoryAnswers ?? {});
        setOrientationChecks(saved.orientationChecks ?? {}); setOrientationAnswers(saved.orientationAnswers ?? {});
        setJudgmentChecks(saved.judgmentChecks ?? {}); setJudgmentAnswers(saved.judgmentAnswers ?? {});
        setCommunityChecks(saved.communityChecks ?? {}); setCommunityAnswers(saved.communityAnswers ?? {});
        setHomeChecks(saved.homeChecks ?? {}); setHomeAnswers(saved.homeAnswers ?? {});
        setCareChecks(saved.careChecks ?? {}); setCareAnswers(saved.careAnswers ?? {});
        setDdx(saved.ddx && typeof saved.ddx === "object" ? saved.ddx : {});
        setHistory(saved.history && typeof saved.history === "object" ? saved.history : {});
        setFunc(saved.func && typeof saved.func === "object" ? saved.func : {});
        setTreatment(saved.treatment && typeof saved.treatment === "object" ? saved.treatment : {});
        setNcd(saved.ncd && typeof saved.ncd === "object" ? saved.ncd : {});
      }
    } catch {
      // Storage unavailable or corrupted: start empty.
    }
    draftLoaded.current = true;
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!draftLoaded.current) return;
    try {
      if (hasContent) window.sessionStorage.setItem(DRAFT_KEY, draftJson);
      else window.sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Storage full or blocked: keep working without the draft.
    }
  }, [draftJson, hasContent]);

  useEffect(() => {
    if (!hasContent) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasContent]);
  const cdrSb = Object.values(scores).every((v) => v !== null)
    ? Object.values(scores).reduce<number>((sum, v) => sum + (v ?? 0), 0)
    : null;
  const global = useMemo(() => globalCdr(scores), [scores]);
  const mmseText = patient.mmse.trim();
  const mmseNumber = mmseText === "" ? null : Number(mmseText);
  const mmseInvalid = mmseNumber !== null && !(Number.isInteger(mmseNumber) && mmseNumber >= 0 && mmseNumber <= 30);
  const mmse = mmseInvalid ? null : mmseNumber;
  const depressionMax = patient.depressionScale === "S-GDS" ? 15 : 30;
  const depressionText = patient.depressionScore.trim();
  const depressionInvalid = depressionText !== "" && !(Number.isInteger(Number(depressionText)) && Number(depressionText) >= 0 && Number(depressionText) <= depressionMax);
  const ageText = patient.age.trim();
  const ageNumber = ageText === "" ? null : Number(ageText);
  const ageInvalid = ageNumber !== null && !(Number.isInteger(ageNumber) && ageNumber >= 18 && ageNumber <= 110);
  const age = ageInvalid ? null : ageNumber;
  const educationText = patient.education.trim();
  const educationInvalid = educationText !== "" && !(Number.isInteger(Number(educationText)) && Number(educationText) >= 0 && Number(educationText) <= 30);
  const depressionInput = { scale: patient.depressionScale, score: patient.depressionScale && depressionText !== "" && !depressionInvalid ? Number(depressionText) : null };
  const fourAt = fourAtScore(ddx);
  const updateDdx = (id: string, value: string) => setDdx((previous) => {
    const next = { ...previous };
    if (value === "") delete next[id]; else next[id] = value;
    return next;
  });
  const deliriumAlert = fourAt !== null && fourAt.score >= 4;
  const ddxFlagCount = ddxFlags(ddx, depressionInput, age).filter((f) => f.level !== "info").length;
  const medicationReady = mmse !== null && (gdsScore !== null || global !== null);
  const historyContext = useMemo(() => ({ age, globalCdr: global, ddx }), [age, global, ddx]);
  const historyFlagCount = historyFlags(history, historyContext).filter((f) => f.level !== "info").length;
  const functionContext = useMemo(() => ({
    now: { date: patient.date, mmse, cdrSb, globalCdr: global, gds: gdsScore },
    ddx, antipsychotic: history["med-antipsychotic"] === "1",
  }), [patient.date, mmse, cdrSb, global, gdsScore, ddx, history]);
  const functionFlagCount = functionFlags(func, functionContext).filter((f) => f.level !== "info").length;
  const depressionHigh = depressionInput.score !== null && (
    (depressionInput.scale === "S-GDS" && depressionInput.score >= 8) || (depressionInput.scale === "GDS-K" && depressionInput.score >= 18));
  const treatmentContext = useMemo(() => ({ globalCdr: global, history, fn: func, ddx, depressionHigh }), [global, history, func, ddx, depressionHigh]);
  const treatmentPendingCount = treatmentPending(treatment, treatmentContext);
  const updateNcd = (id: string, value: string) => setNcd((previous) => {
    const next = { ...previous };
    if (value === "") delete next[id]; else next[id] = value;
    return next;
  });
  const kiadlText = patient.kiadl.trim();
  const kiadl = kiadlText !== "" && Number.isFinite(Number(kiadlText)) && Number(kiadlText) >= 0 && Number(kiadlText) <= 3 ? Number(kiadlText) : null;
  const ncdContext = useMemo(() => ({
    z: Object.fromEntries(ceradTests.map(({ key }) => {
      const t = patient[key].trim();
      return [key, t !== "" && Number.isFinite(Number(t)) ? Number(t) : null];
    })),
    ceradSkipped: patient.ceradSkipped === "1",
    kiadl,
    cdr: { community: scores.community, home: scores.home, care: scores.care, global },
    barthel: barthelScore(func)?.score ?? null,
    fourAt: fourAt?.score ?? null,
    depressionHigh,
    ddxDepression: depressionItems.filter((i) => ddx[i.id] === "1").length,
    ddx, history,
  }), [patient, kiadl, scores, global, func, fourAt, depressionHigh, ddx, history]);
  const hintInput = {
    gds: gdsScore, cdr: scores, global, mmse, z: ncdContext.z, ceradSkipped: ncdContext.ceradSkipped,
    kiadl, fourAt: fourAt?.score ?? null, depressionHigh, history,
  };
  // 08 진단's etiology drives 09 약제기준 unless the examiner picked a disease there.
  const ncdFinal = ncd["final"] || ncdDetermination(ncd, ncdContext).kind;
  const ncdEtiology = ncdFinal === "major" || ncdFinal === "mild" ? effectiveEtiology(ncd, ncdContext) : null;
  const ncdMedicationDx = ncdHasContent(ncd) ? etiologyMedicationDx(ncdEtiology) : null;
  const medicationLinked = patient.medicationDxManual !== "1" && ncdMedicationDx !== null;
  const medicationDx: MedicationDx = medicationLinked ? ncdMedicationDx : toMedicationDx(patient.medicationDx);
  const medicationDxLabel = medicationDxOptions.find((o) => o.value === medicationDx)?.label ?? "알츠하이머형 치매";
  const dlbSuspected = ddxFlags(ddx, depressionInput, age).some((f) => f.text.startsWith("DLB:"));
  const medicationRows = useMemo(() => scoreMedications({ mmse, gds: gdsScore, globalCdr: global, dx: medicationDx }), [mmse, gdsScore, global, medicationDx]);
  const result = useMemo(() => {
    const domainLines = domains.reduce<string[]>((lines, d) => {
      const v = scores[d.key];
      const note = notes[d.key]?.trim();
      if (v === null && !note) return lines;
      if (lines.length) lines.push("");
      lines.push(`- ${d.title}: ${v !== null ? v : "미평가"}`);
      if (note) lines.push(`  관찰 기록: ${note}`);
      return lines;
    }, []);
    const memoryInterviewLines = memoryCaregiverGroups.flatMap((group) =>
      group.items
        .filter((item) => memoryChecks[item.id] || memoryAnswers[item.id]?.trim())
        .map((item) => `- ${item.question}${memoryAnswers[item.id]?.trim() ? ` | ${memoryAnswers[item.id].trim()}` : ""}`)
    );
    const orientationInterviewLines = orientationCaregiverGroups.flatMap((group) =>
      group.items
        .filter((item) => orientationChecks[item.id] || orientationAnswers[item.id]?.trim())
        .map((item) => `- ${item.question}${orientationAnswers[item.id]?.trim() ? ` | ${orientationAnswers[item.id].trim()}` : ""}`)
    );
    const judgmentInterviewLines = judgmentCaregiverGroups.flatMap((group) =>
      group.items
        .filter((item) => judgmentChecks[item.id] || judgmentAnswers[item.id]?.trim())
        .map((item) => `- ${item.question}${judgmentAnswers[item.id]?.trim() ? ` | ${judgmentAnswers[item.id].trim()}` : ""}`)
    );
    const communityInterviewLines = communityCaregiverGroups.flatMap((group) =>
      group.items
        .filter((item) => communityChecks[item.id] || communityAnswers[item.id]?.trim())
        .map((item) => `- ${item.question}${communityAnswers[item.id]?.trim() ? ` | ${communityAnswers[item.id].trim()}` : ""}`)
    );
    const homeInterviewLines = homeCaregiverGroups.flatMap((group) =>
      group.items
        .filter((item) => homeChecks[item.id] || homeAnswers[item.id]?.trim())
        .map((item) => `- ${item.question}${homeAnswers[item.id]?.trim() ? ` | ${homeAnswers[item.id].trim()}` : ""}`)
    );
    const careInterviewLines = careCaregiverGroups.flatMap((group) =>
      group.items
        .filter((item) => careChecks[item.id] || careAnswers[item.id]?.trim())
        .map((item) => `- ${item.question}${careAnswers[item.id]?.trim() ? ` | ${careAnswers[item.id].trim()}` : ""}`)
    );
    const parts: string[] = ["[치매 중증도 평가]"];
    const addSection = (title: string, lines: string[]) => {
      if (!lines.length) return;
      parts.push("", title, ...lines);
    };

    const patientLines = [
      patient.id.trim() ? `대상자: ${patient.id.trim()}` : "",
      patient.date ? `평가일: ${patient.date}` : "",
      patient.examiner.trim() ? `평가자: ${patient.examiner.trim()}` : "",
      [age !== null ? `${age}세` : ageInvalid ? `나이 확인 필요 (${ageText})` : "", patient.sex, educationText !== "" ? `교육 ${educationText}년${educationInvalid ? " (확인 필요)" : ""}` : "", patient.handedness].filter(Boolean).join(" · "),
      mmse !== null ? `MMSE: ${mmse} / 30` : mmseInvalid ? `MMSE: 입력값 확인 필요 (${mmseText})` : "",
      patient.kiadl !== "" ? `K-IADL: ${patient.kiadl}` : "",
      patient.depressionScale && depressionText !== "" ? `${patient.depressionScale}: ${depressionText} / ${depressionMax}${depressionInvalid ? " (입력값 확인 필요)" : ""}` : "",
      patient.reference.trim() ? `참고사항: ${patient.reference.trim()}` : "",
    ].filter(Boolean);
    if (patientLines.length) parts.push(...patientLines);
    historyResultSections(history, historyContext).forEach(([title, lines]) => addSection(title, lines));

    const ceradLines = [
      patient.ceradDate ? `검사일: ${patient.ceradDate}` : "",
      ...ceradTests.map(({ key, label }) => patient[key].trim() ? `${label} z-score: ${patient[key].trim()}` : ""),
      patient.ceradNotes.trim() ? `CERAD 종합소견: ${patient.ceradNotes.trim()}` : "",
    ].filter(Boolean);
    addSection("[CERAD 결과]", patient.ceradSkipped === "1" ? ["이번 평가에서 시행하지 않음"] : ceradLines);

    const gdsLines = [
      gdsScore !== null ? `GDS(Global Deterioration Scale): ${gdsScore} (${gds[gdsScore - 1][0]})` : "",
      notes.gds?.trim() ? `GDS 소견: ${notes.gds.trim()}` : "",
    ].filter(Boolean);
    addSection("[GDS 평가]", gdsLines);
    addSection("[CDR 영역별 평가]", domainLines);
    addSection("[CDR 기억력 보호자 면담]", memoryInterviewLines);
    addSection("[CDR 지남력 보호자 면담]", orientationInterviewLines);
    addSection("[CDR 판단력과 문제해결 보호자 면담]", judgmentInterviewLines);
    addSection("[CDR 사회활동 보호자 면담]", communityInterviewLines);
    addSection("[CDR 집안생활과 취미 보호자 면담]", homeInterviewLines);
    addSection("[CDR 위생 및 몸치장 보호자 면담]", careInterviewLines);

    domains.forEach(d => addSection(`[CDR ${d.title} 환자 면담]`, patientAnswerLines(d.key, patientInterviewChecks, patientInterviewAnswers)));

    if (cdrSb !== null && global !== null) {
      addSection("[CDR 결과]", [
        `CDR-SB: ${cdrSb} / 18`,
        `Global CDR: ${global}`,
        ...(deliriumAlert ? ["※ 4AT상 섬망 가능성: 섬망 해결 후 재평가 필요"] : []),
      ]);
    }
    if (gdsScore !== null || (cdrSb !== null && global !== null)) {
      addSection("[중증도 참고치]", [
        "GDS: MCI 3 / 치매 4–7",
        "CDR-SB: MCI 0.5–4.0 / 치매 4.5–18.0",
        "Global CDR: MCI 0.5 / 치매 1–3",
      ]);
    }
    functionResultSections(func, functionContext).forEach(([title, lines]) => addSection(title, lines));
    if (briefCopy) {
      // 간단 복사: drop 07–09. 4AT belongs to section 03 and stays; picked 감별 요약 lines are kept.
      ddxResultSections(ddx, depressionInput, age).filter(([title]) => title === "[섬망 선별 · 4AT]").forEach(([title, lines]) => addSection(title, lines));
      addSection("[감별진단 요약]", ddxSummaryLines(ddx, depressionInput, age, ddxPicks(ddx)));
    } else {
      ddxResultSections(ddx, depressionInput, age).forEach(([title, lines]) => addSection(title, lines));
    }
    const ncdSection = ncdResultSection(ncd, ncdContext);
    if (ncdSection) addSection(...ncdSection);
    if (medicationReady && !briefCopy) {
      addSection(`[약제 급여기준 참고 · ${medicationDxLabel}]`, medicationRows.map((m) =>
        `- ${m.name}: ${m.status === "na" ? "급여 기준 없음" : `초회 점수 기준 ${medicationStatusLabel(m.status)}`}`
      ));
    }
    if (patient.includeEvidence === "1" && !briefCopy) addSection(`[치료약제 근거 참고 · ${medicationDxLabel}]`, evidenceResultLines(medicationDx));
    if (!briefCopy) treatmentResultSections(treatment, treatmentContext).forEach(([title, lines]) => addSection(title, lines));
    if (notes.overall?.trim()) {
      addSection("[종합 소견]", [notes.overall.trim()]);
    }
    parts.push("", "※ 임상 면담을 보조하는 기록이며, 최종 진단은 평가자가 임상 정보를 종합하여 판단합니다.");
    return parts.join("\n");
  }, [patientInterviewAnswers, patientInterviewChecks, scores, notes, patient, gdsScore, cdrSb, global, medicationReady, medicationRows, medicationDx, medicationDxLabel, mmse, mmseInvalid, mmseText, depressionText, depressionMax, depressionInvalid, memoryChecks, memoryAnswers, orientationChecks, orientationAnswers, judgmentChecks, judgmentAnswers, communityChecks, communityAnswers, homeChecks, homeAnswers, careChecks, careAnswers, ddx, depressionInput.scale, depressionInput.score, deliriumAlert, history, historyContext, func, functionContext, treatment, treatmentContext, age, ageInvalid, ageText, educationText, educationInvalid, briefCopy, ncd, ncdContext]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result);
    } catch {
      window.alert("클립보드에 복사하지 못했습니다. 아래 '복사될 텍스트 미리보기'에서 직접 선택해 복사하세요.");
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  const exportText = async () => {
    const blob = new Blob([result], { type: "text/plain;charset=utf-8" });
    const date = (patient.date || new Date().toISOString().slice(0, 10)).replaceAll("-", "");
    const subject = patient.id.trim().replace(/[^0-9A-Za-z가-힣_-]+/g, "-");
    const fileName = `${date}${subject ? ` ${subject}` : ""}.txt`;
    const saveFilePicker = (window as SaveFilePickerWindow).showSaveFilePicker;

    if (saveFilePicker) {
      try {
        const handle = await saveFilePicker({
          suggestedName: fileName,
          types: [{ description: "텍스트 파일", accept: { "text/plain": [".txt"] } }],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };
  const reset = () => {
    if (!window.confirm("작성한 평가 내용을 모두 초기화할까요?")) return;
    try { window.sessionStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    setGdsScore(null);
    setScores(Object.fromEntries(domains.map((d) => [d.key, null])));
    setNotes({});
    setPatientInterviewAnswers({});
    setPatientInterviewChecks({});
    setMemoryChecks({});
    setMemoryAnswers({});
    setOrientationChecks({});
    setOrientationAnswers({});
    setJudgmentChecks({});
    setJudgmentAnswers({});
    setCommunityChecks({});
    setCommunityAnswers({});
    setHomeChecks({});
    setHomeAnswers({});
    setCareChecks({});
    setCareAnswers({});
    setDdx({});
    setHistory({});
    setFunc({});
    setTreatment({});
    setNcd({});
    setPatient(emptyPatient());
    fitAllTextareas();
  };

  return (
    <main className={hideHelp ? "hide-help" : undefined}>
      <header className="topbar">
        <div className="topbar-left">
          <a className="brand" href="#top" aria-label="평가 시작으로 이동">
            <img className="brand-emblem" src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/jnuh-emblem.jpg`} alt="제주대학교병원 엠블럼" />
            <span><b>JNUH</b> PSY</span>
          </a>
          <h1 className="app-title">치매 중증도 평가</h1>
        </div>
        <div className="topbar-actions">
          <button type="button" role="switch" aria-checked={theme === "dark"} aria-label="다크 모드" title={theme === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"} className="theme-toggle" onClick={toggleTheme}>
            <svg className="theme-icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            <svg className="theme-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
          </button>
          <button type="button" role="switch" aria-checked={!hideHelp} className="help-switch" aria-label="설명 표시" onClick={() => setHideHelp((v) => !v)} title="섹션 설명, 작성 안내와 판단 포인트·주의점 카드를 표시하거나 숨깁니다">
            <i aria-hidden="true" /><span>설명</span>
          </button>
          <button type="button" className="topbar-reset" onClick={reset} title="작성한 평가 내용을 모두 지웁니다" aria-label="전체 초기화">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
            <span>초기화</span>
          </button>
          <a className="topbar-result" href="#result">결과</a>
        </div>
      </header>

      <div className="app-layout">
        <aside ref={navRef} className={`section-nav${navFade ? " fade-bottom" : ""}`} aria-label="평가 항목 바로가기" data-active={activeSection}>
          <p>평가 항목</p>
          <nav>
            {(() => {
              const name = patient.id.trim();
              const sexCode = patient.sex === "남" ? "M" : patient.sex === "여" ? "F" : "";
              const ageLabel = age !== null ? String(age) : "";
              const parts = [name, sexCode, ageLabel].filter(Boolean);
              return (
                <a className={`nav-patient${parts.length ? "" : " empty"}`} href="#patient-info" aria-label={parts.length ? `대상자 정보: ${parts.join(", ")}` : "대상자 정보 미입력"}>
                  {parts.length ? (
                    <>
                      <strong>{name || "이름 미입력"}</strong>
                      {(sexCode || ageLabel) && <small>{[sexCode, ageLabel].filter(Boolean).join(" / ")}</small>}
                    </>
                  ) : <strong>대상자 정보 미입력</strong>}
                </a>
              );
            })()}
            <a href="#patient-info"><span>01</span>평가정보</a>
            <a href="#history"><span>01a</span>병력{historyFlagCount > 0 && <b className="nav-ddx-count" aria-label={`확인할 사항 ${historyFlagCount}개`}>{historyFlagCount}</b>}</a>
            <a href="#cerad" onClick={() => {
              const panel = document.getElementById("cerad-panel");
              if (panel instanceof HTMLDetailsElement) panel.open = true;
            }}><span>02</span>CERAD</a>
            <a href="#four-at"><span>03</span>4AT 섬망 선별</a>
            <a href="#gds"><span>04</span>GDS</a>
            <div className="nav-cdr">
              <a href="#cdr"><span>05</span>CDR 영역별</a>
              <div className="nav-cdr-chips">
                {domains.map((domain) => (
                  <a className="nav-subitem" href="#cdr" key={domain.key} title={domain.title} onClick={() => setActiveDomain(domain.key)}><span>{navShortTitle[domain.key]}</span><b className={`nav-domain-score${scores[domain.key] === null ? " unscored" : ""}`} aria-label={scores[domain.key] === null ? `${domain.title} 미평가` : `${domain.title} CDR ${scores[domain.key]}점`}>{scores[domain.key] ?? "—"}</b></a>
                ))}
              </div>
            </div>
            <a href="#function"><span>06</span>기능·행동{functionFlagCount > 0 && <b className="nav-ddx-count" aria-label={`확인할 사항 ${functionFlagCount}개`}>{functionFlagCount}</b>}</a>
            <a href="#ddx"><span>07</span>감별진단{ddxFlagCount > 0 && <b className="nav-ddx-count" aria-label={`확인할 소견 ${ddxFlagCount}개`}>{ddxFlagCount}</b>}</a>
            <a href="#diagnosis"><span>08</span>진단</a>
            <a href="#medication"><span>09</span>약제기준</a>
            <a href="#treatment"><span>10</span>치료·관리{treatmentPendingCount > 0 && <b className="nav-ddx-count" aria-label={`정하지 않은 할 일 ${treatmentPendingCount}개`}>{treatmentPendingCount}</b>}</a>
            <a className="sidebar-result" href="#result"><span>11</span>결과</a>
          </nav>
        </aside>

        <div className="app-content">
      <section className="hero" id="top">
        <div>
          <p>면담에서 관찰한 기능을 선택하면 GDS, CDR-SB와 Global CDR을 한 번에 정리합니다.</p>
        </div>
        <div className="privacy"><span>●</span><div><strong>기기 내에서만 처리</strong><small>입력 내용은 서버로 전송되지 않습니다. 새로고침해도 이 탭에 임시 보관되며, 탭을 닫거나 전체 초기화하면 삭제됩니다.</small></div></div>
      </section>

      <section className="patient card nav-target" id="patient-info">
        <div className="section-title"><span>01</span><div><h2>평가 정보</h2><p>개인식별정보 대신 차트번호 사용을 권장합니다.</p></div></div>
        <div className="fields">
          <label>대상자 / 차트번호<input value={patient.id} onChange={(e) => setPatient({ ...patient, id: e.target.value })} placeholder="예: OPD-2026-001" /></label>
          <label>평가일<input type="date" value={patient.date} onChange={(e) => setPatient({ ...patient, date: e.target.value })} /></label>
          <label>평가자<input value={patient.examiner} onChange={(e) => setPatient({ ...patient, examiner: e.target.value })} placeholder="성명 또는 이니셜" /></label>
          <label>나이<input type="number" min="18" max="110" step="1" inputMode="numeric" aria-invalid={ageInvalid} value={patient.age} onChange={(e) => setPatient({ ...patient, age: e.target.value })} placeholder="만 나이" />
            {ageInvalid && <small className="field-error" role="alert">18–110 사이의 정수를 입력하세요.</small>}</label>
          <label>성별
            <select value={patient.sex} onChange={(e) => setPatient({ ...patient, sex: e.target.value })}>
              <option value="">선택</option><option value="남">남</option><option value="여">여</option>
            </select>
          </label>
          <label>교육연수<input type="number" min="0" max="30" step="1" inputMode="numeric" aria-invalid={educationInvalid} value={patient.education} onChange={(e) => setPatient({ ...patient, education: e.target.value })} placeholder="년 (무학 0)" />
            {educationInvalid && <small className="field-error" role="alert">0–30 사이의 정수를 입력하세요.</small>}
            <small className="field-help">MMSE·CERAD 규준은 나이·교육연수에 따라 다릅니다.</small></label>
          <label>손잡이
            <select value={patient.handedness} onChange={(e) => setPatient({ ...patient, handedness: e.target.value })}>
              <option value="">선택</option><option value="오른손잡이">오른손잡이</option><option value="왼손잡이">왼손잡이</option><option value="양손잡이">양손잡이</option>
            </select>
          </label>
          <label>MMSE 점수<input type="number" min="0" max="30" step="1" inputMode="numeric" aria-invalid={mmseInvalid} value={patient.mmse} onChange={(e) => setPatient({ ...patient, mmse: e.target.value })} placeholder="0–30" />
            {mmseInvalid && <small className="field-error" role="alert">0–30 사이의 정수를 입력하세요. 확인 전까지 약제 기준 대조에서 제외됩니다.</small>}</label>
          <label>K-IADL 점수
            <input type="number" min="0" max="3" step="0.01" inputMode="decimal" value={patient.kiadl} onChange={(e) => setPatient({ ...patient, kiadl: e.target.value })} placeholder="0–3" />
            <small className="field-help">참고 cut-off: &gt;0.40 (재표준화), 기존 기준 &gt;0.43</small>
          </label>
          <label>노인우울척도
            <select value={patient.depressionScale} onChange={(e) => setPatient({ ...patient, depressionScale: e.target.value, depressionScore: "" })}>
              <option value="">척도 선택</option>
              <option value="GDS-K">GDS-K (30문항)</option>
              <option value="S-GDS">S-GDS (15문항)</option>
            </select>
          </label>
          <label>노인우울척도 점수<input type="number" min="0" max={patient.depressionScale === "S-GDS" ? 15 : 30} inputMode="numeric" value={patient.depressionScore} onChange={(e) => setPatient({ ...patient, depressionScore: e.target.value })} placeholder={patient.depressionScale === "S-GDS" ? "0–15" : "0–30"} aria-invalid={depressionInvalid} />
            {depressionInvalid && <small className="field-error" role="alert">0–{depressionMax} 사이의 정수를 입력하세요.</small>}</label>
          <label className="field-wide">참고사항<textarea value={patient.reference} onChange={(e) => setPatient({ ...patient, reference: e.target.value })} placeholder="검사 상황, 협조도, 의뢰 사유 등 평가에 참고할 내용을 기록하세요. 병력은 아래 병력 섹션에 적습니다." /></label>
        </div>
      </section>

      <section className="assessment nav-target" id="history" aria-labelledby="history-heading">
        <div className="section-title"><span>01a</span><div><h2 id="history-heading">병력</h2><p>면담 내용을 먼저 서술하고, 아래 항목별 체크는 필요한 것만 표시하세요.{historyFlagCount > 0 ? ` 확인 사항 ${historyFlagCount}개` : ""}</p></div></div>
        <HistoryPanel value={history} context={historyContext} onChange={(id, value) => setHistory((previous) => {
          const next = { ...previous };
          if (value === "") delete next[id]; else next[id] = value;
          return next;
        })} />
      </section>

      <section className="assessment nav-target" id="cerad" aria-labelledby="cerad-heading">
        <div className="section-title"><span>02</span><div><h2 id="cerad-heading">CERAD 결과</h2><p>치매 감별에 중요한 인지영역 검사 결과를 기록합니다.</p></div></div>
        <GuideCard guide={sectionGuides.cerad} />
        <label className="skip-toggle"><input type="checkbox" checked={patient.ceradSkipped === "1"} onChange={(e) => setPatient({ ...patient, ceradSkipped: e.target.checked ? "1" : "" })} />이번 평가에서 CERAD를 시행하지 않음</label>
        {patient.ceradSkipped === "1" ? <p className="skip-note">결과 복사에는 ‘시행하지 않음’으로 기록됩니다. 입력해 둔 점수는 지워지지 않습니다.</p> : (
        <details className="cerad-panel" id="cerad-panel">
          <summary><strong>검사 점수 입력 및 프로파일</strong><b>펼치기</b></summary>
          <div className="cerad-body">
            <p>검사 보고서의 연령·성별·교육수준 교정 z-score를 입력하세요. 원점수·소요시간(초)은 입력하지 않습니다. 미시행 검사는 비워 두세요.</p>
            <div className="cerad-grid">
              <label>검사일<input type="date" value={patient.ceradDate} onChange={(e) => setPatient({ ...patient, ceradDate: e.target.value })} /></label>
            </div>
            {(["기본 검사 · J1–J8", "추가 검사 · 언어유창성 / 집행기능"] as const).map((group, groupIndex) => (
              <fieldset className="cerad-fieldset" key={group}>
                <legend>{group}</legend>
                <div className="cerad-grid">
                  {ceradTests.filter((test) => test.additional === !!groupIndex).map(({ key, label }) => (
                    <div className="cerad-test-field" key={key}>
                      <CeradTestHelp testKey={key} label={label} />
                      <label htmlFor={`${key}-score`} className="cerad-unit">z-score</label>
                      <input id={`${key}-score`} aria-label={`${label} z-score`} type="number" step="0.1" inputMode="decimal" value={patient[key]} onChange={(e) => setPatient({ ...patient, [key]: e.target.value })} placeholder="예: -1.25" />
                    </div>
                  ))}
                </div>
              </fieldset>
            ))}
            <p className="cerad-direction-note">길 만들기(TMT) 등 시간 기반 검사는 보고서에서 점수 방향을 확인하여, 높은 z-score가 좋은 수행을 뜻하도록 입력하세요. 원점수에서 z-score로 자동 환산하지 않습니다.</p>
            <p>검사 이름을 클릭하면 평가 기능과 해석 시 확인할 점이 펼쳐집니다. 설명은 연령·학력에 맞는 규준, 병력 및 다른 검사 결과와 함께 참고하세요.</p>
            <CeradProfile values={patient} />
            <p className="cerad-sources">설명 참고: <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10175144/" target="_blank" rel="noreferrer">CERAD 검사 개요</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3398459/" target="_blank" rel="noreferrer">구성회상 연구</a> · <a href="https://repository.niddk.nih.gov/public/study_document/Look_AHEAD_V9/Documents/MOP/Chapter_33b_Cognitive_Testing_07-01-2019.pdf" target="_blank" rel="noreferrer">TMT·Stroop 평가 프로토콜</a></p>
            <div className="cerad-grid">
              <label className="cerad-notes">CERAD 종합소견<textarea value={patient.ceradNotes} onChange={(e) => setPatient({ ...patient, ceradNotes: e.target.value })} placeholder="기억저장·인출 양상, 언어/시공간 기능, 연령·학력 교정 결과와 임상적 해석을 기록하세요." /></label>
            </div>
          </div>
        </details>
        )}
      </section>

      <section className="assessment nav-target" id="four-at" aria-labelledby="four-at-heading">
        <div className="section-title"><span>03</span><div><h2 id="four-at-heading">4AT 섬망 선별</h2><p>GDS·CDR 점수를 입력하기 전에 섬망 여부를 확인하세요.</p></div></div>
        <GuideCard guide={sectionGuides.fourAt} />
        <DeliriumScreening value={ddx} onChange={updateDdx} />
      </section>

      <section className="assessment nav-target" id="gds">
        <div className="section-title"><span>04</span><div><h2>GDS 단계</h2><p>Global Deterioration Scale(Reisberg) · 환자·보호자 면담을 종합해 가장 잘 부합하는 한 단계를 선택하세요. 노인우울척도(GDS-K·S-GDS)와 다른 척도입니다.</p></div></div>
        <GuideCard guide={sectionGuides.gds} selected={gdsScore} scoreLabel="GDS " />
        <GuideHints hints={gdsHints(hintInput)} />
        <div className="gds-grid">
          {gds.map(([title, desc], i) => (
            <button type="button" aria-pressed={gdsScore === i + 1} key={title} className={gdsScore === i + 1 ? "stage selected" : "stage"} onClick={() => setGdsScore(i + 1)}>
              <em>GDS {i + 1}</em><strong>{title}</strong><small>{desc}</small><b aria-hidden="true">{gdsScore === i + 1 ? "✓" : ""}</b>
            </button>
          ))}
        </div>
        {gdsScore === null ? (
          <div className="gds-empty">GDS 단계를 선택하면 첨부 자료의 상세 판정기준과 면담 질문이 여기에 펼쳐집니다.</div>
        ) : (
          <section className="gds-expanded" aria-live="polite">
            <div className="gds-expanded-head">
              <div><em>SELECTED STAGE</em><h3>GDS {gdsScore} · {gdsDetails[gdsScore - 1].label}</h3></div>
              <button type="button" onClick={() => setGdsScore(null)}>선택 해제</button>
            </div>
            <div className="gds-detail-grid">
              <div className="criteria-box">
                <strong>단계별 판정 항목</strong>
                <ul>{gdsDetails[gdsScore - 1].criteria.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
              <div className="preserved-box">
                <strong>임상 참고 및 보존 기능</strong>
                <ul>{gdsDetails[gdsScore - 1].notes.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </div>
            <div className="gds-question-box">
              <strong>실제 면담 질문 예시</strong>
              <div>{gdsDetails[gdsScore - 1].questions.map((q, i) => <p key={q}><span>{String(i + 1).padStart(2, "0")}</span>{q}</p>)}</div>
            </div>
          </section>
        )}
        <label className="note">GDS 면담 소견<textarea value={notes.gds ?? ""} onChange={(e) => setNotes({ ...notes, gds: e.target.value })} placeholder="인지 변화의 시작, 진행 양상, 환자·보호자 진술, 구체적인 예를 기록하세요." /></label>
      </section>

      <section className="assessment nav-target" id="cdr">
        <div className="section-title"><span>05</span><div><h2>CDR 영역별 평가</h2><p>6개 영역을 병전 수준과 비교해 서로 독립적으로 평가합니다.</p></div></div>
        <div className="notice"><strong>평가 원칙</strong> 신체장애·우울·성격 변화의 영향을 구분하고, 애매하면 손상이 심한 쪽을 선택합니다.</div>
        <GuideCard guide={sectionGuides.cdr} title="CDR 공통 판단 포인트 · 주의점" />
        <div className="mode-switch" role="group" aria-label="CDR 입력 방식">
          <button type="button" aria-pressed={cdrMode === "brief"} onClick={() => setCdrMode("brief")}><strong>간결</strong><small>점수와 관찰 기록</small></button>
          <button type="button" aria-pressed={cdrMode === "guide"} onClick={() => setCdrMode("guide")}><strong>면담 가이드</strong><small>보호자·환자 질문과 답변 칸</small></button>
        </div>
        <CdrScoreboard scores={scores} cdrSb={cdrSb} global={global} deliriumAlert={deliriumAlert} />
        <GuideHints hints={cdrHints(hintInput)} />
        <div className="domain-tabs" role="tablist" aria-label="CDR 세부 영역">
          {domains.map((domain, index) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeDomain === domain.key}
              tabIndex={activeDomain === domain.key ? 0 : -1}
              onKeyDown={(event) => handleDomainTabKey(event, index)}
              id={`cdr-tab-${domain.key}`}
              aria-controls={`cdr-${domain.key}`}
              className={activeDomain === domain.key ? "domain-tab active" : "domain-tab"}
              onClick={() => selectDomainInPlace(domain.key)}
              key={domain.key}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{domain.title}</strong>
              <small>{scores[domain.key] === null ? "미평가" : `CDR ${scores[domain.key]}`}</small>
            </button>
          ))}
        </div>
        <div className="domain-list">
          {domains.map((d, index) => activeDomain !== d.key ? (
            <article hidden key={d.key} id={`cdr-${d.key}`} role="tabpanel" aria-labelledby={`cdr-tab-${d.key}`} />
          ) : (
            <article className="domain card nav-target" id={`cdr-${d.key}`} role="tabpanel" aria-labelledby={`cdr-tab-${d.key}`} key={d.key}>
              <div className="domain-head"><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{d.title}</h3><p>{d.subtitle}</p></div><output>{scores[d.key] ?? "—"}</output></div>
              {d.key === "care" && <p className="care-scale-note">CDR 원판에 따라 위생 및 몸치장에는 0.5 단계가 없습니다. 정상은 0점으로 선택하세요.</p>}
              <div className={`score-row${d.key === "care" ? " no-half" : ""}`}>
                {allowedScores(d.key).map((v) => (
                  <button type="button" aria-pressed={scores[d.key] === v} key={v} className={scores[d.key] === v ? "score selected" : "score"} onClick={() => setScores({ ...scores, [d.key]: v })}>
                    <em>{v}</em><span>{d.options[String(v)]}</span><b>{scores[d.key] === v ? "✓" : ""}</b>
                  </button>
                ))}
              </div>
              {cdrDomainGuides[d.key] && <GuideCard guide={cdrDomainGuides[d.key]} title={`${d.title} 등급 경계 · 주의점`} selected={scores[d.key]} />}
              <label className="note compact">{d.title} 관찰 기록<textarea value={notes[d.key] ?? ""} onChange={(e) => setNotes({ ...notes, [d.key]: e.target.value })} placeholder="환자 반응, 보호자 진술, 실제 생활의 구체적인 예..." /></label>
              {cdrMode === "guide" ? (
                <CdrInterview domain={d.key} title={d.title} {...interviewByDomain[d.key]}
                  patientChecks={patientInterviewChecks} patientAnswers={patientInterviewAnswers}
                  onPatientCheck={(id, value) => setPatientInterviewChecks(previous => ({ ...previous, [id]: value }))}
                  onPatientAnswer={(id, value) => setPatientInterviewAnswers(previous => ({ ...previous, [id]: value }))} />
              ) : (() => {
                const { recorded, total } = interviewRecordedCount(d.key, interviewByDomain[d.key].groups, interviewByDomain[d.key].checks, interviewByDomain[d.key].answers, patientInterviewChecks, patientInterviewAnswers);
                return (
                  <div className="cdr-guide-collapsed">
                    <span>보호자·환자 면담 질문 {total}개{recorded > 0 ? <b> · 기록된 답변 {recorded}개 (결과 복사에 포함)</b> : ""}</span>
                    <button type="button" onClick={() => setCdrMode("guide")}>면담 가이드 열기</button>
                  </div>
                );
              })()}
              <details className="memory-examples">
                <summary>CDR {d.title} 점수별 판단기준과 보호자 진술 예시</summary>
                <div>{interviewByDomain[d.key].examples.map(item => <article key={item.score} className={scores[d.key] === Number(item.score) ? "active" : ""}>
                  <b>CDR {item.score}</b><p>{item.criterion}</p><blockquote>“{item.example}”</blockquote>
                </article>)}</div>
              </details>
              <div className="domain-pager" aria-label="CDR 영역 이동">
                <button type="button" disabled={index === 0} onClick={() => setActiveDomain(domains[index - 1].key)}>← 이전 영역</button>
                <span>{index + 1} / {domains.length}</span>
                <button type="button" disabled={index === domains.length - 1} onClick={() => setActiveDomain(domains[index + 1].key)}>다음 영역 →</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="assessment nav-target" id="function">
        <div className="section-title"><span>06</span><div><h2>기능 · 행동 · 경과</h2><p>기본 일상생활능력, 신경정신증상, FAST, 보호자 부담과 이전 평가 대비 변화를 기록합니다. 필요한 항목만 펼쳐 작성하세요.</p></div></div>
        <FunctionPanel value={func} context={functionContext} onChange={(id, value) => setFunc((previous) => {
          const next = { ...previous };
          if (value === "") delete next[id]; else next[id] = value;
          return next;
        })} />
      </section>

      <section className="assessment nav-target" id="ddx">
        <div className="section-title"><span>07</span><div><h2>감별진단</h2><p>원인 질환별 핵심 소견, 가역적 원인 검사와 영상 소견을 정리합니다. 확인한 소견은 있음·없음으로 표시하고, 확인하지 않은 항목은 비워 두세요.</p></div></div>
        <GuideCard guide={sectionGuides.ddx} />
        <DifferentialDiagnosis value={ddx} depression={depressionInput} age={age} onChange={updateDdx} briefCopy={briefCopy} />
      </section>

      <section className="assessment nav-target" id="diagnosis" aria-labelledby="diagnosis-heading">
        <div className="section-title"><span>08</span><div><h2 id="diagnosis-heading">진단 · DSM-5-TR 신경인지장애</h2><p>앞에서 입력한 CERAD·CDR·기능·섬망 결과로 기준 A–D를 정리해 주요·경도 신경인지장애를 제안합니다. 제안을 확인하고 확정하세요.</p></div><span className="evidence-badge pending">검토 전</span></div>
        <GuideCard guide={sectionGuides.diagnosis} />
        <NcdPanel value={ncd} onChange={updateNcd} ctx={ncdContext} />
      </section>

      <section className="assessment insurance nav-target" id="medication">
        <div className="section-title"><span>09</span><div><h2>약제 급여기준 참고</h2><p>입력된 MMSE와 GDS 또는 Global CDR을 처음 투여할 때의 점수 기준에 대조합니다.</p></div></div>
        <div className="medication-dx" role="group" aria-label="급여 기준 대상 질환">
          <span>대상 질환</span>
          {medicationDxOptions.map((o) => (
            <button type="button" key={o.value || "AD"} aria-pressed={medicationDx === o.value} onClick={() => setPatient({ ...patient, medicationDx: o.value, medicationDxManual: "1" })}>{o.label}</button>
          ))}
          {medicationLinked && ncdEtiology && <small className="medication-link">08 진단의 원인 아형({ncdEtiology.label}{ncdEtiology.suggested ? ", 제안" : ""})에 맞춰 자동 선택됨. 다른 질환을 누르면 그 선택이 유지됩니다.</small>}
          {patient.medicationDxManual === "1" && ncdMedicationDx !== null && ncdMedicationDx !== toMedicationDx(patient.medicationDx) && (
            <small className="medication-link">08 진단의 원인 아형({ncdEtiology?.label})과 다릅니다. <button type="button" className="link-button" onClick={() => setPatient({ ...patient, medicationDxManual: "" })}>08 진단에 맞추기</button></small>
          )}
          {history["hx-parkinson"] === "1" && medicationDx === "" && <small>병력에 파킨슨병 진단이 있습니다. 파킨슨병 치매라면 기준을 바꿔 확인하세요.</small>}
          {dlbSuspected && medicationDx !== "DLB" && <small>감별진단에서 루이소체 치매(DLB) 소견이 있습니다. 해당하면 기준을 바꿔 확인하세요.</small>}
          {medicationDx === "DLB" && <small>루이소체 치매에 허가되거나 급여 기준이 있는 치매약은 국내에 없습니다. 항정신병약에 심한 과민반응이 생길 수 있어 주의가 필요합니다.</small>}
        </div>
        <div className="insurance-table">
          {medicationRows.map((med, index) => {
            const status = med.status === "na" ? "해당 없음" : !medicationReady ? "평가 필요" : medicationStatusLabel(med.status);
            return (
              <article key={med.name} className={med.status === "na" ? "med-row na" : medicationReady && med.status === "match" ? "med-row eligible" : "med-row"}>
                <div><MedicationHelp group={index} name={med.name} criteria={med.criteria} status={status} /><small>{med.criteria}</small></div>
                <span>{status}</span>
              </article>
            );
          })}
        </div>
        <p className="insurance-key">처음 투여할 때의 점수 기준입니다. 이미 투여 중인 환자에게 ‘미충족’이 나와도 급여 중단을 뜻하지 않습니다.</p>
        <details className="reference-fold">
          <summary><strong>급여 확인 사항</strong><span>재평가 주기 · 대상 질환별 기준 · 심평원 고시 링크</span></summary>
        <div className="insurance-note">
          <strong>확인 사항</strong>
          <p><b>재평가(지속 투여):</b> 위 판정은 처음 투여할 때의 기준입니다. 이미 투여 중인 환자는 6~12개월 간격으로 재평가하며, 이때는 MMSE가 기준보다 높아져도 지속 투여가 인정됩니다. 중증(MMSE 10 미만)은 재평가 간격이 6~36개월입니다. 투여 중인 환자에게 ‘미충족’이 나와도 급여 중단을 뜻하지 않습니다.</p>
          <p><b>대상 질환:</b> 위에서 고른 질환의 기준으로 판정합니다. 파킨슨병 치매는 리바스티그민(캡슐·패취)만 급여 기준이 있으며 MMSE 10–26 + CDR 1–2 또는 GDS 3–5를 따릅니다. 루이소체·전두측두엽 치매는 국내에 허가·급여 기준이 있는 치매약이 없고, 혈관성 치매는 도네페질 허가는 있으나 급여 대상이 아닙니다.</p>
          <p>위 결과는 점수 조건만 대조한 참고값입니다. 실제 급여는 알츠하이머형 치매 등 허가 적응증, 제형·용량, 초회/지속투여, 병용, 재평가 주기와 최신 고시를 함께 확인해야 합니다. 약제 선택이나 처방 권고가 아닙니다.</p>
          <div className="source-links">
            <a href="https://www.hira.or.kr/rc/insu/insuadtcrtr/InsuAdtCrtrPopup.do?mtgHmeDd=20250501&mtgMtrRegSno=0003&sno=2" target="_blank" rel="noreferrer">HIRA Donepezil 기준</a>
            <a href="https://www.hira.or.kr/rc/insu/insuadtcrtr/InsuAdtCrtrPopup.do?mtgHmeDd=20190201&mtgMtrRegSno=0006&sno=1" target="_blank" rel="noreferrer">HIRA Memantine 기준</a>
            <a href="https://www.hira.or.kr/rc/insu/insuadtcrtr/InsuAdtCrtrPopup.do?brdScnBltNo=4&mtgHmeDd=20250301&mtgMtrRegSno=2&sno=1" target="_blank" rel="noreferrer">HIRA 복합제 기준</a>
          </div>
        </div>
        </details>
        <details className="reference-fold">
          <summary><strong>치료약제 근거 참고</strong><span>{medicationDxLabel} · 지침 근거, 국내 허가, 항아밀로이드 항체{patient.includeEvidence === "1" ? " · 결과 복사에 포함 중" : ""}</span></summary>
        <TreatmentEvidence dx={medicationDx} globalCdr={global} mmse={mmse} includeInResult={patient.includeEvidence === "1"}
          onIncludeChange={(on) => setPatient({ ...patient, includeEvidence: on ? "1" : "" })} />
        </details>
      </section>

      <section className="assessment nav-target" id="treatment">
        <div className="section-title"><span>10</span><div><h2>치료 · 관리 계획</h2><p>앞에서 입력한 병력·기능·감별진단 소견을 할 일로 정리합니다. 필요한 항목만 펼쳐 상태를 고르세요. 처방 권고가 아닙니다.</p></div></div>
        <TreatmentPanel value={treatment} context={treatmentContext} onChange={(id, value) => setTreatment((previous) => {
          const next = { ...previous };
          if (value === "") delete next[id]; else next[id] = value;
          return next;
        })} />
      </section>

      <section className="result nav-target" id="result">
        <div className="result-head">
          <div><p className="eyebrow">ASSESSMENT SUMMARY</p><h2>평가 결과</h2></div>
          <div className="result-actions">
            <button onClick={copy}>{copied ? "복사됨 ✓" : "결과 텍스트 복사"}</button>
            <button onClick={exportText}>TXT 파일로 내보내기</button>
          </div>
        </div>
        <div className="metrics">
          <div><span>GDS</span><strong>{gdsScore ?? "—"}</strong><small>{gdsScore ? gds[gdsScore - 1][0] : "단계를 선택하세요"}</small><p className="metric-reference"><b>MCI</b> 3 <i /> <b>치매</b> 4–7</p></div>
          <div><span>CDR-SB</span><strong>{cdrSb ?? "—"}</strong><small>{cdrSb === null ? "6개 영역을 완료하세요" : "/ 18"}</small><p className="metric-reference"><b>MCI</b> 0.5–4.0 <i /> <b>치매</b> 4.5–18.0</p></div>
          <div className="primary"><span>GLOBAL CDR</span><strong>{global ?? "—"}</strong><small>{global === null ? "6개 영역을 완료하세요" : "임상 판정 보조값"}</small><p className="metric-reference"><b>MCI</b> 0.5 <i /> <b>치매</b> 1–3</p></div>
        </div>
        {deliriumAlert && <p className="ddx-delirium-warning" role="alert">4AT {fourAt?.score}점: 섬망 가능성이 있습니다. 섬망이 해결될 때까지 위 중증도 점수 해석을 보류하세요.</p>}
        <p className="reference-note">※ 위 구간은 임상 단계 참고치이며 단독 진단 기준이 아닙니다. 병력, 인지검사와 일상생활 기능을 함께 판단하세요.</p>
        <label className="note dark">종합 소견<textarea value={notes.overall ?? ""} onChange={(e) => setNotes({ ...notes, overall: e.target.value })} placeholder="진단적 인상, 기능 변화, 추적 계획 등을 기록하세요." /></label>
        <div className="copy-scope">
          <label className="copy-scope-switch"><input type="checkbox" checked={briefCopy} onChange={(e) => setBriefCopy(e.target.checked)} />간단 복사</label>
          <span className={briefCopy ? "copy-chip off" : "copy-chip"}>07 감별진단</span>
          <span className={briefCopy ? "copy-chip off" : "copy-chip"}>09 약제기준</span>
          <span className={briefCopy ? "copy-chip off" : "copy-chip"}>10 치료·관리</span>
          {briefCopy && <small>08 진단은 그대로 들어가고, 감별 요약은 07에서 ‘+ 추가’한 줄만 들어갑니다. 입력한 내용은 지워지지 않습니다.</small>}
        </div>
        <details><summary>복사될 텍스트 미리보기</summary><pre>{result}</pre></details>
      </section>

      <footer>
        <div>
          <p>본 도구는 임상가의 면담과 기록을 돕기 위한 보조 도구이며, 단독으로 진단을 확정하지 않습니다.</p>
          <p className="developer-info">Developed by JB · Last updated 2026.12.10</p>
        </div>
        <button onClick={reset}>전체 초기화</button>
      </footer>

      <div className="quick-bar" role="region" aria-label="점수 요약과 결과 복사">
        <dl>
          <div><dt>GDS</dt><dd>{gdsScore ?? "—"}</dd></div>
          <div><dt>CDR-SB</dt><dd>{cdrSb ?? "—"}</dd></div>
          <div><dt>Global CDR</dt><dd>{global ?? "—"}</dd></div>
          {mmse !== null && <div><dt>MMSE</dt><dd>{mmse}</dd></div>}
        </dl>
        <div className="quick-bar-actions">
          <a href="#result">결과 보기</a>
          <button type="button" onClick={copy}>{copied ? "복사됨 ✓" : "결과 복사"}</button>
        </div>
      </div>
        </div>
      </div>
    </main>
  );
}
