import React, { useState, useEffect, useRef } from 'react';
import { Clock, CheckCircle2, TrendingUp, Zap, DollarSign, Crown } from 'lucide-react';
import { useFeed } from '../context/FeedContext';
import { getAvatarUrl } from '../utils/adminUtils';
import '../styles/glass.css';

const RealTimeFeed = () => {
  const { transactions, isHovered } = useFeed();
  const [now, setNow] = useState(Date.now());

  // Update "now" every minute to refresh relative times
  useEffect(() => {
    const interval = setInterval(() => {
        setNow(Date.now());
    }, 10000); // Check every 10s
    return () => clearInterval(interval);
  }, []);

  const getTimeAgo = (timestamp) => {
      if (!timestamp) return '刚刚';
      const diffSeconds = Math.floor((now - timestamp) / 1000);
      
      if (diffSeconds < 10) return '刚刚';
      if (diffSeconds < 60) return `${diffSeconds}秒前`;
      const minutes = Math.floor(diffSeconds / 60);
      if (minutes < 60) return `${minutes}分钟前`;
      const hours = Math.floor(minutes / 60);
      return `${hours}小时前`;
  };

  return (
    <div className="w-full py-6 overflow-hidden relative z-20">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 flex flex-col lg:flex-row items-start lg:items-center gap-6 md:gap-8">
        
        {/* 左侧标题区域 */}
        <div className="flex flex-col md:flex-row lg:flex-col space-y-4 md:space-y-0 md:space-x-8 lg:space-x-0 lg:space-y-4 w-full lg:w-auto lg:min-w-[240px] lg:border-r lg:border-[var(--glass-border-outer)] lg:pr-8 items-center lg:items-stretch">
          <div className="flex items-center space-x-4 flex-1 lg:flex-none w-full justify-center md:justify-start">
            <div className="relative">
              <span className="absolute -inset-1 bg-green-500 rounded-full blur opacity-20 animate-pulse"></span>
              <div className="glass relative p-3 rounded-full">
                <TrendingUp size={28} className="text-green-400" />
              </div>
            </div>
            <div>
              <h3 className="text-[var(--glass-text-primary)] font-bold text-2xl tracking-tight">
                实时充值动态
              </h3>
              <div className="flex items-center mt-1 space-x-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                <p className="text-green-400/60 text-xs font-mono tracking-wider">LIVE FEED</p>
              </div>
            </div>
          </div>
          
        </div>

        {/* 右侧滚动列表区域 */}
        <div 
          className="w-full lg:flex-1 h-[280px] md:h-[320px] relative overflow-hidden"
          onMouseEnter={() => isHovered.current = true}
          onMouseLeave={() => isHovered.current = false}
          style={{
             maskImage: 'linear-gradient(to bottom, transparent, black 10%, black 90%, transparent)',
             WebkitMaskImage: 'linear-gradient(to bottom, transparent, black 10%, black 90%, transparent)'
          }}
        >
          
          <style>{`
            @keyframes slideDownFade {
              from { opacity: 0; transform: translateY(-100%) scale(0.95); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }
            .animate-entry {
              animation: slideDownFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
          `}</style>

          <div className="relative w-full h-full pt-4">
            {transactions.map((tx, index) => {
              // 计算每个卡片的位置
              const itemHeight = 88; // 预估高度 + 间距
              const topPosition = index * itemHeight;
              const isVisible = index < 4; // 只显示前4个

              return (
                <div
                  key={tx.id}
                  className={`absolute left-0 right-0 transition-all duration-700 ease-in-out ${index === 0 ? 'animate-entry' : ''}`}
                  style={{
                    top: `${topPosition + 16}px`, // 加上顶部间距
                    opacity: isVisible ? 1 - (index * 0.25) : 0,
                    transform: `scale(${1 - (index * 0.02)}) translateZ(0)`,
                    zIndex: 20 - index,
                    pointerEvents: isVisible ? 'auto' : 'none',
                    visibility: index >= 5 ? 'hidden' : 'visible'
                  }}
                >
                  <div className="glass flex items-center justify-between p-3 sm:p-4 hover:bg-white/20 transition-all group shadow-lg mx-2 sm:mx-0">
                    
                    {/* 用户信息 */}
                    <div className="flex items-center space-x-4">
                      <div className="relative shrink-0">
                          <img src={getAvatarUrl(tx.avatar, tx.username)} alt="avatar" className="w-10 h-10 rounded-full bg-gray-800 border border-white/5 group-hover:border-blue-500/30 transition-colors object-cover" />
                          <div className="absolute -bottom-1 -right-1 bg-gray-900 rounded-full p-0.5 ring-2 ring-gray-900">
                              <Zap size={10} className="text-yellow-500 fill-yellow-500" />
                          </div>
                      </div>
                      
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="text-[var(--glass-text-primary)] font-bold text-sm truncate max-w-[100px] sm:max-w-[150px] flex items-center gap-1">
                            {tx.user}
                            {tx.vipLevel === 'svip' && (
                                <span className="flex items-center text-purple-400 ml-1 text-[10px] bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20 shadow-[0_0_10px_rgba(168,85,247,0.2)]">
                                    <Crown size={10} className="fill-purple-500 mr-1" /> SVIP
                                </span>
                            )}
                            {tx.vipLevel === 'vip' && (
                                <span className="flex items-center text-yellow-400 ml-1 text-[10px] bg-yellow-500/10 px-1.5 py-0.5 rounded border border-yellow-500/20 shadow-[0_0_10px_rgba(234,179,8,0.2)]">
                                    <Crown size={10} className="fill-yellow-500 mr-1" /> VIP
                                </span>
                            )}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20 whitespace-nowrap uppercase tracking-wider">
                            充值成功
                          </span>
                        </div>
                        <div className="flex items-center text-xs text-[var(--glass-text-secondary)] mt-1 truncate">
                          <div className="w-4 h-4 rounded-full overflow-hidden mr-2 shrink-0 bg-white/10 flex items-center justify-center">
                              {tx.productIcon && (tx.productIcon.startsWith('http') || tx.productIcon.startsWith('/') || tx.productIcon.startsWith('data:')) ? (
                                  <img src={tx.productIcon} alt="" className="w-full h-full object-cover" />
                              ) : tx.productIcon ? (
                                  <span className="text-[10px]">{tx.productIcon}</span>
                              ) : (
                                  <span className="text-[10px]">📦</span>
                              )}
                          </div>
                          <span className="text-[var(--glass-text-secondary)] truncate">{tx.product}</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* 金额和时间 */}
                    <div className="flex flex-col items-end shrink-0 ml-4">
                      <span className={`font-bold font-mono text-xl tracking-tight transition-colors ${
                        tx.vipLevel === 'svip' ? 'text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.4)]' : 
                        tx.vipLevel === 'vip' ? 'text-yellow-400 drop-shadow-[0_0_8px_rgba(234,179,8,0.4)]' : 
                        'text-[var(--glass-text-primary)] group-hover:text-blue-400'
                      }`}>
                        {tx.amount}
                      </span>
                      {tx.vipLevel && tx.vipLevel !== 'normal' && tx.originalAmount && (
                        <div className="text-[10px] text-[var(--glass-text-secondary)] line-through decoration-gray-500/50 mt-0.5 text-right">
                          {tx.originalAmount}
                        </div>
                      )}
                      <div className="flex items-center text-[var(--glass-text-secondary)] text-sm mt-1 font-medium">
                        <Clock size={12} className="mr-1.5" />
                        <span>{getTimeAgo(tx.timestamp || Date.now())}</span>
                      </div>
                    </div>
                    
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default RealTimeFeed;