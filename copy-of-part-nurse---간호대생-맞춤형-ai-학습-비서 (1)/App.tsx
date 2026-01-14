
import React, { useState } from 'react';
import { FeatureType } from './types';
import Layout from './components/Layout';
import NursingProcess from './components/NursingProcess';
import MedicalTerminology from './components/MedicalTerminology';
import ExamQuiz from './components/ExamQuiz';
import Calendar from './components/Calendar';
import IncorrectNotes from './components/IncorrectNotes';
import FlashcardMaster from './components/FlashcardMaster';
import Wordbook from './components/Wordbook';

const App: React.FC = () => {
  const [activeFeature, setActiveFeature] = useState<FeatureType>(FeatureType.NURSING_PROCESS);

  const renderContent = () => {
    switch (activeFeature) {
      case FeatureType.NURSING_PROCESS:
        return <NursingProcess />;
      case FeatureType.MEDICAL_TERMINOLOGY:
        return <MedicalTerminology />;
      case FeatureType.WORDBOOK:
        return <Wordbook />;
      case FeatureType.FLASHCARDS:
        return <FlashcardMaster />;
      case FeatureType.INCORRECT_NOTES:
        return <IncorrectNotes />;
      case FeatureType.EXAM_QUIZ:
        return <ExamQuiz />;
      case FeatureType.CALENDAR:
        return <Calendar />;
      default:
        return <div className="text-center py-20 text-gray-400">기능을 선택해 주세요.</div>;
    }
  };

  return (
    <Layout 
      activeFeature={activeFeature} 
      setActiveFeature={setActiveFeature}
    >
      <div className="mb-8">
        <h2 className="text-3xl font-extrabold text-gray-800 tracking-tight">
          {activeFeature === FeatureType.NURSING_PROCESS && "사례 기반 간호 과정 생성"}
          {activeFeature === FeatureType.MEDICAL_TERMINOLOGY && "의학 용어 자동 추출"}
          {activeFeature === FeatureType.WORDBOOK && "나만의 단어장"}
          {activeFeature === FeatureType.FLASHCARDS && "플래시카드"}
          {activeFeature === FeatureType.INCORRECT_NOTES && "오답노트"}
          {activeFeature === FeatureType.EXAM_QUIZ && "Quiz"}
          {activeFeature === FeatureType.CALENDAR && "학습 캘린더"}
        </h2>
        <p className="mt-2 text-gray-500 max-w-2xl font-medium">
          {activeFeature === FeatureType.NURSING_PROCESS && "환자 데이터를 입력하면 AI가 실시간으로 NANDA 간호진단과 중재 계획을 제안합니다."}
          {activeFeature === FeatureType.MEDICAL_TERMINOLOGY && "강의안 텍스트를 입력하면 AI가 핵심 용어 리스트와 암기용 퀴즈를 즉석에서 생성합니다."}
          {activeFeature === FeatureType.WORDBOOK && "중요한 의학 용어나 암기할 키워드를 직접 기록하고, 맞춤형 AI 퀴즈로 학습 상태를 점검하세요."}
          {activeFeature === FeatureType.FLASHCARDS && "전공 PDF나 PPT를 업로드하면 AI가 핵심 지식을 한 문장 질문 형태의 플래시카드로 요약해 드립니다."}
          {activeFeature === FeatureType.INCORRECT_NOTES && "틀렸던 문제들을 복습하며 부족한 지식을 완벽하게 보완하세요."}
          {activeFeature === FeatureType.EXAM_QUIZ && "3학년 전공 과목별 핵심 예상 문제를 풀고 AI 튜터의 명쾌한 해설을 들어보세요."}
          {activeFeature === FeatureType.CALENDAR && "실습 일정, 시험 기간, 핵심 과제 마감일을 체계적으로 관리하세요."}
        </p>
      </div>
      
      {renderContent()}
    </Layout>
  );
};

export default App;
