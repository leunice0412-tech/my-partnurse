
import React, { useState, useRef, useEffect } from 'react';
import { generateSummary, SummaryInput } from '../services/geminiService';
import { SubjectFolder, SubFolder, SummaryHistoryItem, TrashItem, FeatureType } from '../types';
import FolderView from './FolderView';

interface QueuedFile {
  name: string;
  type: 'text' | 'file';
  data: string | { data: string, mimeType: string };
}

const SummaryGeneration: React.FC = () => {
  const [target, setTarget] = useState<{ subject: SubjectFolder; sub: SubFolder } | null>(null);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [fileQueue, setFileQueue] = useState<QueuedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 히스토리 관리
  const [history, setHistory] = useState<SummaryHistoryItem[]>(() => {
    const saved = localStorage.getItem('history_summaries');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('history_summaries', JSON.stringify(history));
  }, [history]);

  if (!target) {
    return (
      <div className="-mt-4 md:-mt-10 animate-in fade-in duration-500">
         <FolderView onSelectTarget={(subject, sub) => setTarget({ subject, sub })} />
      </div>
    );
  }

  const { subject, sub } = target;

  const handleStartSummary = async () => {
    const inputs: SummaryInput[] = [];
    if (inputText.trim()) inputs.push({ type: 'text', content: inputText });
    fileQueue.forEach(item => {
      if (item.type === 'text') inputs.push({ type: 'text', content: item.data as string });
      else {
        const fileData = item.data as { data: string, mimeType: string };
        inputs.push({ type: 'file', data: fileData.data, mimeType: fileData.mimeType });
      }
    });

    if (inputs.length === 0) {
      alert('정리할 강의 내용이나 파일을 추가해 주세요.');
      return;
    }

    setLoading(true);
    setSummary(null);
    try {
      const result = await generateSummary(inputs);
      setSummary(result);
      
      const newItem: SummaryHistoryItem = {
        id: Date.now().toString(),
        subjectId: subject.id,
        subFolderId: sub.id,
        timestamp: new Date().toLocaleString(),
        title: `${sub.name} 요약 리포트`,
        content: result
      };
      setHistory(prev => [newItem, ...prev]);
    } catch (error) {
      console.error(error);
      alert('정리본 생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const moveToTrash = (item: SummaryHistoryItem) => {
    const trash: TrashItem[] = JSON.parse(localStorage.getItem('partnur_trash') || '[]');
    const newTrashItem: TrashItem = {
      id: Math.random().toString(36).substr(2, 9),
      sourceType: FeatureType.LECTURE_SUMMARY,
      sourceLabel: '요약 리포트',
      originalData: item,
      deletedAt: new Date().toISOString(),
      title: item.title
    };
    localStorage.setItem('partnur_trash', JSON.stringify([newTrashItem, ...trash]));
  };

  const deleteHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('이 리포트를 휴지통으로 이동하시겠습니까?')) {
      const targetItem = history.find(h => h.id === id);
      if (targetItem) moveToTrash(targetItem);
      setHistory(prev => prev.filter(h => h.id !== id));
      if (summary && history.find(h => h.id === id)?.content === summary) {
        setSummary(null);
      }
    }
  };

  const loadFromHistory = (item: SummaryHistoryItem) => {
    setSummary(item.content);
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const removeFile = (index: number) => {
    setFileQueue(prev => prev.filter((_, i) => i !== index));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const newQueuedFiles: QueuedFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        if (file.type === "text/plain" || file.name.toLowerCase().endsWith('.txt')) {
          const text = await file.text();
          newQueuedFiles.push({ name: file.name, type: 'text', data: text });
        } else if (file.type === "application/pdf" || file.name.toLowerCase().endsWith('.pdf')) {
          const base64Content = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => resolve((event.target?.result as string).split(',')[1]);
            reader.onerror = (err) => reject(err);
            reader.readAsDataURL(file);
          });
          newQueuedFiles.push({ name: file.name, type: 'file', data: { data: base64Content, mimeType: 'application/pdf' } });
        }
      } catch (err) { console.error("File upload error:", err); }
    }
    setFileQueue(prev => [...prev, ...newQueuedFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const renderText = (text: string) => {
    if (!text.includes('**')) return text;
    return text.split('**').map((part, i) => (
      i % 2 === 1 ? <strong key={i} className="text-slate-900 bg-yellow-100/80 px-1 rounded-sm">{part}</strong> : part
    ));
  };

  const renderSummaryBody = (content: string) => {
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];

    lines.forEach((line, i) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('# ')) {
        elements.push(<h1 key={i} className="text-3xl md:text-5xl font-black text-slate-900 border-b-8 border-slate-900/5 pb-4 mt-12 md:mt-16 mb-2">{trimmed.replace('# ', '')}</h1>);
      } else if (trimmed.startsWith('## ')) {
        elements.push(<h2 key={i} className="text-xl md:text-2xl font-black text-slate-800 mt-2 mb-10 pl-4 border-l-8 border-[#D1D9D0] bg-[#D1D9D0]/10 py-2 rounded-r-xl">{trimmed.replace('## ', '')}</h2>);
      } else if (trimmed.startsWith('### ')) {
        elements.push(<h3 key={i} className="text-lg md:text-xl font-bold text-slate-700 mt-8 md:mt-10 mb-4 flex items-center gap-3"><span className="w-3 h-3 bg-[#D1D9D0] rounded-full"></span> {trimmed.replace('### ', '')}</h3>);
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        elements.push(<li key={i} className="ml-6 md:ml-8 mb-3 list-disc pl-2 text-slate-600 leading-relaxed font-medium text-base md:text-lg">{renderText(trimmed.substring(2))}</li>);
      } else if (trimmed) {
        elements.push(<p key={i} className="mb-6 text-slate-600 leading-relaxed text-base md:text-lg">{renderText(trimmed)}</p>);
      }
    });
    return elements;
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
        <button 
          onClick={() => setTarget(null)}
          className="flex items-center gap-2 text-xs font-black text-pink-600 bg-white px-5 py-3 rounded-2xl hover:bg-pink-50 transition-all border border-pink-100 shadow-sm"
        >
          ← 다른 과목 선택
        </button>
        <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl shadow-sm border border-slate-100">
          <div className="w-5 h-5 rounded-full shadow-inner" style={{ backgroundColor: subject.color }}></div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{subject.name}</span>
            <span className="text-sm font-black text-slate-700">{sub.name}</span>
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="bg-white/40 p-6 rounded-[2rem] border border-pink-100/50">
          <h4 className="text-[10px] font-black text-[#A38A8A] uppercase tracking-[0.2em] mb-4">Saved Reports ({history.length})</h4>
          <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
            {history.map((item) => (
              <div 
                key={item.id}
                onClick={() => loadFromHistory(item)}
                className="flex-shrink-0 w-64 bg-white p-4 rounded-2xl border border-pink-50 shadow-sm cursor-pointer hover:border-pink-300 transition-all group relative"
              >
                <button 
                  onClick={(e) => deleteHistory(item.id, e)}
                  className="absolute top-2 right-2 w-5 h-5 bg-pink-50 text-pink-300 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100"
                >
                  ×
                </button>
                <p className="text-[9px] text-pink-400 font-black mb-2 uppercase">{item.timestamp}</p>
                <p className="text-xs font-bold text-gray-700 truncate">{item.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!summary && !loading && (
        <div className="bg-white p-8 md:p-12 rounded-[2.5rem] md:rounded-[3rem] shadow-2xl border border-slate-100 animate-in slide-in-from-bottom-8 duration-700">
          <div className="flex flex-col md:flex-row justify-between items-start mb-10 md:mb-12 gap-6">
            <div>
              <h3 className="text-2xl md:text-3xl font-black text-slate-900 flex items-center gap-4">
                <span className="w-12 h-12 md:w-14 md:h-14 bg-[#D1D9D0]/20 rounded-2xl flex items-center justify-center text-2xl md:text-3xl shadow-inner">📝</span>
                요약 노트
              </h3>
            </div>
            <div className="w-full md:w-auto flex gap-3">
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".txt,.pdf,text/plain,application/pdf" multiple />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 md:flex-none px-6 py-4 bg-[#D1D9D0]/10 text-[#5A6A59] rounded-2xl text-sm font-black hover:bg-[#D1D9D0]/20 transition-all border border-[#D1D9D0]/30 flex items-center justify-center gap-3 shadow-sm"
              >
                자료 추가 (PDF/TXT)
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-10">
            <div className="space-y-4">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">필기 내용 입력</label>
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="오늘 수업에서 중요했던 내용을 입력하세요..."
                className="w-full h-64 md:h-80 p-6 md:p-8 border-2 border-slate-100 rounded-[2rem] md:rounded-[2.5rem] focus:ring-8 focus:ring-[#D1D9D0]/10 focus:border-[#D1D9D0] outline-none transition-all resize-none bg-slate-50/50 text-base leading-relaxed font-medium"
              />
            </div>
            <div className="space-y-4">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">첨부 자료 ({fileQueue.length})</label>
              <div className="w-full h-64 md:h-80 p-6 md:p-8 bg-slate-50/30 border-2 border-dashed border-slate-200 rounded-[2rem] md:rounded-[2.5rem] overflow-y-auto custom-scrollbar flex flex-col gap-4">
                {fileQueue.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-300 opacity-80">
                    <span className="text-4xl md:text-5xl mb-4">📚</span>
                    <p className="text-sm font-black">자료 파일을 올려주세요.</p>
                  </div>
                ) : (
                  fileQueue.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between bg-white p-4 md:p-5 rounded-2xl border border-slate-100 shadow-sm animate-in zoom-in-95 hover:border-[#D1D9D0] transition-all">
                      <div className="flex items-center gap-4">
                        <span className="text-2xl">📄</span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-700 truncate max-w-[120px] md:max-w-[180px]">{file.name}</p>
                          <p className="text-[10px] text-[#5A6A59] uppercase font-black">{file.type}</p>
                        </div>
                      </div>
                      <button onClick={() => removeFile(idx)} className="w-10 h-10 rounded-full flex items-center justify-center text-slate-300 hover:bg-red-50 hover:text-red-500 transition-all">×</button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <button
            onClick={handleStartSummary}
            disabled={loading || (fileQueue.length === 0 && !inputText.trim())}
            className="mt-10 md:mt-12 w-full py-6 md:py-8 bg-[#5A6A59] text-white rounded-[2rem] md:rounded-[2.5rem] font-black shadow-2xl hover:bg-[#4A5A49] transition-all transform active:scale-[0.98] disabled:bg-slate-200 disabled:shadow-none text-lg md:text-xl flex items-center justify-center gap-4"
          >
            AI 요약 리포트 생성
          </button>
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-32 md:py-48 space-y-12 animate-in fade-in duration-700">
          <div className="relative w-32 h-32 md:w-40 md:h-40">
            <div className="absolute inset-0 border-[10px] md:border-[12px] border-slate-100 rounded-full"></div>
            <div className="absolute inset-0 border-[10px] md:border-[12px] border-[#D1D9D0] border-t-transparent rounded-full animate-spin shadow-2xl shadow-[#D1D9D0]/20"></div>
            <div className="absolute inset-0 flex items-center justify-center text-3xl md:text-4xl">🧠</div>
          </div>
          <div className="text-center px-6">
            <p className="text-slate-900 font-black text-3xl md:text-4xl tracking-tight animate-pulse">로딩중...</p>
          </div>
        </div>
      )}

      {summary && (
        <div className="space-y-8 md:space-y-10 animate-in fade-in zoom-in-95 duration-1000">
          <div className="bg-white rounded-[2.5rem] md:rounded-[3.5rem] shadow-2xl border-2 border-slate-100 overflow-hidden print:shadow-none print:border-none print:m-0 print:p-0">
            <div className="bg-[#E0D5CB] p-10 md:p-16 text-[#4A3A3A] relative overflow-hidden print:p-10 print:bg-[#E0D5CB]">
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#D1D9D0]/30 rounded-full -mr-48 -mt-48 blur-3xl"></div>
              <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="px-4 py-1.5 bg-white/40 border border-white/60 rounded-full text-[10px] md:text-[11px] font-black uppercase tracking-widest text-[#4A3A3A]">
                      Nursing Study Guide
                    </span>
                    <span className="text-[10px] md:text-[11px] font-black uppercase tracking-widest text-[#8B7B6A]">
                      {subject.name} > {sub.name}
                    </span>
                  </div>
                  <h4 className="text-4xl md:text-6xl font-black tracking-tighter leading-none">전공 통합 리포트</h4>
                  <div className="flex items-center gap-3 text-[#8B7B6A] font-bold">
                    <div className="hidden sm:block w-10 h-1 bg-[#D1D9D0] rounded-full"></div>
                    <span className="text-sm">Nursing Education Framework for SN</span>
                  </div>
                </div>
                <div className="w-full md:w-auto flex gap-4 print:hidden">
                  <button 
                    onClick={() => window.print()}
                    className="flex-1 md:flex-none bg-white/40 hover:bg-white/60 px-6 md:px-8 py-4 md:py-5 rounded-2xl text-xs font-black border border-white/60 transition-all backdrop-blur-md flex items-center justify-center gap-3 shadow-xl text-[#4A3A3A]"
                  >
                    🖨️ PDF/인쇄
                  </button>
                </div>
              </div>
            </div>
            
            <div className="p-8 md:p-16 lg:p-24 bg-white relative print:p-8">
              <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
              
              <div className="max-w-4xl mx-auto relative z-10">
                <div className="prose prose-slate prose-lg max-w-none">
                  {renderSummaryBody(summary)}
                </div>
              </div>
            </div>
            
            <div className="bg-slate-50 px-10 md:px-16 py-8 md:py-10 flex justify-between items-center border-t border-slate-100 print:hidden">
              <p className="text-[10px] md:text-[11px] font-black text-slate-400 uppercase tracking-[0.4em]">Part-Nur Intelligence Learning System</p>
              <div className="flex gap-3">
                <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-slate-200"></div>
                <div className="w-2 h-2 md:w-3 md:h-3 rounded-full bg-[#D1D9D0]"></div>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-4 md:gap-6 pt-10 print:hidden px-6">
            <button 
              onClick={() => { setSummary(null); setFileQueue([]); setInputText(''); }}
              className="px-10 py-5 md:py-6 bg-white border-2 border-slate-200 text-slate-600 rounded-[2rem] md:rounded-[2.5rem] font-black text-sm md:text-base hover:bg-slate-50 transition-all shadow-sm"
            >
              새 문서 시작
            </button>
            <button 
              onClick={() => setTarget(null)}
              className="px-10 py-5 md:py-6 bg-[#5A6A59] text-white rounded-[2rem] md:rounded-[2.5rem] font-black text-sm md:text-base hover:bg-[#4A5A49] transition-all shadow-2xl flex items-center justify-center gap-3"
            >
              목록으로 돌아가기
            </button>
          </div>
        </div>
      )}
      
      <style>{`
        @media print {
          body { background-color: white !important; margin: 0 !important; padding: 0 !important; }
          main { padding: 0 !important; }
          .max-w-7xl { max-width: 100% !important; margin: 0 !important; }
          .bg-[#E0D5CB] { color: black !important; background: #E0D5CB !important; border-bottom: 4px solid #8B7B6A !important; }
          .prose { max-width: 100% !important; }
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.08); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default SummaryGeneration;
