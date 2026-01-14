import React, { useState, useEffect } from 'react';
import { TrashItem, FeatureType } from '../types';

const RecycleBin: React.FC = () => {
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('partnur_trash');
    if (saved) {
      const parsed: TrashItem[] = JSON.parse(saved);
      // 30일이 지난 항목 자동 삭제 로직
      const now = new Date();
      const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
      const filtered = parsed.filter(item => {
        const deletedAt = new Date(item.deletedAt);
        return now.getTime() - deletedAt.getTime() < thirtyDaysMs;
      });
      
      if (filtered.length !== parsed.length) {
        localStorage.setItem('partnur_trash', JSON.stringify(filtered));
      }
      setTrashItems(filtered);
    }
  }, []);

  const saveTrash = (items: TrashItem[]) => {
    setTrashItems(items);
    localStorage.setItem('partnur_trash', JSON.stringify(items));
  };

  const handleRestore = (item: TrashItem) => {
    let storageKey = '';
    const type = item.sourceType;
    
    if (type === FeatureType.NURSING_PROCESS) storageKey = 'history_nursing';
    else if (type === FeatureType.MEDICAL_TERMINOLOGY) storageKey = 'history_medical';
    else if (type === FeatureType.FLASHCARDS) storageKey = 'history_flashcards';
    else if (type === FeatureType.EXAM_QUIZ) storageKey = 'history_quizzes';
    else if (type === FeatureType.INCORRECT_NOTES) storageKey = 'incorrect_notes';
    else return;

    const currentData = JSON.parse(localStorage.getItem(storageKey) || '[]');
    // 중복 체크 후 복구
    if (!currentData.some((d: any) => d.id === item.originalData.id)) {
      localStorage.setItem(storageKey, JSON.stringify([item.originalData, ...currentData]));
    }

    const newTrash = trashItems.filter(t => t.id !== item.id);
    saveTrash(newTrash);
    alert(`[${item.title}] 항목이 복구되었습니다.`);
  };

  const handlePermanentDelete = (id: string) => {
    if (window.confirm('이 항목을 영구 삭제하시겠습니까? 복구할 수 없습니다.')) {
      const newTrash = trashItems.filter(t => t.id !== id);
      saveTrash(newTrash);
    }
  };

  const clearTrash = () => {
    if (window.confirm('휴지통을 완전히 비우시겠습니까? 모든 데이터가 영구 삭제됩니다.')) {
      saveTrash([]);
    }
  };

  const restoreAll = () => {
    if (window.confirm('모든 항목을 복구하시겠습니까?')) {
      trashItems.forEach(item => handleRestore(item));
      saveTrash([]);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center bg-white/80 backdrop-blur-sm p-6 rounded-3xl border border-pink-100 shadow-sm">
        <div>
          <h3 className="text-xl font-black text-gray-800">보관된 항목 ({trashItems.length})</h3>
          <p className="text-xs text-gray-400 mt-1 font-bold">삭제 후 30일 동안 보관됩니다.</p>
        </div>
        <div className="flex gap-3">
          {trashItems.length > 0 && (
            <>
              <button 
                onClick={restoreAll}
                className="px-5 py-2.5 bg-pink-50 text-pink-600 rounded-xl text-xs font-black hover:bg-pink-100 transition-all"
              >
                전체 복구
              </button>
              <button 
                onClick={clearTrash}
                className="px-5 py-2.5 bg-red-50 text-red-400 rounded-xl text-xs font-black hover:bg-red-100 transition-all"
              >
                휴지통 비우기
              </button>
            </>
          )}
        </div>
      </div>

      {trashItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-40 bg-white/40 rounded-[3rem] border-2 border-dashed border-pink-100 opacity-60">
          <span className="text-6xl mb-4">🍃</span>
          <p className="text-lg font-black text-gray-400">휴지통이 비어 있습니다.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trashItems.map((item) => (
            <div key={item.id} className="bg-white rounded-[2rem] border border-pink-50 p-6 shadow-sm hover:shadow-md transition-all group flex flex-col justify-between h-56">
              <div>
                <div className="flex justify-between items-start mb-4">
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                    item.sourceType === FeatureType.NURSING_PROCESS ? 'bg-indigo-50 text-indigo-500 border-indigo-100' :
                    item.sourceType === FeatureType.EXAM_QUIZ ? 'bg-amber-50 text-amber-600 border-amber-100' :
                    'bg-pink-50 text-pink-500 border-pink-100'
                  }`}>
                    {item.sourceLabel}
                  </span>
                  <span className="text-[9px] text-gray-300 font-bold">
                    D-{30 - Math.floor((new Date().getTime() - new Date(item.deletedAt).getTime()) / (1000 * 60 * 60 * 24))}
                  </span>
                </div>
                <h4 className="text-base font-black text-gray-800 line-clamp-2 leading-tight mb-2">{item.title}</h4>
                <p className="text-[10px] text-gray-400 font-bold">삭제일: {new Date(item.deletedAt).toLocaleDateString()}</p>
              </div>
              
              <div className="flex gap-2 pt-4">
                <button 
                  onClick={() => handleRestore(item)}
                  className="flex-1 py-3 bg-gray-50 text-gray-600 rounded-xl text-xs font-black hover:bg-pink-50 hover:text-pink-600 transition-all border border-transparent hover:border-pink-100"
                >
                  복구
                </button>
                <button 
                  onClick={() => handlePermanentDelete(item.id)}
                  className="w-12 py-3 bg-white text-gray-300 rounded-xl flex items-center justify-center hover:bg-red-50 hover:text-red-400 transition-all border border-gray-100 hover:border-red-100"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecycleBin;
