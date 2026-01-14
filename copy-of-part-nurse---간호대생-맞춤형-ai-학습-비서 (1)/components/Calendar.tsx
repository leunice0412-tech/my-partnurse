
import React, { useState, useEffect } from 'react';

interface Event {
  id: string;
  date: number;
  time: string;
  type: 'exam' | 'practice' | 'quiz' | 'task';
  title: string;
  color?: string;
}

const Calendar: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const today = new Date();

  const colorPresets = [
    { name: 'Cream', value: '#F2F1E1' },
    { name: 'Beige', value: '#E0D5CB' },
    { name: 'Rose', value: '#D9BDBE' },
    { name: 'Plum', value: '#CC9DB4' },
    { name: 'Sage', value: '#D1D9D0' },
    { name: 'Aqua', value: '#BCCDCF' },
    { name: 'Blue', value: '#A5B1D4' },
    { name: 'Purple', value: '#B4B0C4' },
  ];
  
  const [events, setEvents] = useState<Event[]>(() => {
    const saved = localStorage.getItem('partnur_calendar_events');
    if (saved) return JSON.parse(saved);
    return [
      { id: '1', date: today.getDate(), time: '10:00', type: 'quiz', title: '성인간호학2 퀴즈', color: '#E0D5CB' },
      { id: '2', date: today.getDate() + 1, time: '23:59', type: 'task', title: '아동간호학 케이스 제출', color: '#D1D9D0' },
    ];
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  const [todayEvents, setTodayEvents] = useState<Event[]>([]);

  const [newEvent, setNewEvent] = useState<{ date: number; time: string; type: Event['type']; title: string; color: string }>({
    date: today.getDate(),
    time: '09:00',
    type: 'task',
    title: '',
    color: '#D1D9D0'
  });

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  useEffect(() => {
    localStorage.setItem('partnur_calendar_events', JSON.stringify(events));
    
    const filtered = events.filter(e => 
      e.date === today.getDate() && 
      month === today.getMonth() && 
      year === today.getFullYear()
    );
    setTodayEvents(filtered);
    if (filtered.length > 0) {
      setShowNotification(true);
    }
  }, [events, month, year]);

  useEffect(() => {
    if (!editingEventId) {
      let recommendedColor = '#D1D9D0';
      switch (newEvent.type) {
        case 'exam': recommendedColor = '#D9BDBE'; break;
        case 'practice': recommendedColor = '#A5B1D4'; break;
        case 'quiz': recommendedColor = '#E0D5CB'; break;
        case 'task': recommendedColor = '#D1D9D0'; break;
      }
      setNewEvent(prev => ({ ...prev, color: recommendedColor }));
    }
  }, [newEvent.type, editingEventId]);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title.trim()) return;

    if (editingEventId) {
      setEvents(events.map(ev => ev.id === editingEventId ? { ...ev, ...newEvent } : ev));
    } else {
      const eventToAdd: Event = {
        id: Math.random().toString(36).substr(2, 9),
        ...newEvent
      };
      setEvents([...events, eventToAdd]);
    }

    setNewEvent({ date: today.getDate(), time: '09:00', type: 'task', title: '', color: '#D1D9D0' });
    setEditingEventId(null);
    setIsModalOpen(false);
  };

  const removeEvent = (id: string) => {
    if (window.confirm('이 일정을 삭제하시겠습니까?')) {
      setEvents(events.filter(e => e.id !== id));
      setIsDetailModalOpen(false);
    }
  };

  const openDetail = (event: Event) => {
    setSelectedEvent(event);
    setIsDetailModalOpen(true);
  };

  const openEdit = () => {
    if (!selectedEvent) return;
    setNewEvent({
      date: selectedEvent.date,
      time: selectedEvent.time,
      type: selectedEvent.type,
      title: selectedEvent.title,
      color: selectedEvent.color || '#D1D9D0'
    });
    setEditingEventId(selectedEvent.id);
    setIsDetailModalOpen(false);
    setIsModalOpen(true);
  };

  const calculateDDay = (eventDay: number) => {
    const eventDate = new Date(year, month, eventDay);
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const targetMidnight = new Date(eventDate.getFullYear(), eventDate.getMonth(), eventDate.getDate());
    
    const diffTime = targetMidnight.getTime() - todayMidnight.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'D-Day';
    if (diffDays > 0) return `D-${diffDays}`;
    return `D+${Math.abs(diffDays)}`;
  };

  const renderDays = () => {
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="h-28 border border-pink-50 bg-white/30"></div>);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday = 
        d === today.getDate() && 
        month === today.getMonth() && 
        year === today.getFullYear();

      const dayEvents = events.filter(e => e.date === d);
      days.push(
        <div key={d} className={`h-28 border border-pink-50 p-2 relative hover:bg-pink-50/50 transition-colors group ${isToday ? 'bg-pink-50/40' : 'bg-white/60'}`}>
          <div className="flex justify-between items-start">
            <span className={`text-sm font-bold ${isToday ? 'bg-[#D6A0A0] text-white w-6 h-6 rounded-full flex items-center justify-center' : [0, 6].includes((firstDayOfMonth + d - 1) % 7) ? 'text-red-400' : 'text-gray-700'}`}>
              {d}
            </span>
          </div>
          <div className="mt-1 space-y-1 overflow-hidden">
            {dayEvents.sort((a,b) => a.time.localeCompare(b.time)).map((e) => (
              <div 
                key={e.id} 
                onClick={(ev) => { ev.stopPropagation(); openDetail(e); }}
                style={{ backgroundColor: e.color || '#94a3b8' }}
                className={`group/event relative text-[9px] px-1.5 py-1 rounded-md font-black truncate text-white cursor-pointer hover:brightness-95 transition-all shadow-sm ${isToday ? 'animate-pulse' : ''}`}
              >
                <div className="pr-4 truncate">
                  <span className="opacity-70 mr-1">{e.time}</span> {e.title}
                </div>
                <button
                  onClick={(ev) => {
                    ev.stopPropagation();
                    removeEvent(e.id);
                  }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/event:opacity-100 transition-opacity bg-black/20 hover:bg-black/40 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px]"
                  title="삭제"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }
    return days;
  };

  return (
    <div className="space-y-6 relative">
      {showNotification && todayEvents.length > 0 && (
        <div className="bg-[#D6A0A0] text-white p-4 rounded-3xl shadow-xl flex items-center justify-between animate-in slide-in-from-top-4 duration-500 mb-6 border border-white/20">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center animate-bounce">
              <span className="text-xl">🔔</span>
            </div>
            <div>
              <p className="text-sm font-black">오늘 예정된 일정이 {todayEvents.length}개 있습니다!</p>
              <p className="text-[10px] text-pink-100 font-bold opacity-80 uppercase tracking-widest">
                {todayEvents.map(e => e.title).join(', ')}
              </p>
            </div>
          </div>
          <button onClick={() => setShowNotification(false)} className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors">×</button>
        </div>
      )}

      <div className="bg-white/80 backdrop-blur-sm p-8 rounded-[2.5rem] shadow-sm border border-pink-100 overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-2xl font-black text-gray-900">{year}년 {month + 1}월</h3>
              <span className="px-3 py-1 bg-pink-50 text-[#A38A8A] rounded-full text-[10px] font-black uppercase tracking-widest border border-pink-100">
                Today: {today.getFullYear()}.{today.getMonth() + 1}.{today.getDate()}
              </span>
            </div>
            <p className="text-sm text-gray-400 font-medium">실습 및 시험 일정 현황을 확인하세요.</p>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { setEditingEventId(null); setNewEvent({ date: today.getDate(), time: '09:00', type: 'task', title: '', color: '#D1D9D0' }); setIsModalOpen(true); }}
              className="px-6 py-2.5 bg-[#D1D9D0] text-gray-700 rounded-xl text-sm font-black shadow-lg hover:bg-[#C2CDC1] transition-all flex items-center gap-2"
            >
              <span className="text-lg">+</span> 일정 추가
            </button>
            <div className="flex gap-2">
              <button onClick={prevMonth} className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center hover:bg-pink-100 transition-all text-[#A38A8A]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button onClick={nextMonth} className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center hover:bg-pink-100 transition-all text-[#A38A8A]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-7 border-t border-pink-50">
          {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d, i) => (
            <div key={d} className={`py-4 text-center text-[10px] font-black tracking-widest ${[0, 6].includes(i) ? 'text-red-300' : 'text-[#A38A8A]/50'}`}>{d}</div>
          ))}
          {renderDays()}
        </div>
      </div>

      <div className="bg-[#F2E4E4] p-8 rounded-[2rem] text-[#8B6E6E] shadow-sm border border-pink-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full -mr-16 -mt-16 blur-2xl"></div>
        <h4 className="text-xl font-black mb-6 flex items-center gap-2">
          <span className="text-[#D6A0A0]">📌</span> Upcoming Schedule
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.length === 0 ? (
            <p className="text-pink-300 text-sm italic">등록된 일정이 없습니다.</p>
          ) : (
            events
              .filter(e => {
                const evDate = new Date(year, month, e.date);
                const todayMin = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                return evDate >= todayMin;
              })
              .sort((a,b) => {
                 if (a.date !== b.date) return a.date - b.date;
                 return a.time.localeCompare(b.time);
              })
              .map((e) => (
                <div 
                  key={e.id} 
                  onClick={() => openDetail(e)}
                  className="flex items-center gap-4 p-4 bg-white/60 rounded-2xl border border-pink-100 hover:bg-white transition-all cursor-pointer shadow-sm group relative"
                >
                  <div style={{ backgroundColor: e.color }} className="w-12 h-12 rounded-xl flex items-center justify-center text-[11px] font-black text-white shadow-inner">{calculateDDay(e.date)}</div>
                  <div className="flex-1 min-w-0 pr-6">
                    <p className="font-bold text-sm text-gray-800 truncate">{e.title}</p>
                    <p className="text-[10px] text-[#A38A8A] font-bold">{month + 1}월 {e.date}일 {e.time}</p>
                  </div>
                  <button
                    onClick={(ev) => {
                      ev.stopPropagation();
                      removeEvent(e.id);
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-pink-100 text-pink-400 w-8 h-8 rounded-full flex items-center justify-center hover:bg-pink-200"
                    title="삭제"
                  >
                    ✕
                  </button>
                </div>
              ))
          )}
        </div>
      </div>

      {/* Add/Edit Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#4A3A3A]/60 backdrop-blur-sm" onClick={() => { setIsModalOpen(false); setEditingEventId(null); }}></div>
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="bg-[#A38A8A] p-8 text-white">
              <h4 className="text-2xl font-black">{editingEventId ? '일정 정보 수정' : '새로운 일정 등록'}</h4>
              <p className="text-pink-100 text-sm mt-1">학습 및 실습 계획을 체계적으로 관리하세요.</p>
            </div>
            <form onSubmit={handleAddEvent} className="p-8 space-y-5">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">일정명</label>
                <input type="text" value={newEvent.title} onChange={(e) => setNewEvent({...newEvent, title: e.target.value})} placeholder="예: 성인간호학 케이스 마감" required className="w-full p-4 bg-white/50 border border-pink-100 rounded-2xl focus:ring-4 focus:ring-pink-50 focus:border-[#D6A0A0] outline-none font-bold text-gray-700" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">날짜 (일)</label>
                  <select value={newEvent.date} onChange={(e) => setNewEvent({...newEvent, date: parseInt(e.target.value)})} className="w-full p-4 bg-white/50 border border-pink-100 rounded-2xl outline-none font-bold text-gray-700">
                    {Array.from({length: daysInMonth}, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}일</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">시간</label>
                  <input type="time" value={newEvent.time} onChange={(e) => setNewEvent({...newEvent, time: e.target.value})} className="w-full p-4 bg-white/50 border border-pink-100 rounded-2xl outline-none font-bold text-gray-700" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">구분</label>
                <select value={newEvent.type} onChange={(e) => setNewEvent({...newEvent, type: e.target.value as Event['type']})} className="w-full p-4 bg-white/50 border border-pink-100 rounded-2xl outline-none font-bold text-gray-700">
                  <option value="task">과제 (Task)</option>
                  <option value="exam">시험 (Exam)</option>
                  <option value="practice">실습 (Practice)</option>
                  <option value="quiz">퀴즈 (Quiz)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">배경색 선택</label>
                <div className="flex flex-wrap gap-4">{colorPresets.map((preset) => (
                  <button key={preset.value} type="button" onClick={() => setNewEvent({ ...newEvent, color: preset.value })} className={`w-9 h-9 rounded-full border-2 transition-all hover:scale-125 shadow-sm ${newEvent.color === preset.value ? 'border-gray-800 scale-125 ring-2 ring-gray-200' : 'border-white'}`} style={{ backgroundColor: preset.value }} />
                ))}</div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => { setIsModalOpen(false); setEditingEventId(null); }} className="flex-1 py-4 bg-gray-100 text-gray-500 rounded-2xl font-black text-sm hover:bg-gray-200">취소</button>
                <button type="submit" className="flex-[2] py-4 bg-[#D1D9D0] text-gray-700 rounded-2xl font-black text-sm shadow-xl hover:bg-[#C2CDC1]">
                  {editingEventId ? '수정 완료' : '저장하기'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {isDetailModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#4A3A3A]/60 backdrop-blur-sm" onClick={() => setIsDetailModalOpen(false)}></div>
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden animate-in zoom-in-95 duration-300">
            <div style={{ backgroundColor: selectedEvent.color }} className="p-10 text-white relative">
              <span className="absolute top-6 right-8 text-[11px] font-black uppercase tracking-widest opacity-60">{selectedEvent.type}</span>
              <p className="text-xs font-black uppercase tracking-[0.2em] mb-2 opacity-80">Event Details</p>
              <h4 className="text-2xl font-black leading-tight mb-4">{selectedEvent.title}</h4>
              <div className="flex items-center gap-4">
                 <div className="bg-white/20 px-3 py-1 rounded-full text-[10px] font-black border border-white/20">{calculateDDay(selectedEvent.date)}</div>
              </div>
            </div>
            <div className="p-10 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-pink-50/50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black text-pink-400 uppercase mb-1">Date</p>
                  <p className="text-sm font-bold text-gray-700">{month + 1}월 {selectedEvent.date}일</p>
                </div>
                <div className="bg-pink-50/50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black text-pink-400 uppercase mb-1">Time</p>
                  <p className="text-sm font-bold text-gray-700">{selectedEvent.time}</p>
                </div>
              </div>
              
              <div className="pt-4 flex flex-col gap-3">
                <button 
                  onClick={openEdit} 
                  className="w-full py-4 bg-pink-50 text-pink-600 rounded-2xl font-black text-sm hover:bg-pink-100 transition-colors shadow-sm"
                >
                  일정 수정하기
                </button>
                <button 
                  onClick={() => setIsDetailModalOpen(false)} 
                  className="w-full py-4 bg-gray-50 text-gray-700 rounded-2xl font-black text-sm hover:bg-gray-100"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default Calendar;
