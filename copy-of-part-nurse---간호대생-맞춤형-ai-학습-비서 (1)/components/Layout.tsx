
import React, { useState } from 'react';
import { FeatureType } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeFeature: FeatureType;
  setActiveFeature: (feature: FeatureType) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeFeature, setActiveFeature }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const navItems = [
    { id: FeatureType.NURSING_PROCESS, label: '간호 과정 수립', icon: '📋' },
    { id: FeatureType.MEDICAL_TERMINOLOGY, label: '의학 용어', icon: '📖' },
    { id: FeatureType.WORDBOOK, label: '나만의 단어장', icon: '📔' },
    { id: FeatureType.INCORRECT_NOTES, label: '오답노트', icon: '✍️' },
    { id: FeatureType.FLASHCARDS, label: '플래시카드', icon: '🗂️' },
    { id: FeatureType.EXAM_QUIZ, label: 'Quiz', icon: '🏆' },
    { id: FeatureType.CALENDAR, label: '학습 캘린더', icon: '📅' },
  ];

  const handleNavClick = (id: FeatureType) => {
    setActiveFeature(id);
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F9F8F1]">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-[#E3DAD7] text-gray-800 flex flex-col border-r border-pink-100/50 shadow-2xl transition-transform duration-300 ease-in-out
        lg:translate-x-0 lg:static lg:z-auto lg:shadow-inner
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-black flex items-center gap-2 text-gray-900">
              <span className="text-3xl">💉</span> Part-Nurse
            </h1>
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-full bg-white/40 text-gray-800"
            >
              ✕
            </button>
          </div>
          <p className="text-gray-500 text-[10px] font-black mt-1 uppercase tracking-widest">Nursing Study Assistant</p>
        </div>
        
        <nav className="flex-1 mt-4 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-4 px-8 py-5 transition-all duration-300 ${
                activeFeature === item.id 
                  ? 'bg-white/70 text-pink-700 border-l-8 border-pink-400 font-black shadow-sm' 
                  : 'text-gray-600 hover:bg-white/30 font-bold'
              }`}
            >
              <span className={`text-2xl transition-transform ${activeFeature === item.id ? 'scale-110' : ''}`}>
                {item.id === FeatureType.EXAM_QUIZ ? (
                  <span className="w-10 h-10 flex items-center justify-center bg-gradient-to-tr from-[#E3DAD7] via-[#D9BDBE] to-[#CC9DB4] text-white rounded-2xl text-xl shadow-lg border border-white/40">
                    🏆
                  </span>
                ) : (
                  item.icon
                )}
              </span>
              <span className="text-base tracking-tight">{item.label}</span>
            </button>
          ))}
        </nav>
        
        {/* 하단 영역 삭제됨 */}
      </aside>

      {/* Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white/90 backdrop-blur-lg border-b border-pink-100 py-4 px-6 md:px-10 flex justify-between items-center sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl bg-pink-50 text-gray-600 hover:bg-pink-100 transition-colors"
            >
              <span className="text-2xl">☰</span>
            </button>
            <div className="hidden sm:flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center text-lg shadow-inner overflow-hidden">
                {activeFeature === FeatureType.EXAM_QUIZ ? (
                   <span className="text-pink-400 transform scale-110">🏆</span>
                ) : (
                  navItems.find(n => n.id === activeFeature)?.icon
                )}
              </div>
              <h2 className="text-lg font-black text-gray-800 tracking-tight">
                {navItems.find(n => n.id === activeFeature)?.label}
              </h2>
            </div>
          </div>
          
          <div className="flex items-center gap-3 md:gap-6">
            <div className="flex items-center gap-2 bg-pink-50/50 py-2 px-4 rounded-full border border-pink-100 shadow-sm">
              <span className="hidden xs:inline text-[11px] font-black text-pink-600">Student Nurse</span>
              <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#A38A8A] font-black text-xs shadow-sm border border-pink-100">
                SN
              </div>
            </div>
          </div>
        </header>
        
        <main className="flex-1 overflow-y-auto selection:bg-pink-100">
          <div className="p-6 md:p-10 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default Layout;
