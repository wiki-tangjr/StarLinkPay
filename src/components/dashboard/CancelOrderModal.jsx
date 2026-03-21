import React from 'react';
import { AlertTriangle, XCircle } from 'lucide-react';

const CancelOrderModal = ({ isOpen, onClose, onConfirm, title = '取消订单', message = '确定要取消该订单吗？此操作无法撤销。' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass relative w-full max-w-md overflow-hidden p-8 animate-scale-in">
        
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center mb-4 ring-1 ring-red-500/20">
            <AlertTriangle size={36} className="text-red-500" />
          </div>
          <h3 className="text-2xl font-bold text-[var(--glass-text-primary)] mb-3 tracking-tight">{title}</h3>
          <p className="text-base text-[var(--glass-text-secondary)] font-medium leading-relaxed">
            {message}
          </p>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 rounded-2xl bg-[var(--glass-panel-bg)] text-[var(--glass-text-secondary)] font-bold text-lg hover:brightness-95 transition-colors border border-[var(--glass-border-outer)]"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3.5 rounded-2xl bg-red-500 text-white font-bold text-lg hover:bg-red-600 transition-all shadow-xl shadow-red-500/20 transform active:scale-95 flex items-center justify-center gap-2"
          >
            <XCircle size={20} />
            确定取消
          </button>
        </div>
      </div>
    </div>
  );
};

export default CancelOrderModal;
