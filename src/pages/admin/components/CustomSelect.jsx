import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const CustomSelect = ({ value, onChange, options, label, placeholder = "全部", size = "default", className = "" }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [dropUp, setDropUp] = useState(false);
    const selectRef = useRef(null);

    const sizeClasses = {
        default: "px-3 py-2 text-sm rounded-xl",
        sm: "px-2.5 py-1 text-sm rounded-lg",
        xs: "px-2 py-1 text-xs rounded-md",
        compact: "px-2 py-0.5 text-sm rounded-xl h-9 flex items-center"
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (selectRef.current && !selectRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (isOpen && selectRef.current) {
            const rect = selectRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            setDropUp(spaceBelow < 250);
        }
    }, [isOpen]);

    const selectedOption = options.find(opt => opt.value === value);

    return (
        <div className={`relative w-full ${className} ${isOpen ? 'z-50' : ''}`} ref={selectRef}>
            {label && <label className="text-xs text-[var(--glass-text-secondary)] mb-1.5 block font-medium">{label}</label>}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full flex items-center justify-between glass-input border ${isOpen ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-[var(--glass-border-outer)]'} ${sizeClasses[size] || sizeClasses.default} transition-all hover:border-[var(--glass-border-inner)] bg-white dark:bg-[#1e1e24] shadow-sm`}
            >
                <span className={`truncate ${!selectedOption ? 'text-[var(--glass-text-tertiary)]' : 'text-[var(--glass-text-primary)] font-medium'}`}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <ChevronDown size={14} className={`text-[var(--glass-text-secondary)] transition-transform duration-300 ${isOpen ? 'rotate-180 text-blue-500' : ''}`} />
            </button>
            
            {isOpen && (
                <div className={`absolute border border-[var(--glass-border-outer)] rounded-xl shadow-[var(--glass-shadow-lg)] overflow-hidden animate-fade-in-up max-h-60 overflow-y-auto custom-scrollbar p-1 glass-panel bg-[var(--glass-bg-base)] w-full z-[100] ${dropUp ? 'bottom-full mb-2' : 'top-full mt-2 left-0'}`}>
                    {options.map(option => (
                        <button
                            key={option.value}
                            onClick={() => {
                                onChange({ target: { value: option.value } });
                                setIsOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2.5 text-sm transition-all rounded-lg flex items-center justify-between group mb-0.5 last:mb-0
                                ${value === option.value 
                                    ? 'bg-blue-500/10 text-blue-500 font-bold border border-blue-500/20' 
                                    : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] border border-transparent'
                                }`}
                        >
                            <span className="truncate">{option.label}</span>
                            {value === option.value && <Check size={14} className="text-blue-500" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default CustomSelect;