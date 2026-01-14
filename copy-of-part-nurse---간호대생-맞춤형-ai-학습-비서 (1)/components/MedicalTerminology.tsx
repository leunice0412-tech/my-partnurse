
import React, { useState, useRef, useEffect } from 'react';
import { extractMedicalTerms, generateTermQuiz } from '../services/geminiService';
import { MedicalTerm, TermQuiz, MedicalHistoryItem } from '../types';

const MedicalTerminology: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [fileLoading, setFileLoading] = useState(false);
  const [selectedFileNames, setSelectedFileNames] = useState<string[]>([]);
  const [terms, setTerms] = useState<MedicalTerm[]>([]);
  const [quiz, setQuiz] = useState<TermQuiz[]>([]);
  const [activeTab, setActiveTab] = useState<'list' | 'quiz'>('list');
  const [quizAnswers, setQuizAnswers] = useState<number[]>([]);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [history, setHistory] = useState<MedicalHistoryItem[]>(() => {
    const saved = localStorage.getItem('history_medical');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('history_medical', JSON.stringify(history));
  }, [history]);

  const startExtraction = async (contents: (string | { data: string, mimeType: string })[], fileNames: string[]) => {
    setLoading(true);
    try {
      const extractedTerms = await extractMedicalTerms(contents);
      setTerms(extractedTerms);
      setQuiz([]);
      setQuizSubmitted(false);
      setQuizAnswers([]);
      setActiveTab('list');

      const newItem: MedicalHistoryItem = {
        id: Date.now().toString(),
        timestamp: new Date().toLocaleString(),
        fileNames: fileNames.length > 0 ? fileNames : ["직접 입력 텍스트"],
        terms: extractedTerms,
        quiz: []
      };
      setHistory(prev => [newItem, ...prev]);
    } catch (error: any) {
      console.error(error);
      const errorMsg = error?.message || "";
      if (errorMsg.includes('413') || errorMsg.includes('limit') || errorMsg.includes('large')) {
        alert('파일이 너무 큽니다. 아이패드 사파리 성능을 고려해 PDF를 10페이지 내외로 나누어 업로드해주세요.');
      } else if (errorMsg.includes('complex')) {
        alert('내용이 너무 복잡하여 AI가 분석에 실패했습니다. 텍스트 위주의 자료로 다시 시도해 주세요.');
      } else {
        alert('분석 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
      }
    } finally {
      setLoading(false);
    }
  };

  // iOS Safari 핵심: 사용자 직접 탭 내에서 호출되어야 함
  const handleFileUploadTrigger = (e: React.MouseEvent) => {
    e.preventDefault();
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // 총 용량 체크 (15MB 제한)
    const MAX_SIZE = 15 * 1024 * 1024;
    let totalSize = 0;
    for (let i = 0; i < files.length; i++) totalSize += files[i].size;

    if (totalSize > MAX_SIZE) {
      alert(`파일 용량이 너무 큽니다(${Math.round(totalSize/1024/1024)}MB). 원활한 분석을 위해 15MB 이하로 맞춰주세요.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setFileLoading(true);
    const names: string[] = [];
    const contents: (string | { data: string, mimeType: string })[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        names.push(file.name);
        
        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith('.pdf');
        const isImage = file.type.startsWith('image/');
        
        if (isPdf || isImage) {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
              const res = event.target?.result as string;
              resolve(res.split(',')[1]);
            };
            reader.onerror = (err) => reject(err);
            reader.readAsDataURL(file);
          });
          contents.push({ data: base64, mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg') });
        } else {
          const text = await file.text();
          contents.push(text);
        }
      }
      
      if (contents.length > 0) {
        setSelectedFileNames(names);
        await startExtraction(contents, names);
      }
    } catch (err) {
      alert("파일을 읽는 중 오류가 발생했습니다. 기기 메모리가 부족할 수 있습니다.");
    } finally {
      setFileLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleStartQuiz = async () => {
    if (terms.length === 0) return;
    setLoading(true);
    try {
      const generatedQuiz = await generateTermQuiz(terms);
      setQuiz(generatedQuiz);
      setQuizAnswers(new Array(generatedQuiz.length).fill(-1));
      setQuizSubmitted(false);
      setActiveTab('quiz');
    } catch (error) {
      alert('퀴즈 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-[2rem] shadow-sm border border-pink-100">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-black flex items-center gap-3">
            <span className="text-pink-400">📂</span> 강의 자료 분석
          </h3>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept=".pdf,.txt,.jpg,.jpeg,.png,application/pdf,text/plain,image/*"
            multiple
          />
          <button 
            type="button"
            onClick={handleFileUploadTrigger}
            disabled={fileLoading || loading}
            className="px-6 py-3 bg-pink-50 text-pink-700 rounded-2xl text-xs font-black border border-pink-100 hover:bg-pink-100 transition-all active:scale-95 shadow-sm"
          >
            {fileLoading ? '파일 읽는 중...' : '전공 서적/강의안 불러오기'}
          </button>
        </div>

        <div className="mb-4 text-[10px] text-gray-400 font-bold px-2">
          * 아이패드 지원: 텍스트가 없는 스캔본(이미지)도 AI가 직접 읽어 분석합니다.
        </div>

        <form onSubmit={(e) => { e.preventDefault(); if(inputText.trim()) startExtraction([inputText], ["직접 입력"]); }}>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="텍스트를 복사하여 붙여넣거나 파일을 업로드하세요."
            className="w-full h-40 p-5 border border-pink-100 rounded-2xl focus:ring-4 focus:ring-pink-50 outline-none transition-all bg-white/50 font-medium"
          />
          <button
            type="submit"
            disabled={loading || (!inputText.trim() && selectedFileNames.length === 0)}
            className="mt-4 w-full py-5 rounded-2xl font-black bg-[#D1D9D0] text-gray-700 hover:bg-[#C2CDC1] transition-all shadow-lg active:scale-[0.98]"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-4 h-4 border-2 border-gray-500 border-t-transparent rounded-full animate-spin"></div>
                AI 정밀 분석 및 용어 추출 중...
              </span>
            ) : '분석 및 용어 리스트 생성'}
          </button>
        </form>
      </div>

      {terms.length > 0 && (
         <div className="bg-white/80 rounded-[2rem] shadow-xl border border-pink-100 overflow-hidden animate-in fade-in duration-500">
            <div className="flex border-b border-pink-50 p-2 bg-pink-50/20">
              <button onClick={() => setActiveTab('list')} className={`flex-1 py-4 text-sm font-black rounded-xl transition-all ${activeTab === 'list' ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-400'}`}>📖 용어 리스트 ({terms.length})</button>
              <button onClick={() => { if (quiz.length > 0) setActiveTab('quiz'); else handleStartQuiz(); }} className={`flex-1 py-4 text-sm font-black rounded-xl transition-all ${activeTab === 'quiz' ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-400'}`}>🧠 암기 퀴즈</button>
            </div>
            <div className="p-8">
              {activeTab === 'list' ? (
                <div className="overflow-x-auto rounded-2xl border border-pink-50">
                  <table className="w-full text-left">
                    <thead className="bg-pink-50/50 text-[10px] font-black text-[#A38A8A]/50 uppercase tracking-widest">
                      <tr><th className="p-4">약어</th><th className="p-4">원어</th><th className="p-4">뜻</th><th className="p-4">설명</th></tr>
                    </thead>
                    <tbody className="divide-y divide-pink-50 text-sm">
                      {terms.map((t, idx) => (
                        <tr key={idx} className="hover:bg-pink-50/10">
                          <td className="p-4 font-black text-pink-400">{t.abbreviation || '-'}</td>
                          <td className="p-4 font-bold text-gray-800">{t.term}</td>
                          <td className="p-4 font-bold text-gray-700">{t.meaning}</td>
                          <td className="p-4 text-xs text-gray-500 leading-relaxed">{t.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-6">
                  {quiz.map((q, qIdx) => (
                    <div key={qIdx} className="p-6 rounded-2xl border border-pink-100 bg-pink-50/10">
                      <p className="font-bold text-gray-800 mb-4">{q.question}</p>
                      <div className="grid md:grid-cols-2 gap-3">
                        {q.options.map((opt, oIdx) => (
                          <button key={oIdx} onClick={() => { if(!quizSubmitted) { const newAnswers = [...quizAnswers]; newAnswers[qIdx] = oIdx; setQuizAnswers(newAnswers); } }} className={`p-3 text-left rounded-xl border-2 text-sm transition-all ${quizSubmitted ? oIdx === q.correctAnswerIndex ? 'border-green-500 bg-green-50' : quizAnswers[qIdx] === oIdx ? 'border-red-400 bg-red-50' : 'border-gray-50' : quizAnswers[qIdx] === oIdx ? 'border-pink-300 bg-pink-50' : 'border-pink-50 bg-white'}`}>{opt}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {!quizSubmitted && <button onClick={() => setQuizSubmitted(true)} className="w-full py-4 bg-[#D1D9D0] text-gray-700 rounded-2xl font-black">채점하기</button>}
                </div>
              )}
            </div>
         </div>
      )}
    </div>
  );
};

export default MedicalTerminology;
