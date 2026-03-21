import React from 'react';
import { ArrowUpRight } from 'lucide-react';

const StatCard = React.memo(({ title, value, icon: Icon, color, trend, trendValue, subLabel, highlightSubLabel }) => {
    const colors = {
        blue: 'text-blue-500 bg-blue-500/10',
        green: 'text-green-500 bg-green-500/10',
        yellow: 'text-amber-500 bg-amber-500/10',
        purple: 'text-purple-500 bg-purple-500/10',
        cyan: 'text-blue-500 bg-blue-500/10',
        red: 'text-red-500 bg-red-500/10',
    };
    
    return (
        <div className={`relative overflow-hidden glass-card p-5 group transition-all duration-300 hover:shadow-[var(--glass-shadow-lg)] hover:-translate-y-1`}>
            <div className="flex justify-between items-start mb-4 relative z-10">
                <div className={`p-3 rounded-xl ${colors[color]} group-hover:scale-110 transition-transform duration-300`}>
                    <Icon size={22} className="animate-pulse-slow" strokeWidth={2} />
                </div>
                {trend && (
                    <div className={`flex items-center text-xs font-medium px-2 py-1 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border-inner)] ${trendValue && trendValue > 0 ? 'text-green-600' : 'text-[var(--glass-text-secondary)]'}`}>
                        {trendValue && trendValue > 0 && <ArrowUpRight size={12} className="mr-1" />}
                        {trend}
                    </div>
                )}
            </div>
            <div className="relative z-10">
                <h3 className="text-[var(--glass-text-secondary)] text-xs font-bold tracking-wider uppercase mb-1">{title}</h3>
                <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-[var(--glass-text-primary)] tracking-tight animate-number-grow">{value}</span>
                    {subLabel && (
                        <span className={`text-[10px] font-mono ${
                            highlightSubLabel 
                                ? 'text-[var(--glass-text-primary)] font-bold bg-[var(--glass-border-outer)] px-2 py-1 rounded-lg border border-[var(--glass-border-inner)] shadow-sm animate-pulse-slow' 
                                : 'text-[var(--glass-text-tertiary)]'
                        }`}>
                            {subLabel}
                        </span>
                    )}
                </div>
            </div>
            
            {/* Decorative background element */}
            <div className={`absolute -bottom-6 -right-6 w-24 h-24 rounded-full blur-3xl opacity-20 group-hover:opacity-30 transition-opacity duration-500 ${color === 'blue' ? 'bg-blue-500' : color === 'green' ? 'bg-green-500' : color === 'yellow' ? 'bg-amber-500' : color === 'purple' ? 'bg-purple-500' : color === 'cyan' ? 'bg-blue-500' : 'bg-red-500'}`}></div>
        </div>
    );
});

export default StatCard;