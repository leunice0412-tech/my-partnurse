
import React, { useState, useEffect } from 'react';
import { generateNursingProcess } from '../services/geminiService';
import { NursingProcessReport, DiagnosisDetail, NursingPlanItem, NursingHistoryItem, ShortTermEvaluation } from '../types';

const NursingProcess: React.FC = () => {
  const [scenario, setScenario] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<NursingProcessReport | null>(null);
  const [activeDiagnosisIndex, setActiveDiagnosisIndex] = useState(0);
  
  // History state
  const [history, setHistory] = useState<NursingHistoryItem[]>(() => {
    const saved = localStorage.getItem('history_nursing');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('history_nursing', JSON.stringify(history));
  }, [history]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenario.trim()) return;
    setLoading(true);
    try {
      const result = await generateNursingProcess(scenario);
      setReport(result);
      setActiveDiagnosisIndex(0);
      
      // Add to history
      const newItem: NursingHistoryItem = {
        id: Date.now().toString(),
        timestamp: new Date().toLocaleString(),
        scenario: scenario.length > 50 ? scenario.substring(0, 50) + '...' : scenario,
        report: result
      };
      setHistory(prev => [newItem, ...prev]);
    } catch (error) {
      console.error(error);
      alert('생성 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const loadFromHistory = (item: NursingHistoryItem) => {
    setReport(item.report);
    setActiveDiagnosisIndex(0);
    window.scrollTo({ top: 400, behavior: 'smooth' });
  };

  const deleteHistory = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('이 기록을 영구적으로 삭제하시겠습니까?')) {
      setHistory(prev => prev.filter(item => item.id !== id));
      if (report && history.find(h => h.id === id)?.report === report) {
        setReport(null);
      }
    }
  };

  const currentDiag: DiagnosisDetail | null = report ? report.prioritizedDiagnoses[activeDiagnosisIndex] : null;

  const PlanGroup = ({ title, items, color }: { title: string, items: NursingPlanItem[], color: string }) => (
    <div className="space-y-6">
      <h5 className={`text-xs font-black ${color} border-b-2 ${color.replace('text', 'border')} pb-2 uppercase tracking-widest`}>
        {title} ({items.length})
      </h5>
      <div className="space-y-6">
        {items.map((item, idx) => (
          <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:border-pink-100 transition-all">
            {/* 계획 */}
            <div className="mb-4">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Nursing Plan</span>
              <p className="text-sm font-bold text-gray-800 leading-snug">▪ {item.action}</p>
            </div>
            {/* 이론적 근거 */}
            <div className="mb-4 pl-4 border-l-2 border-pink-50 bg-pink-50/20 py-2 rounded-r-xl">
              <span className="text-[9px] font-black text-pink-400 uppercase block mb-1">Scientific Rationale</span>
              <p className="text-[11px] text-gray-600 leading-relaxed italic">
                {item.rationale}
              </p>
            </div>
            {/* 수행 */}
            <div className="pl-4 border-l-2 border-emerald-100 bg-emerald-50/20 py-2 rounded-r-xl">
              <span className="text-[9px] font-black text-emerald-500 uppercase block mb-1">Nursing Implementation</span>
              <p className="text-[11px] text-emerald-700 font-bold leading-relaxed">
                {item.implementation}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const EvaluationBadge = ({ status }: { status: ShortTermEvaluation['status'] }) => {
    const styles = {
      '달성': 'bg-emerald-500 text-white shadow-emerald-200',
      '부분달성': 'bg-amber-400 text-white shadow-amber-100',
      '미달성': 'bg-red-500 text-white shadow-red-200'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-[10px] font-black shadow-lg ${styles[status]}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* History Area */}
      {history.length > 0 && (
        <div className="bg-white/40 p-6 rounded-[2rem] border border-pink-100/50">
          <h4 className="text-[10px] font-black text-[#A38A8A] uppercase tracking-[0.2em] mb-4">History ({history.length})</h4>
          <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
            {history.map((item) => (
              <div 
                key={item.id}
                onClick={() => loadFromHistory(item)}
                className="flex-shrink-0 w-64 bg-white p-4 rounded-2xl border border-pink-50 shadow-sm cursor-pointer hover:border-pink-300 transition-all group relative"
              >
                <button 
                  onClick={(e) => deleteHistory(item.id, e)}
                  className="absolute top-2 right-2 w-5 h-5 bg-pink-50 text-pink-300 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-pink-100"
                >
                  ×
                </button>
                <p className="text-[9px] text-pink-400 font-black mb-2 uppercase">{item.timestamp}</p>
                <p className="text-xs font-bold text-gray-700 line-clamp-2 leading-relaxed italic">"{item.scenario}"</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-sm border border-pink-100">
        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
          <span className="text-pink-400 font-black">01.</span> 실습 케이스 시나리오 입력
        </h3>
        <form onSubmit={handleSubmit}>
          <textarea
            value={scenario}
            onChange={(e) => setScenario(e.target.value)}
            placeholder="환자의 주호소(S), 객관적 데이터(O)를 포함한 임상 상황을 자세히 입력하세요."
            className="w-full h-40 p-5 border border-pink-100 rounded-2xl focus:ring-4 focus:ring-pink-50 focus:border-[#D6A0A0] outline-none transition-all resize-none shadow-inner bg-white/50"
          />
          <button
            type="submit"
            disabled={loading}
            className={`mt-4 w-full py-4 rounded-2xl font-black shadow-xl transition-all transform active:scale-95 ${
              loading ? 'bg-[#E5EBE4] text-gray-400' : 'bg-[#D1D9D0] text-gray-700 hover:bg-[#C2CDC1]'
            }`}
          >
            {loading ? (
              <span className="flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-4 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                전문 임상 추론 분석 중...
              </span>
            ) : '간호과정 생성'}
          </button>
        </form>
      </div>

      {report && (
        <div id="report-view" className="bg-white rounded-[2rem] shadow-2xl border border-pink-100 overflow-hidden animate-in fade-in slide-in-from-bottom-10 duration-700 print:shadow-none">
          {/* Header */}
          <div className="bg-[#A38A8A] px-10 py-8 text-white">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-3xl font-black tracking-tight">Nursing Care Plan Report</h3>
                <p className="text-pink-100 font-medium mt-1">NANDA-NOC-NIC 학술 리포트</p>
              </div>
              <button 
                onClick={() => window.print()} 
                className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-xs font-bold transition-colors border border-white/20 print:hidden"
              >
                PDF로 저장/출력
              </button>
            </div>
          </div>

          <div className="p-10 space-y-12">
            {/* Assessment Data */}
            <section className="bg-pink-50/30 p-8 rounded-3xl border border-pink-100">
              <h4 className="text-xs font-black text-[#A38A8A]/50 mb-6 uppercase tracking-widest">Assessment Data</h4>
              <div className="grid md:grid-cols-2 gap-10">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-pink-600 font-bold text-sm">
                    <span className="w-6 h-6 rounded-full bg-pink-100 flex items-center justify-center text-[10px]">S</span>
                    주관적 자료 (Subjective)
                  </div>
                  <ul className="space-y-2">
                    {report.assessment.subjective.map((s, i) => (
                      <li key={i} className="text-sm text-slate-700 leading-relaxed pl-4 border-l-2 border-pink-200 italic">"{s}"</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
                    <span className="w-6 h-6 rounded-full bg-indigo-50 flex items-center justify-center text-[10px]">O</span>
                    객관적 자료 (Objective)
                  </div>
                  <ul className="space-y-2">
                    {report.assessment.objective.map((o, i) => (
                      <li key={i} className="text-sm text-slate-700 leading-relaxed pl-4 border-l-2 border-indigo-100 font-medium">• {o}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* Diagnosis Selection Tabs */}
            <section className="print:block">
              <div className="flex flex-wrap gap-2 mb-8 p-1 bg-pink-50 rounded-2xl print:hidden">
                {report.prioritizedDiagnoses.map((d, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveDiagnosisIndex(idx)}
                    className={`flex-1 min-w-[120px] py-3 px-4 rounded-xl text-xs font-black transition-all ${
                      activeDiagnosisIndex === idx 
                        ? 'bg-white text-pink-600 shadow-md' 
                        : 'text-[#A38A8A]/60 hover:bg-white/50'
                    }`}
                  >
                    진단 {idx + 1}: {d.diagnosis.diagnosis.slice(0, 15)}...
                  </button>
                ))}
              </div>

              {currentDiag && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-12">
                  {/* Diagnosis Header */}
                  <div className="border-l-[12px] border-[#D6A0A0] pl-8 py-2">
                    <span className="text-[10px] font-black text-[#D6A0A0] uppercase tracking-[0.2em] block mb-2">Priority #{activeDiagnosisIndex + 1}</span>
                    <h2 className="text-3xl font-black text-slate-900 mb-4">{currentDiag.diagnosis.diagnosis}</h2>
                    <div className="space-y-2 text-sm text-slate-600 bg-pink-50/50 p-6 rounded-2xl border border-pink-100">
                      <p><span className="font-black text-[#D6A0A0]/80 uppercase text-[10px] mr-2">관련 요인</span> {currentDiag.diagnosis.relatedTo}</p>
                      <p><span className="font-black text-[#D6A0A0]/80 uppercase text-[10px] mr-2">증상 징후</span> {currentDiag.diagnosis.evidencedBy}</p>
                      <p className="pt-2"><span className="bg-[#D6A0A0]/20 text-[#D6A0A0] text-[10px] font-mono px-3 py-1 rounded-full border border-[#D6A0A0]/30">NANDA-I CODE: {currentDiag.diagnosis.nandaCode}</span></p>
                    </div>
                  </div>

                  {/* Goals Grid */}
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-pink-50/50 p-8 rounded-[2rem] border border-pink-100/50">
                      <h5 className="text-[10px] font-black text-pink-600 uppercase tracking-widest mb-4">장기 목표 (Long-term Goals)</h5>
                      <p className="text-sm text-pink-900 font-bold leading-relaxed italic">" {currentDiag.goals.longTerm} "</p>
                    </div>
                    <div className="bg-emerald-50/50 p-8 rounded-[2rem] border border-emerald-100/50">
                      <h5 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-4">단기 목표 (Short-term Goals: 3)</h5>
                      <ul className="space-y-3">
                        {currentDiag.goals.shortTerm.map((g, i) => (
                          <li key={i} className="text-sm text-emerald-900 font-semibold flex gap-3">
                            <span className="w-5 h-5 flex-shrink-0 bg-emerald-200 rounded-full flex items-center justify-center text-[10px] text-emerald-700 font-black">{i+1}</span> {g}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Interventions & Implementations */}
                  <div className="space-y-10">
                    <h5 className="text-[10px] font-black text-[#A38A8A]/40 uppercase tracking-[0.4em] text-center border-b border-pink-100 pb-4">Nursing Plans, Implementations & Rationales</h5>
                    <div className="grid lg:grid-cols-3 gap-8 items-start">
                      <PlanGroup title="진단적 계획 & 수행" items={currentDiag.plans.diagnostic} color="text-amber-600" />
                      <PlanGroup title="치료적 계획 & 수행" items={currentDiag.plans.therapeutic} color="text-pink-600" />
                      <PlanGroup title="교육적 계획 & 수행" items={currentDiag.plans.educational} color="text-emerald-600" />
                    </div>
                  </div>

                  {/* Detailed Evaluation Section */}
                  <div className="bg-[#4A3A3A] p-10 rounded-[2.5rem] text-white shadow-2xl">
                    <div className="flex items-center gap-4 mb-8">
                      <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-2xl shadow-inner">📊</div>
                      <div>
                        <h5 className="text-[10px] font-black text-pink-200 uppercase tracking-widest">간호 평가 (Nursing Evaluation)</h5>
                        <p className="text-lg font-black text-white">단기 목표 성취도 및 지지 자료</p>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      {currentDiag.shortTermEvaluations.map((ev, i) => (
                        <div key={i} className="bg-white/5 p-6 rounded-2xl border border-white/10 transition-all hover:bg-white/10">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-black">{i+1}</span>
                              <p className="text-sm font-bold text-pink-50">{ev.goal}</p>
                            </div>
                            <EvaluationBadge status={ev.status} />
                          </div>
                          <div className="pl-9">
                             <span className="text-[9px] font-black text-white/30 uppercase block mb-1">Supportive Data (지지 자료)</span>
                             <p className="text-xs text-white/70 leading-relaxed italic">{ev.supportiveData}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

export default NursingProcess;
