
export enum FeatureType {
  HOME = 'HOME',
  NURSING_PROCESS = 'NURSING_PROCESS',
  MEDICAL_TERMINOLOGY = 'MEDICAL_TERMINOLOGY',
  EXAM_QUIZ = 'EXAM_QUIZ',
  CALENDAR = 'CALENDAR',
  INCORRECT_NOTES = 'INCORRECT_NOTES',
  FLASHCARDS = 'FLASHCARDS',
  LECTURE_SUMMARY = 'LECTURE_SUMMARY',
  WORDBOOK = 'WORDBOOK'
}

export interface UserWord {
  id: string;
  term: string;
  meaning: string;
  isMemorized: boolean;
  addedDate: string;
}

// Added for Lecture Summary and Folder Management
export interface SubjectFolder {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface SubFolder {
  id: string;
  parentId: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface SummaryHistoryItem {
  id: string;
  subjectId: string;
  subFolderId: string;
  timestamp: string;
  title: string;
  content: string;
}

export interface TrashItem {
  id: string;
  sourceType: FeatureType;
  sourceLabel: string;
  originalData: any;
  deletedAt: string;
  title: string;
}

export interface NursingDiagnosis {
  priority: number;
  diagnosis: string;
  relatedTo: string;
  evidencedBy: string;
  nandaCode: string;
}

export interface NursingPlanItem {
  action: string;
  rationale: string;
  implementation: string;
}

export interface ShortTermEvaluation {
  goal: string;
  status: '달성' | '부분달성' | '미달성';
  supportiveData: string;
}

export interface DiagnosisDetail {
  diagnosis: NursingDiagnosis;
  goals: {
    longTerm: string;
    shortTerm: string[];
  };
  plans: {
    diagnostic: NursingPlanItem[];
    therapeutic: NursingPlanItem[];
    educational: NursingPlanItem[];
  };
  shortTermEvaluations: ShortTermEvaluation[];
  evaluationCriteria: string[];
}

export interface NursingProcessReport {
  assessment: {
    subjective: string[];
    objective: string[];
  };
  prioritizedDiagnoses: DiagnosisDetail[];
}

// History Interfaces
export interface NursingHistoryItem {
  id: string;
  timestamp: string;
  scenario: string;
  report: NursingProcessReport;
}

export interface MedicalTerm {
  abbreviation: string;
  term: string;
  meaning: string;
  description: string;
}

export interface TermQuiz {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  term: string;
  explanation: string;
}

export interface MedicalHistoryItem {
  id: string;
  timestamp: string;
  fileNames: string[];
  terms: MedicalTerm[];
  quiz: TermQuiz[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  rationale: string;
}

export interface QuizHistoryItem {
  id: string;
  timestamp: string;
  subject: string;
  score: number;
  total: number;
  questions: QuizQuestion[];
  userAnswers: number[];
}

export interface IncorrectNoteItem {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
  userAnswerIndex: number;
  term: string;
  explanation: string;
  addedDate: string;
  source?: string; // 어디서 발생한 오답인지 구분 (예: 'wordbook', 'medical')
}

export interface Flashcard {
  question: string;
  answer: string;
}

export interface FlashcardHistoryItem {
  id: string;
  timestamp: string;
  fileNames: string[];
  cards: Flashcard[];
}
