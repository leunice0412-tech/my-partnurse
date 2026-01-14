
import React, { useState, useEffect } from 'react';
import { generateQuiz } from '../services/geminiService';
import { QuizQuestion, QuizHistoryItem } from '../types';

const ExamQuiz: React.FC = () => {
  const [semester, setSemester] = useState<'1st' | '2nd'>('1st');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [viewMode, setViewMode] = useState<'quiz' | 'answer'>('quiz');

  // History state
  const [history, setHistory] = useState<QuizHistoryItem[]>(() => {
    const saved = localStorage.getItem('history_quizzes');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('history_quizzes', JSON.stringify(history));
  }, [history]);

  const subjects = {
    '1st': ['여성건강간호학1', '노인건강간호학', '성인간호학2', '아동건강간호학1', '정신건강간호학1', '지역사회건강간호학1'],
    '2nd': ['간호관리학1', '여성건강간호학2', '성인간호학3', '아동건강간호학2', '정신건강간호학2', '지역사회건강간호학2']
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) return;
    setLoading(true);
    setQuestions([]);
    setAnswers([]);
    setSubmitted(false);
    setViewMode('quiz');
    try {
      const generatedQuiz = await generateQuiz(subject);
      setQuestions(generatedQuiz);
      setAnswers(new Array(generatedQuiz.length).fill(-1));
    } catch (error) {
      alert('퀴즈 생성 실패');
    } finally {
      setLoading(false);
    }
  };

  const loadFromHistory = (item: QuizHistoryItem) => {
    setSubject(item.subject);
    setQuestions(item.questions);
    setAnswers(item.userAnswers);
    setSubmitted(true);
    setViewMode('answer');
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const deleteHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('이 퀴즈 기록을 영구적으로 삭제하시겠습니까?')) {
      setHistory(prev => prev.filter(item => item.id !== id));
    }
  };

  const handleSelect = (qIdx: number, oIdx: number) => {
    if (submitted) return;
    const newAnswers = [...answers];
    newAnswers[qIdx] = oIdx;
    setAnswers(newAnswers);
  };

  const calculateScore = () => {
    return answers.reduce((score, ans, idx) => {
      return score + (ans === questions[idx].correctAnswerIndex ? 1 : 0);
    }, 0);
  };

  const submitAndSave = () => {
    setSubmitted(true);
    const score = calculateScore();
    const newItem: QuizHistoryItem = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleString(),
      subject: subject,
      score: score,
      total: questions.length,
      questions: questions,
      userAnswers: answers
    };
    setHistory(prev => [newItem, ...prev]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8 pb-20">
      {/* History Area */}
      {history.length > 0 && (
        <div className="bg-white/40 p-6 rounded-[2rem] border border-pink-100/50">
          <h4 className="text-[10px] font-black text-[#A38A8A] uppercase tracking-[0.2em] mb-4">History ({history.length})</h4>
          <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
            {history.map((item) => (
              <div 
                key={item.id}
                onClick={() => loadFromHistory(item)}
                className="flex-shrink-0 w-52 bg-white p-4 rounded-2xl border border-pink-50 shadow-sm cursor-pointer hover:border-pink-300 transition-all group relative"
              >
                <button onClick={(e) => deleteHistory(item.id, e)} className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-pink-300">×</button>
                <p className="text-[9px] text-pink-400 font-black mb-1">{item.timestamp}</p>
                <p className="text-xs font-bold text-gray-700 mb-2 truncate">{item.subject}</p>
                <div className="flex justify-between items-center">
                   <span className="text-[10px] font-black text-pink-600">{item.score}/{item.total} 정답</span>
                   <span className="text-[14px] font-black text-pink-700">{Math.round((item.score/item.total)*100)}점</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-[2rem] shadow-sm border border-pink-100">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-black text-gray-800">🎓 전공 모의고사</h3>
          <div className="flex bg-pink-50/50 p-1 rounded-xl">
            {['1st', '2nd'].map(s => (
              <button key={s} onClick={() => setSemester(s as any)} className={`px-4 py-1.5 rounded-lg text-xs font-black ${semester === s ? 'bg-white text-pink-600' : 'text-gray-400'}`}>
                {s === '1st' ? '1학기' : '2학기'}
              </button>
            ))}
          </div>
        </div>
        <form onSubmit={handleSubmitQuiz} className="flex gap-4">
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="flex-1 p-4 border border-pink-100 rounded-2xl outline-none bg-white font-bold">
            <option value="">과목 선택...</option>
            {subjects[semester].map(sub => <option key={sub} value={sub}>{sub}</option>)}
          </select>
          <button type="submit" disabled={loading || !subject} className="px-8 py-4 bg-[#D1D9D0] text-gray-700 rounded-2xl font-black shadow-lg">
            {loading ? '생성 중...' : '고사 생성'}
          </button>
        </form>
      </div>

      {questions.length > 0 && (
        <div className="space-y-6">
          <div className="bg-[#A38A8A] p-8 rounded-[2rem] text-white flex justify-between items-center shadow-xl">
            <div>
              <h4 className="text-2xl font-black">{subject} 실전 테스트</h4>
              {submitted && <p className="text-pink-100 text-5xl font-black mt-2">{Math.round((calculateScore() / questions.length) * 100)}점</p>}
            </div>
            {submitted && <button onClick={() => setViewMode(viewMode === 'quiz' ? 'answer' : 'quiz')} className="bg-white/20 px-4 py-2 rounded-xl text-xs font-black">{viewMode === 'quiz' ? '해설 보기' : '문제 보기'}</button>}
          </div>

          {questions.map((q, qIdx) => (
            <div key={qIdx} className="bg-white/80 p-8 rounded-[2rem] shadow-sm border border-pink-100">
              <p className="text-lg font-bold text-gray-800 mb-6">Q{qIdx+1}. {q.question}</p>
              <div className="space-y-2">
                {q.options.map((opt, oIdx) => (
                  <button
                    key={oIdx}
                    onClick={() => handleSelect(qIdx, oIdx)}
                    disabled={submitted}
                    className={`w-full text-left p-4 rounded-xl border-2 font-bold text-sm ${
                      submitted
                        ? oIdx === q.correctAnswerIndex ? 'border-green-500 bg-green-50' : answers[qIdx] === oIdx ? 'border-red-400 bg-red-50' : 'border-gray-50'
                        : answers[qIdx] === oIdx ? 'border-pink-300 bg-pink-50' : 'border-pink-50 bg-white'
                    }`}
                  >
                    {oIdx + 1}) {opt}
                  </button>
                ))}
              </div>
              {submitted && viewMode === 'answer' && (
                <div className="mt-6 p-6 bg-slate-50 rounded-2xl border border-slate-100 text-sm leading-relaxed text-slate-600 font-medium">
                  <span className="text-emerald-500 font-black mr-2">해설:</span> {q.rationale}
                </div>
              )}
            </div>
          ))}

          {!submitted && (
            <button onClick={submitAndSave} className="w-full py-6 bg-[#D1D9D0] text-gray-700 rounded-[2rem] font-black text-2xl shadow-xl">채점 및 저장하기</button>
          )}
        </div>
      )}
    </div>
  );
};

export default ExamQuiz;
