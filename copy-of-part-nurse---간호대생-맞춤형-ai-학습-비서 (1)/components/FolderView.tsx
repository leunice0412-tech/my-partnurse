
import React, { useState, useEffect, useMemo } from 'react';
import { SubjectFolder, SubFolder, TrashItem, FeatureType } from '../types';

interface FolderViewProps {
  onSelectTarget: (subject: SubjectFolder, subFolder: SubFolder) => void;
}

const FolderView: React.FC<FolderViewProps> = ({ onSelectTarget }) => {
  const [subjects, setSubjects] = useState<SubjectFolder[]>(() => {
    const saved = localStorage.getItem('partnur_subjects');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [subFolders, setSubFolders] = useState<SubFolder[]>(() => {
    const saved = localStorage.getItem('partnur_subfolders');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeSubject, setActiveSubject] = useState<SubjectFolder | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingType, setEditingType] = useState<'subject' | 'sub' | null>(null);
  const [newName, setNewName] = useState('');

  // 다중 선택 관련 상태
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  const palette = [
    '#F5E1E2', '#F2E3D5', '#F9F9E2', '#E7F2E6', 
    '#DAE8E5', '#E1E4F2', '#D1E1E9', '#BCC2B8', '#E9E5EE'
  ];

  const colors = useMemo(() => [...palette].sort(() => Math.random() - 0.5), []);
  const [selectedColor, setSelectedColor] = useState(colors[0]);

  useEffect(() => {
    localStorage.setItem('partnur_subjects', JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('partnur_subfolders', JSON.stringify(subFolders));
  }, [subFolders]);

  // 뷰가 바뀔 때 선택 모드 해제
  useEffect(() => {
    setIsSelectionMode(false);
    setSelectedIds(new Set());
  }, [activeSubject]);

  const openCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setEditingType(activeSubject ? 'sub' : 'subject');
    setNewName('');
    if (!activeSubject) setSelectedColor(colors[0]);
    setIsModalOpen(true);
  };

  const openEditModal = (e: React.MouseEvent, id: string, type: 'subject' | 'sub', currentName: string, currentColor?: string) => {
    e.preventDefault();
    e.stopPropagation(); 
    
    setIsEditing(true);
    setEditingId(id);
    setEditingType(type);
    setNewName(currentName);
    if (currentColor) setSelectedColor(currentColor);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    if (isEditing && editingId) {
      if (editingType === 'subject') {
        setSubjects(subjects.map(s => s.id === editingId ? { ...s, name: newName, color: selectedColor } : s));
      } else {
        setSubFolders(subFolders.map(sf => sf.id === editingId ? { ...sf, name: newName } : sf));
      }
    } else {
      if (!activeSubject) {
        const newSubject: SubjectFolder = {
          id: Date.now().toString(),
          name: newName,
          color: selectedColor,
          createdAt: new Date().toISOString()
        };
        setSubjects([...subjects, newSubject]);
      } else {
        const newSub: SubFolder = {
          id: Date.now().toString(),
          parentId: activeSubject.id,
          name: newName,
          color: activeSubject.color,
          createdAt: new Date().toISOString()
        };
        setSubFolders([...subFolders, newSub]);
      }
    }

    setNewName('');
    setIsModalOpen(false);
  };

  const handleDeleteItem = (id: string, type: 'subject' | 'sub', e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    const confirmMessage = type === 'subject' 
      ? `이 폴더를 휴지통으로 이동하시겠습니까?\n내부의 모든 하위 폴더도 함께 이동됩니다.`
      : `이 폴더를 휴지통으로 이동하시겠습니까?`;

    if (window.confirm(confirmMessage)) {
      const trash: TrashItem[] = JSON.parse(localStorage.getItem('partnur_trash') || '[]');
      const now = new Date().toISOString();

      if (type === 'subject') {
        const target = subjects.find(s => s.id === id);
        if (target) {
          const newItem: TrashItem = {
            id: Math.random().toString(36).substr(2, 9),
            sourceType: FeatureType.LECTURE_SUMMARY,
            sourceLabel: '과목 폴더',
            originalData: target,
            deletedAt: now,
            title: target.name
          };
          localStorage.setItem('partnur_trash', JSON.stringify([newItem, ...trash]));
        }
        setSubjects(prev => prev.filter(s => s.id !== id));
        setSubFolders(prev => prev.filter(sf => sf.parentId !== id));
        if (activeSubject?.id === id) setActiveSubject(null);
      } else {
        const target = subFolders.find(sf => sf.id === id);
        if (target) {
          const newItem: TrashItem = {
            id: Math.random().toString(36).substr(2, 9),
            sourceType: FeatureType.LECTURE_SUMMARY,
            sourceLabel: '하위 폴더',
            originalData: target,
            deletedAt: now,
            title: target.name
          };
          localStorage.setItem('partnur_trash', JSON.stringify([newItem, ...trash]));
        }
        setSubFolders(prev => prev.filter(sf => sf.id !== id));
      }
      setIsModalOpen(false);
    }
  };

  const toggleSelection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    
    if (window.confirm(`선택한 ${selectedIds.size}개의 폴더를 휴지통으로 이동하시겠습니까?`)) {
      const trash: TrashItem[] = JSON.parse(localStorage.getItem('partnur_trash') || '[]');
      const now = new Date().toISOString();
      let updatedTrash = [...trash];

      if (!activeSubject) {
        const targets = subjects.filter(s => selectedIds.has(s.id));
        targets.forEach(t => {
          updatedTrash.unshift({
            id: Math.random().toString(36).substr(2, 9),
            sourceType: FeatureType.LECTURE_SUMMARY,
            sourceLabel: '과목 폴더',
            originalData: t,
            deletedAt: now,
            title: t.name
          });
        });
        localStorage.setItem('partnur_trash', JSON.stringify(updatedTrash));
        setSubjects(prev => prev.filter(s => !selectedIds.has(s.id)));
        setSubFolders(prev => prev.filter(sf => !selectedIds.has(sf.parentId)));
      } else {
        const targets = subFolders.filter(sf => selectedIds.has(sf.id));
        targets.forEach(t => {
          updatedTrash.unshift({
            id: Math.random().toString(36).substr(2, 9),
            sourceType: FeatureType.LECTURE_SUMMARY,
            sourceLabel: '하위 폴더',
            originalData: t,
            deletedAt: now,
            title: t.name
          });
        });
        localStorage.setItem('partnur_trash', JSON.stringify(updatedTrash));
        setSubFolders(prev => prev.filter(sf => !selectedIds.has(sf.id)));
      }
      setIsSelectionMode(false);
      setSelectedIds(new Set());
    }
  };

  const selectAll = () => {
    const currentItems = !activeSubject ? subjects : subFolders.filter(sf => sf.parentId === activeSubject.id);
    setSelectedIds(new Set(currentItems.map(item => item.id)));
  };

  const filteredSubFolders = subFolders.filter(sf => sf.parentId === activeSubject?.id);

  return (
    <div className="animate-in fade-in duration-500 relative">
      <header className="mb-10 pt-4"> {/* 흰 선(border-t) 제거 및 여백 조정 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex flex-col">
            <nav className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-400">
              <button 
                onClick={() => setActiveSubject(null)}
                className={`hover:text-pink-600 transition-colors ${!activeSubject ? 'text-pink-600' : ''}`}
              >
                과목
              </button>
              {activeSubject && (
                <>
                  <span className="text-gray-300">/</span>
                  <span className="text-gray-900">{activeSubject.name}</span>
                </>
              )}
            </nav>
            {activeSubject && (
              <button 
                onClick={() => setActiveSubject(null)}
                className="mt-8 w-fit flex items-center gap-2 text-[10px] font-black text-pink-600 bg-white px-5 py-2.5 rounded-xl hover:bg-pink-50 transition-all border border-pink-100 shadow-sm"
              >
                ← 과목 목록으로
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-3 self-end sm:self-center">
            {!isSelectionMode ? (
              <button 
                onClick={() => setIsSelectionMode(true)}
                className="px-5 py-2.5 bg-white text-gray-600 rounded-2xl text-xs font-black border border-gray-100 hover:bg-gray-50 transition-all shadow-sm flex items-center gap-2"
              >
                <span>✔️</span> 선택
              </button>
            ) : (
              <>
                <button 
                  onClick={selectAll}
                  className="px-5 py-2.5 bg-white text-pink-600 rounded-2xl text-xs font-black border border-pink-50 hover:bg-pink-50 transition-all shadow-sm"
                >
                  전체 선택
                </button>
                <button 
                  onClick={() => setIsSelectionMode(false)}
                  className="px-5 py-2.5 bg-gray-800 text-white rounded-2xl text-xs font-black hover:bg-gray-900 transition-all shadow-sm"
                >
                  취소
                </button>
              </>
            )}
            <h1 className="hidden sm:block text-2xl font-black text-gray-900 tracking-tight ml-4">
              {!activeSubject ? "강의 폴더" : activeSubject.name}
            </h1>
          </div>
        </div>
      </header>

      {/* 폴더 크기를 약 4cm(160px) 정도로 크게 유지하는 반응형 그리드 */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-6 md:gap-8">
        {!isSelectionMode && (
          <button 
            onClick={openCreateModal}
            className="aspect-square rounded-[2.5rem] border-2 border-dashed border-pink-100 flex flex-col items-center justify-center gap-3 text-pink-200 hover:text-pink-400 hover:border-pink-300 transition-all hover:bg-white/50 group bg-white/20"
          >
            <div className="w-12 h-12 rounded-full bg-pink-50 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
              +
            </div>
            <span className="font-black uppercase tracking-widest text-[10px]">
              추가
            </span>
          </button>
        )}

        {!activeSubject ? (
          subjects.map((subject) => (
            <div 
              key={subject.id}
              onClick={(e) => isSelectionMode ? toggleSelection(subject.id, e) : setActiveSubject(subject)}
              style={{ backgroundColor: subject.color }}
              className={`aspect-square rounded-[2.5rem] shadow-sm p-6 md:p-8 flex flex-col justify-end cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all relative group border ${selectedIds.has(subject.id) ? 'ring-4 ring-pink-400 ring-offset-2' : 'border-black/5'}`}
            >
              {isSelectionMode ? (
                <div className="absolute top-4 right-4 w-7 h-7 rounded-full border-2 bg-white flex items-center justify-center shadow-sm">
                  {selectedIds.has(subject.id) && <div className="w-4 h-4 rounded-full bg-pink-400"></div>}
                </div>
              ) : (
                <div className="absolute top-4 right-4 flex gap-1 z-[20] opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    type="button"
                    onClick={(e) => openEditModal(e, subject.id, 'subject', subject.name, subject.color)}
                    className="w-8 h-8 rounded-full bg-white/90 shadow-md text-gray-800 flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-black/5 text-[11px]"
                    title="수정"
                  >
                    ✎
                  </button>
                  <button 
                    type="button"
                    onClick={(e) => handleDeleteItem(subject.id, 'subject', e)}
                    className="w-8 h-8 rounded-full bg-white/90 shadow-md text-red-500 flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-black/5 font-bold text-[11px]"
                    title="삭제"
                  >
                    ×
                  </button>
                </div>
              )}
              <div className="relative z-[1]">
                <h3 className="text-sm md:text-base font-black text-gray-800 leading-tight mb-1 truncate pr-2">{subject.name}</h3>
                <p className="text-[8px] md:text-[10px] font-black text-gray-800/40 uppercase tracking-widest">Course</p>
              </div>
            </div>
          ))
        ) : (
          filteredSubFolders.map((sub) => (
            <div 
              key={sub.id}
              onClick={(e) => isSelectionMode ? toggleSelection(sub.id, e) : onSelectTarget(activeSubject, sub)}
              style={{ backgroundColor: sub.color }}
              className={`aspect-square rounded-[2.5rem] shadow-sm p-6 md:p-8 flex flex-col justify-end cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all relative group border ${selectedIds.has(sub.id) ? 'ring-4 ring-pink-400 ring-offset-2' : 'border-black/5'}`}
            >
              {isSelectionMode ? (
                <div className="absolute top-4 right-4 w-7 h-7 rounded-full border-2 bg-white flex items-center justify-center shadow-sm">
                  {selectedIds.has(sub.id) && <div className="w-4 h-4 rounded-full bg-pink-400"></div>}
                </div>
              ) : (
                <div className="absolute top-4 right-4 flex gap-1 z-[20] opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    type="button"
                    onClick={(e) => openEditModal(e, sub.id, 'sub', sub.name)}
                    className="w-8 h-8 rounded-full bg-white/90 shadow-md text-gray-800 flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-black/5 text-[11px]"
                    title="수정"
                  >
                    ✎
                </button>
                  <button 
                    type="button"
                    onClick={(e) => handleDeleteItem(sub.id, 'sub', e)}
                    className="w-8 h-8 rounded-full bg-white/90 shadow-md text-red-500 flex items-center justify-center hover:scale-110 active:scale-95 transition-all border border-black/5 font-bold text-[11px]"
                    title="삭제"
                  >
                    ×
                  </button>
                </div>
              )}
              <div className="relative z-[1]">
                <h3 className="text-sm md:text-base font-black text-gray-800 leading-tight mb-1 truncate pr-2">{sub.name}</h3>
                <p className="text-[8px] md:text-[10px] font-black text-gray-800/40 uppercase tracking-widest">Week</p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 다중 선택 하단 액션 바 */}
      {isSelectionMode && selectedIds.size > 0 && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] bg-white border border-gray-100 shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-full px-8 py-4 flex items-center gap-10 animate-in slide-in-from-bottom-10 duration-300">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-pink-500 text-white text-xs font-black flex items-center justify-center">
              {selectedIds.size}
            </span>
            <p className="text-sm font-black text-gray-700">항목 선택됨</p>
          </div>
          <div className="h-6 w-[1px] bg-gray-200"></div>
          <button 
            onClick={handleBulkDelete}
            className="px-6 py-2 bg-red-50 text-red-500 rounded-full text-xs font-black hover:bg-red-500 hover:text-white transition-all flex items-center gap-2"
          >
            <span>🗑️</span> 휴지통으로 이동
          </button>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="bg-[#D9BDBE] p-8 text-white" style={{ backgroundColor: activeSubject ? activeSubject.color : selectedColor }}>
              <h2 className="text-2xl font-black">
                {isEditing ? "정보 수정" : (!activeSubject ? "새 과목 생성" : "새 하위 폴더")}
              </h2>
              <p className="text-white/80 text-sm mt-1">폴더를 체계적으로 분류해 공부 효율을 높이세요.</p>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">폴더 이름</label>
                <input 
                  autoFocus
                  type="text" 
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={!activeSubject ? "예: 성인간호학 III" : "예: 1주차 암 간호"}
                  className="w-full p-5 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-4 focus:ring-pink-50 focus:border-pink-200 outline-none font-bold text-gray-700"
                />
              </div>
              
              {editingType === 'subject' && (
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">컬러 테마</label>
                  <div className="grid grid-cols-5 gap-3">
                    {colors.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`aspect-square rounded-full border-4 transition-all hover:scale-110 ${
                          selectedColor === color ? 'border-gray-800 scale-110' : 'border-white'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-4 bg-gray-50 text-gray-400 rounded-2xl font-black text-sm hover:bg-gray-100 transition-all"
                  >
                    취소
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] px-10 py-4 bg-[#D1D9D0] text-gray-700 rounded-2xl font-black text-sm shadow-xl hover:bg-[#C2CDC1] transition-all"
                  >
                    {isEditing ? "수정 완료" : "폴더 생성"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FolderView;
