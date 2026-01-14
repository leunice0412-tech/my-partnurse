
import React, { useState, useEffect } from 'react';
import { IncorrectNoteItem } from '../types';

const IncorrectNotes: React.FC = () => {
  const [notes, setNotes] = useState<IncorrectNoteItem[]>([]);

  useEffect(() => {
    const savedNotes = JSON.parse(localStorage.getItem('incorrect_notes') || '[]');
    setNotes(savedNotes);
  }, []);

  const removeNote = (id: string) => {
    if (window.confirm('이 오답 노트를 영구적으로 삭제하시겠습니까?')) {
      const updatedNotes = notes.filter(note => note.id !== id);
      setNotes(updatedNotes);
      localStorage.setItem('incorrect_notes', JSON.stringify(updatedNotes));
    }
  };

  const clearAllNotes = () => {
    if (window.confirm('모든 오답 노트를 영구적으로 삭제하시겠습니까?')) {
      setNotes([]);
      localStorage.removeItem('incorrect_notes');
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="flex justify-between items-center bg-white/80 backdrop-blur-sm p-6 rounded-3xl border border-pink-100 shadow-sm">
        <div>
          <h3 className="text-xl font-black text-gray-800 flex items-center gap-2">
            <span className="text-[#CC9DB4]">✍️</span> 나의 오답 저장소
          </h3>
          <p className="text-sm text-gray-500 mt-1">의학 용어 및 단어장 퀴즈에서 놓쳤던 개념들을 복습하세요. ({notes.length}개)</p>
        </div>
        {notes.length > 0 && (
          <button 
            onClick={clearAllNotes}
            className="px-4 py-2 bg-pink-50 text-pink-400 rounded-xl text-xs font-black hover:bg-pink-100 transition-colors"
          >
            전체 삭제
          </button>
        )}
      </div>

      {notes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 bg-white/40 rounded-[3rem] border-2 border-dashed border-pink-100">
          <div className="w-20 h-20 bg-pink-50 rounded-full flex items-center justify-center text-3xl mb-4">✨</div>
          <p className="text-[#A38A8A] font-black text-lg">아직 오답이 없습니다!</p>
          <p className="text-gray-400 text-sm mt-1">퀴즈를 풀고 부족한 부분을 채워보세요.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-6 duration-700">
          {notes.map((note) => (
            <div key={note.id} className="bg-white/90 backdrop-blur-sm rounded-[2rem] border border-pink-100 overflow-hidden shadow-sm hover:shadow-md transition-all group flex flex-col">
              <div className="bg-[#D9BDBE]/20 p-6 flex justify-between items-start border-b border-pink-50">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-white/80 text-[#CC9DB4] rounded-full text-[10px] font-black uppercase tracking-widest border border-pink-100">
                      Incorrect
                    </span>
                    {note.source === 'wordbook' && (
                       <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase border border-emerald-100">
                          Wordbook Quiz
                       </span>
                    )}
                    <span className="text-[10px] text-gray-400 font-bold">
                      {new Date(note.addedDate).toLocaleDateString()}
                    </span>
                  </div>
                  <h4 className="text-md font-bold text-gray-800 leading-relaxed">{note.question}</h4>
                </div>
                <button 
                  onClick={() => removeNote(note.id)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-gray-300 hover:bg-white hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                >
                  ×
                </button>
              </div>

              <div className="p-6 space-y-4 flex-1 flex flex-col">
                <div className="grid grid-cols-1 gap-2">
                  <div className="p-3 bg-red-50/50 rounded-xl border border-red-100">
                    <p className="text-[9px] font-black text-red-400 uppercase mb-1">나의 오답</p>
                    <p className="text-sm font-bold text-red-700">
                      {note.userAnswerIndex !== -1 ? `${note.userAnswerIndex + 1}) ${note.options[note.userAnswerIndex]}` : '미선택'}
                    </p>
                  </div>
                  <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
                    <p className="text-[9px] font-black text-emerald-500 uppercase mb-1">정답</p>
                    <p className="text-sm font-bold text-emerald-800">{note.correctAnswerIndex + 1}) {note.options[note.correctAnswerIndex]}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-pink-50 flex-1">
                   <div className="flex items-center gap-2 mb-2">
                      <span className="text-pink-400">💡</span>
                      <p className="text-[10px] font-black text-[#A38A8A] uppercase tracking-widest">상세 해설 및 리마인드</p>
                   </div>
                   <div className="bg-white/50 p-4 rounded-2xl border border-pink-50">
                      <p className="text-sm font-black text-gray-800 mb-2">관련 용어: <span className="text-pink-600">{note.term}</span></p>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed font-medium bg-slate-50 p-3 rounded-xl border border-slate-100">
                        {note.explanation || '이 문제에 대한 추가 해설이 없습니다.'}
                      </p>
                   </div>
                </div>
                
                <button 
                  onClick={() => removeNote(note.id)}
                  className="w-full mt-4 py-3 bg-[#D1D9D0] text-gray-700 rounded-xl font-black text-xs hover:bg-[#C2CDC1] transition-all shadow-sm"
                >
                  완벽히 외움 (삭제하기)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default IncorrectNotes;
