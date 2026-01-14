
import React, { useState, useEffect } from 'react';
import { UserWord, TermQuiz, IncorrectNoteItem } from '../types';
import { generateUserWordQuiz } from '../services/geminiService';

const Wordbook: React.FC = () => {
  const [words, setWords] = useState<UserWord[]>(() => {
    const saved = localStorage.getItem('partnur_user_wordbook');
    return saved ? JSON.parse(saved) : [];
  });
  const [term, setTerm] = useState('');
  const [meaning, setMeaning] = useState('');
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<TermQuiz[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'quiz' | 'flashcard'>('list');
  const [incorrectCount, setIncorrectCount] = useState(0);
  
  const [currentFlashIndex, setCurrentFlashIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flashcardList, setFlashcardList] = useState<UserWord[]>([]);

  // 실시간 저장 강화
  useEffect(() => {
    localStorage.setItem('partnur_user_wordbook', JSON.stringify(words));
  }, [words]);

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim() || !meaning.trim()) return;

    const newWord: UserWord = {
      id: Date.now().toString(),
      term: term.trim(),
      meaning: meaning.trim(),
      isMemorized: false,
      addedDate: new Date().toISOString(),
    };

    setWords(prev => [newWord, ...prev]);
    setTerm('');
    setMeaning('');
  };

  const toggleMemorized = (id: string) => {
    setWords(prev => prev.map(w => w.id === id ? { ...w, isMemorized: !w.isMemorized } : w));
    if (flashcardList.length > 0) {
      setFlashcardList(prev => prev.map(w => w.id === id ? { ...w, isMemorized: !w.isMemorized } : w));
    }
  };

  const deleteWord = (id: string) => {
    if (window.confirm('이 단어를 삭제하시겠습니까?')) {
      setWords(prev => prev.filter(w => w.id !== id));
    }
  };

  const startFlashcards = () => {
    if (words.length === 0) {
      alert('학습할 단어가 없습니다.');
      return;
    }
    setFlashcardList([...words]);
    setCurrentFlashIndex(0);
    setIsFlipped(false);
    setViewMode('flashcard');
  };

  const shuffleFlashcards = () => {
    const shuffled = [...flashcardList].sort(() => Math.random() - 0.5);
    setFlashcardList(shuffled);
    // Fix: use the correct state setter for currentFlashIndex
    setCurrentFlashIndex(0);
    setIsFlipped(false);
  };

  const startQuiz = async () => {
    if (words.length < 5) {
      alert('퀴즈를 생성하려면 최소 5개의 단어가 필요합니다.');
      return;
    }
    setLoading(true);
    try {
      const targetWords = words.filter(w => !w.isMemorized);
      const quizWords = targetWords.length >= 5 ? targetWords : words;
      const generatedQuiz = await generateUserWordQuiz(quizWords);
      setQuiz(generatedQuiz);
      setQuizAnswers(new Array(generatedQuiz.length).fill(-1));
      setQuizSubmitted(false);
      setIncorrectCount(0);
      setViewMode('quiz');
    } catch (error) {
      alert('퀴즈 생성 실패');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (qIdx: number, oIdx: number) => {
    if (quizSubmitted) return;
    const newAnswers = [...quizAnswers];
    newAnswers[qIdx] = oIdx;
    setQuizAnswers(newAnswers);
  };

  const submitQuiz = () => {
    setQuizSubmitted(true);
    const incorrectItems: IncorrectNoteItem[] = [];
    quiz.forEach((q, idx) => {
      if (quizAnswers[idx] !== q.correctAnswerIndex) {
        incorrectItems.push({
          id: Math.random().toString(36).substr(2, 9),
          question: q.question,
          options: q.options,
          correctAnswerIndex: q.correctAnswerIndex,
          userAnswerIndex: quizAnswers[idx],
          term: q.term,
          explanation: q.explanation,
          addedDate: new Date().toISOString(),
          source: 'wordbook'
        });
      }
    });
    
    setIncorrectCount(incorrectItems.length);
    
    if (incorrectItems.length > 0) {
      const existing = JSON.parse(localStorage.getItem('incorrect_notes') || '[]');
      localStorage.setItem('incorrect_notes', JSON.stringify([...incorrectItems, ...existing]));
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const calculateScore = () => {
    return quizAnswers.filter((ans, idx) => ans === quiz[idx].correctAnswerIndex).length;
  };

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-500">
      {viewMode === 'list' ? (
        <>
          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-[2rem] shadow-sm border border-pink-100">
            <h3 className="text-xl font-black text-gray-800 mb-6 flex items-center gap-2">
              <span className="text-pink-400">📔</span> 나만의 단어 추가
            </h3>
            <form onSubmit={handleAddWord} className="flex flex-col md:flex-row gap-4">
              <input type="text" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="단어 (예: Dyspnea)" className="flex-[2] p-4 bg-white border border-pink-100 rounded-2xl outline-none font-bold text-gray-700 focus:ring-4 focus:ring-pink-50" />
              <input type="text" value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="의미 (예: 호흡곤란)" className="flex-[3] p-4 bg-white border border-pink-100 rounded-2xl outline-none font-bold text-gray-700 focus:ring-4 focus:ring-pink-50" />
              <button type="submit" className="px-8 py-4 bg-[#D1D9D0] text-gray-700 rounded-2xl font-black shadow-lg hover:bg-[#C2CDC1] transition-all">추가</button>
            </form>
          </div>

          <div className="bg-white/40 p-6 rounded-[2rem] border border-pink-100/50 flex flex-col md:flex-row gap-6 items-center">
            <div className="flex-1">
              <p className="text-sm font-bold text-[#A38A8A]">총 {words.length}개의 단어가 저장됨</p>
              <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-widest font-black">Study your personal wordbook</p>
            </div>
            
            <div className="flex flex-col gap-3 w-full md:w-auto min-w-[200px]">
              {words.length > 0 && (
                <button onClick={startFlashcards} className="w-full px-6 py-3 bg-white border-2 border-pink-100 text-pink-500 rounded-2xl text-xs font-black shadow-sm hover:bg-pink-50 transition-all flex items-center justify-center gap-2">🗂️ 플래시카드 학습 시작</button>
              )}
              {words.length >= 5 ? (
                <button onClick={startQuiz} disabled={loading} className="w-full px-6 py-3 bg-gradient-to-tr from-[#D9BDBE] to-[#CC9DB4] text-white rounded-2xl text-xs font-black shadow-md hover:scale-105 transition-all flex items-center justify-center gap-2">{loading ? 'AI 분석 중...' : '🧠 AI 단어 퀴즈 도전'}</button>
              ) : words.length > 0 && (
                <p className="text-[9px] text-center text-gray-400 font-bold italic">* 퀴즈는 단어가 5개 이상일 때 가능합니다.</p>
              )}
            </div>
          </div>

          {words.length === 0 ? (
            <div className="py-32 flex flex-col items-center justify-center bg-white/40 rounded-[3rem] border-2 border-dashed border-pink-100 opacity-60">
              <span className="text-6xl mb-4">🏷️</span>
              <p className="text-lg font-black text-gray-400">단어장이 비어 있습니다.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {words.map((w) => (
                <div key={w.id} className={`bg-white p-6 rounded-[2rem] border border-pink-50 shadow-sm hover:shadow-md transition-all group flex flex-col justify-between h-44 relative ${w.isMemorized ? 'opacity-50' : ''}`}>
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] text-gray-300 font-bold">{new Date(w.addedDate).toLocaleDateString()}</span>
                      <button onClick={() => deleteWord(w.id)} className="text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100">×</button>
                    </div>
                    <h4 className={`text-xl font-black text-gray-800 ${w.isMemorized ? 'line-through' : ''}`}>{w.term}</h4>
                    <p className="text-sm font-bold text-gray-500 mt-1">{w.meaning}</p>
                  </div>
                  <button onClick={() => toggleMemorized(w.id)} className={`mt-4 w-full py-2 rounded-xl text-[10px] font-black transition-all ${w.isMemorized ? 'bg-pink-50 text-pink-300' : 'bg-[#F2E4E4] text-[#8B6E6E] hover:bg-[#D9BDBE] hover:text-white'}`}>{w.isMemorized ? '암기 완료 ✓' : '미암기 - 체크하기'}</button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : viewMode === 'flashcard' ? (
        <div className="flex flex-col items-center gap-8 py-10 animate-in fade-in zoom-in-95 duration-500">
           <div className="w-full flex justify-between items-center max-w-2xl px-4">
              <button onClick={() => setViewMode('list')} className="text-xs font-black text-gray-400 hover:text-pink-600">← 목록으로</button>
              <button onClick={shuffleFlashcards} className="px-4 py-2 bg-pink-50 text-pink-600 rounded-xl text-[10px] font-black border border-pink-100 shadow-sm">🔀 섞기</button>
           </div>
           <div className="w-full max-w-2xl h-80 relative perspective">
              <div onClick={() => setIsFlipped(!isFlipped)} className={`w-full h-full duration-500 preserve-3d cursor-pointer ${isFlipped ? 'rotate-y-180' : ''}`}>
                <div className="absolute inset-0 backface-hidden bg-white rounded-[2.5rem] shadow-xl border-2 border-pink-50 flex flex-col items-center justify-center p-10 text-center">
                  <span className="absolute top-6 text-[10px] font-black text-pink-300 uppercase tracking-widest">Word</span>
                  <p className="text-3xl font-black text-gray-800 tracking-tight">{flashcardList[currentFlashIndex]?.term}</p>
                  <span className="absolute bottom-6 text-[10px] text-gray-300 font-bold animate-pulse">클릭하여 뜻 확인</span>
                </div>
                <div className="absolute inset-0 backface-hidden rotate-y-180 bg-pink-50 rounded-[2.5rem] shadow-xl border-2 border-pink-200 flex flex-col items-center justify-center p-10 text-center">
                  <span className="absolute top-6 text-[10px] font-black text-pink-400 uppercase tracking-widest">Meaning</span>
                  <p className="text-2xl font-black text-pink-700 leading-relaxed">{flashcardList[currentFlashIndex]?.meaning}</p>
                </div>
              </div>
           </div>
           <div className="flex flex-col items-center gap-6 w-full max-w-md">
              <button onClick={() => toggleMemorized(flashcardList[currentFlashIndex]?.id)} className={`w-full py-4 rounded-2xl font-black transition-all shadow-md ${flashcardList[currentFlashIndex]?.isMemorized ? 'bg-pink-500 text-white' : 'bg-white border-2 border-pink-100 text-pink-400 hover:bg-pink-50'}`}>{flashcardList[currentFlashIndex]?.isMemorized ? '암기 완료 ✓' : '암기 완료로 표시하기'}</button>
              <div className="flex items-center gap-8">
                <button onClick={() => { setIsFlipped(false); setCurrentFlashIndex(prev => (prev - 1 + flashcardList.length) % flashcardList.length); }} className="w-12 h-12 rounded-full bg-white border border-pink-100 flex items-center justify-center text-pink-400">←</button>
                <div className="text-center min-w-[100px]">
                  <p className="text-lg font-black text-gray-800">{currentFlashIndex + 1} / {flashcardList.length}</p>
                  <div className="w-full bg-gray-100 h-1 rounded-full mt-2 overflow-hidden"><div className="bg-pink-400 h-full transition-all" style={{ width: `${((currentFlashIndex + 1) / flashcardList.length) * 100}%` }}></div></div>
                </div>
                <button onClick={() => { setIsFlipped(false); setCurrentFlashIndex(prev => (prev + 1) % flashcardList.length); }} className="w-12 h-12 rounded-full bg-white border border-pink-100 flex items-center justify-center text-pink-400">→</button>
              </div>
           </div>
           <style>{`.perspective { perspective: 1000px; } .preserve-3d { transform-style: preserve-3d; } .backface-hidden { backface-visibility: hidden; } .rotate-y-180 { transform: rotateY(180deg); }`}</style>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in duration-700">
          <div className="bg-[#A38A8A] p-8 rounded-[2rem] text-white shadow-xl">
            <div className="flex justify-between items-start">
              <div><h4 className="text-2xl font-black">나만의 단어 퀴즈</h4><p className="text-pink-100 text-sm mt-1">학습 테스트</p></div>
              <button onClick={() => setViewMode('list')} className="bg-white/20 px-6 py-2 rounded-xl text-xs font-black">나가기</button>
            </div>
            {quizSubmitted && (
              <div className="mt-6 p-6 bg-white/10 rounded-2xl border border-white/20">
                 <div className="flex items-center justify-between"><div><p className="text-4xl font-black">{calculateScore()} / {quiz.length}</p></div>{incorrectCount > 0 && <div><span className="px-4 py-2 bg-pink-500 text-white rounded-xl text-[10px] font-black">⚠️ {incorrectCount}개의 오답이 저장됨</span></div>}</div>
              </div>
            )}
          </div>
          {quiz.map((q, qIdx) => (
            <div key={qIdx} className="bg-white/80 p-8 rounded-[2rem] shadow-sm border border-pink-100">
              <p className="text-lg font-bold text-gray-800 mb-6">Q{qIdx + 1}. {q.question}</p>
              <div className="space-y-2">{q.options.map((opt, oIdx) => (
                <button key={oIdx} onClick={() => handleSelectAnswer(qIdx, oIdx)} disabled={quizSubmitted} className={`w-full text-left p-4 rounded-xl border-2 font-bold text-sm transition-all ${quizSubmitted ? oIdx === q.correctAnswerIndex ? 'border-green-500 bg-green-50 text-green-700' : quizAnswers[qIdx] === oIdx ? 'border-red-400 bg-red-50 text-red-700' : 'border-gray-50 text-gray-400' : quizAnswers[qIdx] === oIdx ? 'border-pink-300 bg-pink-50 text-pink-700 shadow-inner' : 'border-pink-50 bg-white text-gray-600 hover:border-pink-200'}`}>{oIdx + 1}) {opt}</button>
              ))}</div>
              {quizSubmitted && <div className="mt-6 p-6 bg-slate-50 rounded-2xl border border-slate-100 text-sm leading-relaxed text-slate-600 font-medium"><span className="text-[#CC9DB4] font-black mr-2">Tip:</span> {q.explanation}</div>}
            </div>
          ))}
          {!quizSubmitted ? (
            <button onClick={submitQuiz} disabled={quizAnswers.includes(-1)} className={`w-full py-6 rounded-[2rem] font-black text-2xl shadow-xl transition-all ${quizAnswers.includes(-1) ? 'bg-gray-100 text-gray-300' : 'bg-[#D1D9D0] text-gray-700 hover:bg-[#C2CDC1]'}`}>{quizAnswers.includes(-1) ? '모든 문제를 풀어주세요' : '채점하기'}</button>
          ) : (
            <button onClick={() => setViewMode('list')} className="w-full py-6 bg-white border-2 border-[#A38A8A] text-[#A38A8A] rounded-[2rem] font-black text-2xl shadow-md">목록으로 돌아가기</button>
          )}
        </div>
      )}
    </div>
  );
};

export default Wordbook;
