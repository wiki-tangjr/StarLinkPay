import React, { useState, useEffect, useRef } from 'react';
import CustomDatePicker from './CustomDatePicker';

const DateRangePicker = ({ startDate, endDate, onChange, onClose }) => {
    const [localStart, setLocalStart] = useState(startDate ? new Date(startDate) : null);
    const [localEnd, setLocalEnd] = useState(endDate ? new Date(endDate) : null);
    const pickerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [onClose]);

    const handleApply = () => {
        if (localStart && localEnd) {
            onChange(new Date(localStart), new Date(localEnd));
            onClose();
        }
    };

    return (
        <div 
            ref={pickerRef} 
            className="absolute right-0 top-12 z-50 p-4 w-72 animate-fade-in-up shadow-[var(--glass-shadow-lg)] bg-white border border-[var(--glass-border-outer)] rounded-xl" 
            style={{
                '--glass-text-primary': '#111827',
                '--glass-text-secondary': '#4B5563',
                '--glass-text-tertiary': '#9CA3AF',
                '--glass-border-outer': '#E5E7EB'
            }}
        >
            <div className="space-y-4">
                <CustomDatePicker 
                    label="开始日期"
                    value={localStart}
                    onChange={(val) => setLocalStart(val)}
                    showTime={false}
                />
                <CustomDatePicker 
                    label="结束日期"
                    value={localEnd}
                    onChange={(val) => setLocalEnd(val)}
                    showTime={false}
                />
                <div className="flex justify-end gap-2 pt-2 border-t border-[var(--glass-border-outer)]">
                    <button onClick={onClose} className="px-3 py-2 rounded-lg text-xs text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] transition-colors">取消</button>
                    <button onClick={handleApply} className="px-3 py-2 rounded-lg bg-[var(--glass-accent)] text-white text-xs font-bold hover:brightness-110 transition-colors shadow-lg shadow-[var(--glass-accent)]/20">确定</button>
                </div>
            </div>
        </div>
    );
};

export default DateRangePicker;
