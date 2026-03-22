import React, { useEffect } from 'react';
import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';
import '../../styles/glass.css';

const icons = {
  success: <CheckCircle className="w-5 h-5 text-green-400" />,
  error: <XCircle className="w-5 h-5 text-red-400" />,
  info: <Info className="w-5 h-5 text-blue-400" />,
  warning: <AlertTriangle className="w-5 h-5 text-yellow-400" />
};

const Toast = ({ id, message, type = 'info', onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id);
    }, duration);
    return () => clearTimeout(timer);
  }, [id, onClose, duration]);

  return (
    <div className="flex items-center w-full max-w-[360px] px-4 py-3 text-[var(--glass-text-primary)] glass shadow-xl border border-[var(--glass-border-outer)] rounded-2xl animate-slide-in-right backdrop-blur-md relative gap-3">
      <div className="inline-flex items-center justify-center flex-shrink-0 w-8 h-8 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)]">
        {icons[type]}
      </div>
      <div className="flex-1 min-w-0">
          <div className="text-sm text-[var(--glass-text-primary)] leading-relaxed break-words font-medium">{message}</div>
      </div>
      <button
        onClick={() => onClose(id)}
        className="flex-shrink-0 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors p-1 rounded-md"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const ToastContainer = ({ toasts, removeToast }) => {
  return (
    <>
      {/* 移动端：底部居中 */}
      <div className="fixed bottom-6 left-0 right-0 z-[200] flex flex-col items-center gap-2 px-4 sm:hidden">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            {...toast}
            onClose={removeToast}
          />
        ))}
      </div>
      {/* 桌面端：右上角 */}
      <div className="hidden sm:flex fixed top-24 right-4 z-[200] flex-col gap-2">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            {...toast}
            onClose={removeToast}
          />
        ))}
      </div>
    </>
  );
};
