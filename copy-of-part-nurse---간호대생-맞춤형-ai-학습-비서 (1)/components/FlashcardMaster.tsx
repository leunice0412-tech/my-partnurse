
import React, { useState, useRef } from 'react';
import { generateFlashcards } from '../services/geminiService';
import { Flashcard } from '../types';

const FlashcardMaster: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUploadTrigger = (e: React.MouseEvent) => {
    e.preventDefault();
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // 용량 제한 체크
    const MAX_SIZE = 15 * 1024 * 1024;
    let totalSize = 0;
    for (let i = 0; i < files.length; i++) totalSize += files[i].size;

    if (totalSize > MAX_SIZE) {
      alert(`파일 용량이 너무 큽니다. 15MB 이하로 업로드해주세요.`);
      return;
    }

    setLoading(true);
    const contents: (string | { data: string, mimeType: string })[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith('.pdf');
        
        if (isPdf) {
          const base64 = await readFileAsDataURL(file);
          contents.push({ data: base64, mimeType: 'application/pdf' });
        } else if (file.type.startsWith('image/')) {
          const base64 = await readFileAsDataURL(file);
          contents.push({ data: base64, mimeType: file.type });
        } else {
          const text = await file.text();
          contents.push(text);
        }
      }
      
      const generated = await generateFlashcards(contents);
      setFlashcards(generated);
      setCurrentIndex(0);
      setIsFlipped(false);
    } catch (err: any) {
      alert('카드 생성에 실패했습니다. 파일이 너무 복잡하거나 용량이 클 수 있습니다.');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-[2rem] shadow-sm border border-pink-100 text-center">
        <h3 className="text-xl font-black mb-4 flex items-center justify-center gap-3">
          <span className="text-pink-400">🗂️</span> 자료 기반 자동 플래시카드
        </h3>
        <p className="text-sm text-gray-500 mb-6 font-medium">전공 서적이나 강의 노트를 올리면 핵심 개념 카드를 만듭니다.</p>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          className="hidden" 
          multiple 
          accept=".pdf,.txt,image/*,application/pdf,text/plain"
        />
        <button
          type="button"
          onClick={handleFileUploadTrigger}
          disabled={loading}
          className="px-10 py-4 bg-[#D1D9D0] text-gray-700 rounded-2xl font-black shadow-lg hover:bg-[#C2CDC1] transition-all active:scale-95"
        >
          {loading ? 'AI 분석 중 (약 30~60초)...' : '새로운 전공 자료 업로드'}
        </button>
      </div>

      {flashcards.length > 0 && !loading && (
        <div className="flex flex-col items-center gap-8 animate-in fade-in duration-500">
          <div className="w-full max-w-2xl h-80 relative perspective">
            <div onClick={() => setIsFlipped(!isFlipped)} className={`w-full h-full duration-500 preserve-3d cursor-pointer ${isFlipped ? 'rotate-y-180' : ''}`}>
              <div className="absolute inset-0 backface-hidden bg-white rounded-[2.5rem] shadow-xl border-2 border-pink-50 flex flex-col items-center justify-center p-10 text-center">
                <span className="text-[10px] font-black text-pink-300 uppercase tracking-widest mb-4">Question</span>
                <p className="text-xl font-bold text-gray-800">{flashcards[currentIndex]?.question}</p>
                <span className="absolute bottom-6 text-[10px] text-gray-300 font-bold">터치하여 정답 확인</span>
              </div>
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-pink-50 rounded-[2.5rem] shadow-xl border-2 border-pink-200 flex flex-col items-center justify-center p-10 text-center">
                <span className="text-[10px] font-black text-pink-400 uppercase tracking-widest mb-4">Answer</span>
                <p className="text-lg font-black text-pink-700">{flashcards[currentIndex]?.answer}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button onClick={() => { setIsFlipped(false); setCurrentIndex(p => (p - 1 + flashcards.length) % flashcards.length); }} className="w-12 h-12 rounded-full bg-white border border-pink-100 flex items-center justify-center shadow-sm">←</button>
            <span className="font-black text-[#A38A8A]">{currentIndex + 1} / {flashcards.length}</span>
            <button onClick={() => { setIsFlipped(false); setCurrentIndex(p => (p + 1) % flashcards.length); }} className="w-12 h-12 rounded-full bg-white border border-pink-100 flex items-center justify-center shadow-sm">→</button>
          </div>
        </div>
      )}
      <style>{`.perspective { perspective: 1000px; } .preserve-3d { transform-style: preserve-3d; } .backface-hidden { backface-visibility: hidden; } .rotate-y-180 { transform: rotateY(180deg); }`}</style>
    </div>
  );
};

export default FlashcardMaster;
