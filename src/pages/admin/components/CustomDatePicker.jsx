import React, { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

const CustomDatePicker = ({ label, value, onChange, showTime = true }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [dropUp, setDropUp] = useState(false);
    const pickerRef = useRef(null);
    
    // Parse initial value or use current date
    const initialDate = value ? new Date(value) : new Date();
    const [selectedDate, setSelectedDate] = useState(initialDate);
    const [viewDate, setViewDate] = useState(initialDate); // For navigating months without changing selection

    useEffect(() => {
        if (value) {
            const d = new Date(value);
            if (!isNaN(d.getTime())) {
                setSelectedDate(d);
                setViewDate(d);
            }
        }
    }, [value]);

    useEffect(() => {
        if (isOpen && pickerRef.current) {
            const rect = pickerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            // Calendar height is approx 400px with time picker. 
            // Using 450px threshold to be safe and ensure it doesn't get cut off.
            setDropUp(spaceBelow < 450);
        }
    }, [isOpen]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay(); // 0 = Sunday

    const handleDayClick = (day) => {
        const newDate = new Date(selectedDate);
        newDate.setFullYear(viewDate.getFullYear());
        newDate.setMonth(viewDate.getMonth());
        newDate.setDate(day);
        setSelectedDate(newDate);
    };

    const handleTimeChange = (type, val) => {
        const newDate = new Date(selectedDate);
        if (type === 'hour') newDate.setHours(parseInt(val) || 0);
        if (type === 'minute') newDate.setMinutes(parseInt(val) || 0);
        setSelectedDate(newDate);
    };

    const confirmDate = () => {
        onChange(selectedDate.toISOString());
        setIsOpen(false);
    };

    const renderCalendar = () => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const days = daysInMonth(year, month);
        const startDay = firstDayOfMonth(year, month);
        
        const grid = [];
        // Empty cells for days before start of month
        for (let i = 0; i < startDay; i++) {
            grid.push(<div key={`empty-${i}`} className="w-8 h-8"></div>);
        }
        
        // Days
        for (let d = 1; d <= days; d++) {
            const isSelected = selectedDate.getDate() === d && selectedDate.getMonth() === month && selectedDate.getFullYear() === year;
            const isToday = new Date().getDate() === d && new Date().getMonth() === month && new Date().getFullYear() === year;
            
            grid.push(
                <button
                    key={d}
                    onClick={() => handleDayClick(d)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors
                        ${isSelected ? 'bg-[var(--glass-accent)] text-white shadow-lg shadow-[var(--glass-accent)]/30' : 
                          isToday ? 'bg-white/10 text-[var(--glass-accent)] border border-[var(--glass-accent)]/30' : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-accent)]/10 hover:text-[var(--glass-text-primary)]'}
                    `}
                >
                    {d}
                </button>
            );
        }
        
        return grid;
    };

    const formatDisplay = (date) => {
        if (!date || isNaN(new Date(date).getTime())) return '';
        const d = new Date(date);
        const dateStr = `${d.getFullYear()}/${(d.getMonth()+1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}`;
        if (!showTime) return dateStr;
        return `${dateStr} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    };

    return (
        <div className={`relative w-full ${isOpen ? 'z-50' : ''}`} ref={pickerRef}>
            {label && <label className="text-xs text-[var(--glass-text-secondary)] mb-1.5 block font-medium">{label}</label>}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between glass-input border ${isOpen ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-[var(--glass-border-outer)]'} px-3 py-2 text-sm rounded-xl transition-all hover:border-[var(--glass-border-inner)] bg-white dark:bg-[#1e1e24] shadow-sm`}
            >
                <span className={`font-mono ${!value ? 'text-[var(--glass-text-tertiary)]' : 'text-[var(--glass-text-primary)] font-medium'}`}>
                    {formatDisplay(value)}
                </span>
                <Calendar size={14} className={`text-[var(--glass-text-secondary)] transition-transform duration-300 ${isOpen ? 'text-blue-500' : ''}`} />
            </button>

            {isOpen && (
                <div 
                    className={`absolute left-0 w-72 p-4 z-[80] overflow-hidden animate-fade-in-up shadow-[var(--glass-shadow-lg)] bg-white border border-[var(--glass-border-outer)] rounded-xl ${dropUp ? 'bottom-full mb-2' : 'top-full mt-2'}`}
                    style={{
                        '--glass-text-primary': '#111827',
                        '--glass-text-secondary': '#4B5563',
                        '--glass-text-tertiary': '#9CA3AF',
                        '--glass-border-outer': '#E5E7EB'
                    }}
                >
                    {/* Header */}
                    <div className="flex justify-between items-center mb-4">
                        <button onClick={() => setViewDate(new Date(viewDate.setMonth(viewDate.getMonth() - 1)))} className="p-1 hover:bg-[var(--glass-border-outer)] rounded-lg text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors">
                            <ChevronLeft size={16} />
                        </button>
                        <span className="text-[var(--glass-text-primary)] font-bold text-sm">
                            {viewDate.getFullYear()}年 {viewDate.getMonth() + 1}月
                        </span>
                        <button onClick={() => setViewDate(new Date(viewDate.setMonth(viewDate.getMonth() + 1)))} className="p-1 hover:bg-[var(--glass-border-outer)] rounded-lg text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors">
                            <ChevronRight size={16} />
                        </button>
                    </div>

                    {/* Weekdays */}
                    <div className="grid grid-cols-7 gap-1 mb-2 text-center">
                        {['日', '一', '二', '三', '四', '五', '六'].map(d => (
                            <span key={d} className="text-[10px] text-[var(--glass-text-tertiary)]">{d}</span>
                        ))}
                    </div>

                    {/* Days */}
                    <div className="grid grid-cols-7 gap-1 mb-4">
                        {renderCalendar()}
                    </div>

                    {/* Time Picker */}
                    {showTime && (
                        <div className="flex items-center justify-between border-t border-[var(--glass-border-outer)] pt-4 mb-4">
                            <span className="text-xs text-[var(--glass-text-secondary)]">时间</span>
                            <div className="flex items-center gap-2 bg-[var(--glass-border-outer)]/50 rounded-lg px-2 py-1 border border-[var(--glass-border-outer)]">
                                <input 
                                    type="number" 
                                    min="0" max="23"
                                    value={selectedDate.getHours().toString().padStart(2, '0')}
                                    onChange={(e) => handleTimeChange('hour', e.target.value)}
                                    className="w-8 bg-transparent text-center text-[var(--glass-text-primary)] text-sm focus:outline-none font-mono"
                                />
                                <span className="text-[var(--glass-text-tertiary)]">:</span>
                                <input 
                                    type="number" 
                                    min="0" max="59"
                                    value={selectedDate.getMinutes().toString().padStart(2, '0')}
                                    onChange={(e) => handleTimeChange('minute', e.target.value)}
                                    className="w-8 bg-transparent text-center text-[var(--glass-text-primary)] text-sm focus:outline-none font-mono"
                                />
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2">
                        <button 
                            onClick={() => setIsOpen(false)}
                            className="flex-1 py-2 rounded-xl border border-[var(--glass-border-outer)] text-xs text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={confirmDate}
                            className="flex-1 py-2 rounded-xl bg-[var(--glass-accent)] text-white text-xs font-bold hover:brightness-110 transition-colors shadow-lg shadow-[var(--glass-accent)]/20"
                        >
                            确定
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomDatePicker;
