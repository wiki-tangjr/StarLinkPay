import React, { useEffect } from 'react';
import { X, AlertCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import '../../styles/glass.css';

const icons = {
  success: <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center text-green-500 mb-4 animate-scale-in"><CheckCircle2 size={32} /></div>,
  error: <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center text-red-500 mb-4 animate-scale-in"><AlertCircle size={32} /></div>,
  warning: <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center text-yellow-500 mb-4 animate-scale-in"><AlertTriangle size={32} /></div>,
  info: <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 mb-4 animate-scale-in"><Info size={32} /></div>,
};

const Modal = ({ isOpen, title, message, type = 'info', confirmText = '确认', cancelText = '取消', onConfirm, onCancel, showCancel = false, children }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in"
      onClick={onCancel || onConfirm}
    >
      <div
        className="bg-white w-full max-w-sm md:max-w-md p-6 shadow-2xl transform transition-all animate-slide-up relative overflow-y-auto max-h-[85vh] rounded-2xl border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Background Decoration */}
        <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${
          type === 'success' ? 'from-green-500 to-emerald-600' :
          type === 'error' ? 'from-red-500 to-orange-600' :
          type === 'warning' ? 'from-yellow-500 to-orange-500' :
          'from-blue-500 to-blue-500'
        }`}></div>
        
        <div className="flex flex-col items-center text-center">
          {icons[type]}
          
          <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-2">{title}</h3>
          
          <div className="text-[var(--glass-text-secondary)] text-sm mb-6 leading-relaxed">
            {children || message}
          </div>
          
          <div className="flex w-full gap-3">
            {showCancel && (
              <button
                onClick={onCancel}
                className="flex-1 py-2.5 bg-[var(--glass-panel-bg)] hover:brightness-95 text-[var(--glass-text-secondary)] rounded-xl font-medium transition-colors border border-[var(--glass-border-outer)]"
              >
                {cancelText}
              </button>
            )}
            <button
              onClick={onConfirm}
              className={`flex-1 py-2.5 font-bold rounded-xl transition-all shadow-lg transform active:scale-95 ${
                type === 'success' ? 'glass-btn-primary shadow-green-500/20' :
                type === 'error' ? 'bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white shadow-red-500/20' :
                type === 'warning' ? 'bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 text-white shadow-yellow-500/20' :
                'glass-btn-primary shadow-blue-500/20'
              }`}
            >
              {confirmText}
            </button>
          </div>
        </div>

        <button 
          onClick={onCancel || onConfirm}
          className="absolute top-4 right-4 p-1 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors rounded-full hover:bg-[var(--glass-border-outer)]"
        >
          <X size={20} />
        </button>
      </div>
    </div>
  );
};

export default Modal;
