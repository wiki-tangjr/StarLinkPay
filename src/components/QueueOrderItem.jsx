import React from 'react';
import { Loader2, X } from 'lucide-react';
import { useQueueTime } from '../hooks/useQueueTime';

const QueueOrderItem = ({ order, simConfig, onCancel, variant = 'widget' }) => {
    const displayPos = order.displayPosition !== undefined ? order.displayPosition : order.position;
    const isRecharging = order.status === 'recharging';
    const { formattedTime } = useQueueTime(displayPos, simConfig);

    if (variant === 'dashboard') {
        return (
            <div className="flex items-center justify-between bg-white/40 dark:bg-black/20 p-4 rounded-2xl border border-white/60 dark:border-white/10 shadow-sm">
                <div className="flex-1 border-r border-gray-200 dark:border-gray-800 pr-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 uppercase font-bold tracking-wider">当前排位</p>
                    {isRecharging ? (
                        <div className="flex items-center gap-2 text-green-500 font-bold">
                            <Loader2 size={18} className="animate-spin" />
                            <span>正在充值</span>
                        </div>
                    ) : (
                        <p className="text-2xl font-black text-blue-600 font-mono">
                            <span className="text-sm mr-0.5 opacity-50">#</span>{displayPos}
                        </p>
                    )}
                </div>
                <div className="flex-1 pl-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 uppercase font-bold tracking-wider">预计到账</p>
                    <p className="text-xl font-bold text-gray-800 dark:text-gray-200">
                        {isRecharging ? '请稍等' : formattedTime}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-1">
                        {isRecharging ? '管理员正在为您充值' : '根据系统实时处理速度计算'}
                    </p>
                </div>
            </div>
        );
    }

    // Default Widget Variant
    return (
        <div className="bg-white/60 rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-3">
                <div>
                    <div className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                        {order.productName || '商品订单'}
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                        ID: {order.orderId ? `#${order.orderId}` : `#${order.id?.replace(/^order_/, '')}`}
                    </div>
                </div>
                {!isRecharging && onCancel && (
                <button 
                    onClick={() => onCancel(order.id)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-red-50 text-slate-500 hover:text-red-500 rounded-lg transition-colors flex items-center gap-1"
                >
                    <span className="text-xs font-bold">取消订单</span>
                    <X size={14} />
                </button>
                )}
            </div>
            
            <div className="flex items-center justify-between bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                <div className="text-center flex-1 border-r border-slate-200/60 pr-2">
                    <div className="text-slate-500 text-xs font-bold uppercase mb-1">当前排位</div>
                    {isRecharging ? (
                        <div className="text-xl font-black text-green-500 font-sans leading-none flex items-center justify-center gap-1 py-1">
                            <Loader2 size={20} className="animate-spin" />
                            充值中
                        </div>
                    ) : (
                        <div className="text-3xl font-black text-blue-600 font-mono leading-none">
                            <span className="text-lg mr-0.5 opacity-50">#</span>{displayPos}
                        </div>
                    )}
                </div>
                <div className="text-center flex-1 pl-2">
                    <div className="text-slate-500 text-xs font-bold uppercase mb-1">预计到账</div>
                    <div className="text-2xl font-black text-slate-800 font-sans leading-none whitespace-nowrap">
                        {isRecharging ? '请耐心等待' : formattedTime}
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                        {isRecharging ? '管理员正在充值' : '实时更新中'}
                    </div>
                </div>
            </div>
            
            <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-1000 ${isRecharging ? 'bg-green-500 w-[90%] animate-pulse' : 'bg-blue-500 w-1/2'}`}></div>
                </div>
                <span className={`text-xs font-bold whitespace-nowrap ${isRecharging ? 'text-green-500' : 'text-blue-500'}`}>
                    {isRecharging ? '正在充值处理中' : '处理中'}
                </span>
            </div>
        </div>
    );
};

export default QueueOrderItem;
