import { useState, useEffect, useMemo } from 'react';

/**
 * Hook to calculate and manage real-time queue countdown
 * @param {number} pos - Current display position in queue
 * @param {object} simConfig - Simulation configuration from backend
 * @returns {object} { secondsRemaining, formattedTime }
 */
export const useQueueTime = (pos, simConfig) => {
    const [secondsRemaining, setSecondsRemaining] = useState(0);

    // Calculate speed based on config: speed = average_decrement / average_interval
    const speed = useMemo(() => {
        const config = simConfig || { 
            decrementRange: { min: 1, max: 3 }, 
            intervalRange: { min: 2, max: 5 } 
        };
        
        const minDec = parseFloat(config.decrementRange?.min || 1);
        const maxDec = parseFloat(config.decrementRange?.max || 3);
        const minInt = parseFloat(config.intervalRange?.min || 2);
        const maxInt = parseFloat(config.intervalRange?.max || 5);
        
        const avgDec = (minDec + maxDec) / 2;
        const avgInt = (minInt + maxInt) / 2;
        
        return avgDec / avgInt; // people per second
    }, [simConfig]);

    // Sync state when position or speed changes
    useEffect(() => {
        if (pos <= 0) {
            setSecondsRemaining(0);
            return;
        }
        
        // Initial estimation: position / speed
        // Adding a slight buffer (1.1x) to manage user expectations
        const estimatedSeconds = Math.ceil((pos / speed) * 1.1);
        setSecondsRemaining(estimatedSeconds);
    }, [pos, speed]);

    // Countdown timer
    useEffect(() => {
        if (secondsRemaining <= 0) return;

        const timer = setInterval(() => {
            setSecondsRemaining(prev => Math.max(0, prev - 1));
        }, 1000);

        return () => clearInterval(timer);
    }, [secondsRemaining > 0]);

    // Formatter
    const formatTime = (totalSeconds) => {
        if (totalSeconds <= 0) return '即将到账';
        
        if (totalSeconds < 60) {
            return `${totalSeconds} 秒`;
        }
        
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        
        if (minutes < 60) {
            return `${minutes}分${seconds}秒`;
        }
        
        const hours = Math.floor(minutes / 60);
        const remainingMins = minutes % 60;
        
        if (hours < 24) {
            return `${hours}小时${remainingMins}分`;
        }
        
        const days = Math.floor(hours / 24);
        const remainingHours = hours % 24;
        return `${days}天${remainingHours}小时`;
    };

    return {
        secondsRemaining,
        formattedTime: formatTime(secondsRemaining)
    };
};
