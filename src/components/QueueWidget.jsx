import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueue } from '../context/QueueContext';
import { useConfig } from '../context/ConfigContext';
import { useAuth } from '../context/AuthContext';
import { Clock, Users as UsersIcon, CheckCircle, X, Loader2, PlayCircle, Crown, Gem, Zap } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useQueueTime } from '../hooks/useQueueTime';
import QueueOrderItem from './QueueOrderItem';

const QueueWidget = () => {
  const { state, leaveQueue } = useQueue();
  const { adminPath } = useConfig();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [confirmState, setConfirmState] = useState({ show: false, orderId: null, isAll: false });

  // Calculate my status derived from state and auth user
  const myStatus = React.useMemo(() => {
      if (!user || !state.users) return [];
      // Filter out completed/failed orders from widget view
      // Users usually want widget to disappear or show success state briefly then disappear.
      // Current logic: filter u.userId === user.id. 
      // We should filter out status 'completed' and 'failed' unless we want to show a success message?
      // User requested: "click complete -> widget order should end"
      // So we filter out completed/failed status.
      return state.users.filter(u => 
          String(u.userId) === String(user.id) && 
          u.status !== 'completed' && 
          u.status !== 'failed' && 
          u.status !== 'cancelled'
      );
  }, [state.users, user]);

  // Auto-open when joining queue
  useEffect(() => {
    if (myStatus.length > 0) {
      setIsOpen(true);
      // Only un-minimize if it's a new addition? Or just always open?
      // Let's keep it simple: if I have orders, ensure widget is visible (but respect manual minimize?)
      // For now, just ensure it renders.
    }
  }, [myStatus.length]);

  // Don't show on admin pages
  if (location.pathname.startsWith('/' + adminPath)) return null;

  // Only show if user has active orders
  if (!myStatus || !Array.isArray(myStatus) || myStatus.length === 0) {
    return null;
  }

  // Calculate real display values
  const allMyOrders = Array.isArray(myStatus) ? myStatus : [];
  // Use the best position (min) for the minimized widget summary
  const bestOrder = allMyOrders.reduce((prev, curr) => {
      const prevPos = prev.displayPosition || prev.position;
      const currPos = curr.displayPosition || curr.position;
      return prevPos < currPos ? prev : curr;
  }, allMyOrders[0]);
  
  const position = bestOrder ? (bestOrder.displayPosition || bestOrder.position) : 0;

  return (
    <>
      {createPortal(
    <div className={`fixed z-[9999] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${
      isMinimized 
        ? 'bottom-8 right-8 w-16 h-16 origin-bottom-right' 
        : 'bottom-0 left-0 right-0 md:bottom-8 md:right-8 md:left-auto md:w-96 md:origin-bottom-right'
    }`}>
      {/* iOS 16 Glassmorphism Container */}
      <div className={`relative overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] shadow-[0_8px_32px_rgba(0,0,0,0.12)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.2)] ${
        isMinimized 
            ? 'w-full h-full rounded-[32px] bg-white/80 backdrop-blur-xl border border-white/50 hover:scale-110 active:scale-90 cursor-pointer' 
            : 'w-full h-auto rounded-t-[32px] md:rounded-[32px] bg-white/80 backdrop-blur-2xl border border-white/60 animate-in fade-in zoom-in-95 duration-300'
      }`}>
        
        {/* Glass Background Layer */}
        {!isMinimized && (
            <div className="absolute inset-0 bg-white/80 backdrop-blur-xl border border-white/40 shadow-[0_8px_32px_0_rgba(31,38,135,0.15)] z-0"></div>
        )}
        
        {/* Gradient Glow Effects (Subtle for Light Mode) */}
        {!isMinimized && (
            <>
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-100/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none animate-pulse-slow"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-100/50 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none animate-pulse-slow delay-1000"></div>
            </>
        )}

        {/* Content Layer */}
        <div className={`relative z-10 h-full max-h-[80vh] overflow-y-auto no-scrollbar transition-opacity duration-300 ${isMinimized ? 'opacity-100' : 'p-6 opacity-100'}`}>
            
            {/* Minimized State */}
            {isMinimized && (
            <div onClick={() => setIsMinimized(false)} className="w-full h-full flex items-center justify-center cursor-pointer group animate-fade-in">
                {/* Progress Ring or Indicator */}
                <div className="absolute inset-0 m-1 rounded-[28px] border-2 border-blue-500/10 animate-spin-slow-reverse"></div>
                <div className="absolute inset-0 m-1 rounded-[28px] border-t-2 border-l-2 border-blue-500/30 animate-spin-slow"></div>
                <Clock size={28} className="text-blue-600 drop-shadow-sm group-hover:scale-110 transition-transform duration-300 ease-out" />
                {myStatus && (
                    <span className="absolute top-3 right-3 w-3 h-3 bg-green-500 rounded-full border-2 border-white shadow-md animate-bounce"></span>
                )}
            </div>
            )}

            {/* Expanded State */}
            {!isMinimized && (
            <div className="animate-in slide-in-from-bottom-4 duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]">
                {/* Header */}
                <div className="flex justify-between items-start mb-6">
                <div>
                    <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <Clock className="text-blue-600" />
                    排单中心
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                        <span className="flex h-2 w-2 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        <p className="text-slate-500 text-xs font-medium">
                        {allMyOrders.length} 个订单正在处理中...
                        </p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => setIsMinimized(true)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all active:scale-90">
                        <X size={20} />
                    </button>
                </div>
                </div>

                {/* Orders List */}
                <div className="space-y-4 animate-in slide-in-from-bottom-8 duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] fill-mode-backwards delay-100 max-h-[60vh] overflow-y-auto no-scrollbar">
                    {allMyOrders.map((order) => (
                        <QueueOrderItem 
                            key={order.id} 
                            order={order} 
                            simConfig={state?.config?.simulation} 
                            onCancel={(id) => setConfirmState({ show: true, orderId: id, isAll: false })} 
                        />
                    ))}

                    {/* Show More Button if > 10 orders */}
                    {allMyOrders.length > 10 && (
                        <div className="text-center py-2">
                            <p className="text-xs text-slate-400 mb-2">还有 {allMyOrders.length - 10} 个订单正在处理中...</p>
                            <button 
                                onClick={() => navigate('/dashboard', { state: { tab: 'queue' } })}
                                className="text-sm font-bold text-blue-500 hover:text-blue-600 flex items-center justify-center gap-1 w-full py-2 rounded-xl hover:bg-blue-50 transition-colors"
                            >
                                前往排单中心查看全部
                                <PlayCircle size={14} />
                            </button>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="mt-6 space-y-3 pt-4 border-t border-slate-100/50">
                    {/* VIP Acceleration Notice - Only show if any order is slow */}
                    {user?.vipLevel === 'normal' && allMyOrders.some(o => o.position > 10) && (
                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100/60 rounded-2xl p-4 flex items-start gap-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/vip')}>
                        <div className="p-2 bg-white rounded-xl shrink-0 shadow-sm text-purple-600">
                        <Crown size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-black text-slate-800 mb-1 flex items-center gap-2">
                            升级 VIP 极速插队
                            <span className="bg-purple-600 text-white text-xs px-2 py-0.5 rounded-md">HOT</span>
                        </h4>
                        <p className="text-xs text-slate-500 mb-0 leading-relaxed">当前排队人数较多，VIP会员无需排队秒处理。</p>
                        </div>
                    </div>
                    )}

                    {allMyOrders.length > 1 && (
                    <button 
                    onClick={() => setConfirmState({ show: true, isAll: true })} // Cancel all
                    className="w-full py-3.5 rounded-2xl bg-red-50/50 border border-red-100 text-red-500 hover:bg-red-100 hover:border-red-200 transition-all text-sm font-bold shadow-sm hover:shadow active:scale-[0.98]"
                    >
                    一键取消所有排单
                    </button>
                    )}
                </div>
            </div>
            )}
        </div>
      </div>
    </div>,
    document.body
  )}
      {confirmState.show && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setConfirmState({ ...confirmState, show: false })}>
          <div className="bg-white rounded-2xl p-6 shadow-2xl max-w-sm w-full animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <X className="text-red-500 w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">确认取消排单？</h3>
              <p className="text-slate-500 mb-6 text-sm">取消后将失去当前的排队位置，重新排队需要从头开始。</p>
              <div className="flex w-full gap-3">
                <button 
                  onClick={() => setConfirmState({ ...confirmState, show: false })}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 transition-colors"
                >
                  我再想想
                </button>
                <button 
                  onClick={() => {
                    if (confirmState.isAll) {
                      leaveQueue();
                    } else {
                      leaveQueue(confirmState.orderId);
                    }
                    setConfirmState({ show: false, orderId: null, isAll: false });
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 shadow-lg shadow-red-500/30 transition-all active:scale-95"
                >
                  确认取消
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default QueueWidget;
