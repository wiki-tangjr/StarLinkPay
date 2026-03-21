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
    <div className="flex items-start w-[360px] p-4 mb-4 text-[var(--glass-text-primary)] glass shadow-xl border border-[var(--glass-border-outer)] rounded-lg animate-slide-in-right backdrop-blur-md relative gap-3">
      <div className="inline-flex items-center justify-center flex-shrink-0 w-10 h-10 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)]">
        {icons[type]}
      </div>
      <div className="flex-1 min-w-0 pt-0.5">
          <h4 className="text-sm font-bold mb-0.5">{
              type === 'success' ? '操作成功' :
              type === 'error' ? '操作失败' :
              type === 'warning' ? '系统提示' :
              '系统消息'
          }</h4>
          <div className="text-xs text-[var(--glass-text-secondary)] leading-relaxed break-words font-medium">{message}</div>
      </div>
      <button
        onClick={() => onClose(id)}
        className="absolute top-3 right-3 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors p-1 rounded-md hover:bg-[var(--glass-border-outer)]"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const ToastContainer = ({ toasts, removeToast }) => {
  return (
    <div className="fixed top-24 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          {...toast}
          onClose={removeToast}
        />
      ))}
    </div>
  );
};
