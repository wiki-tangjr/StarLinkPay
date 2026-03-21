import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, ShieldCheck, Info } from 'lucide-react';

const PaymentConfirmModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  amount, 
  address,
  status = 'idle' // 'idle', 'submitting', 'success'
}) => {
  const [step, setStep] = useState('confirm');

  useEffect(() => {
    if (isOpen) {
      setStep('confirm');
    }
  }, [isOpen]);

  useEffect(() => {
    if (status === 'success') {
      setStep('success');
    }
  }, [status]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="glass relative w-full max-w-md overflow-hidden animate-scale-in p-8"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Step 1: Confirmation */}
        {step === 'confirm' && (
          <div>
            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-16 h-16 rounded-full bg-yellow-500/10 flex items-center justify-center mb-4 ring-1 ring-yellow-500/20">
                <AlertTriangle size={36} className="text-yellow-500" />
              </div>
              <h3 className="text-2xl font-bold text-[var(--glass-text-primary)] mb-3 tracking-tight">确认转账信息</h3>
              <p className="text-base text-[var(--glass-text-secondary)] font-medium leading-relaxed">
                请仔细核对您的转账金额，金额不一致将无法自动到账
              </p>
            </div>

            <div className="bg-[var(--glass-panel-bg)] rounded-2xl p-5 border border-[var(--glass-border-outer)] mb-8">
              <div className="flex justify-between items-center mb-4 pb-4 border-b border-[var(--glass-border-outer)]">
                <span className="text-[var(--glass-text-secondary)] font-bold">订单金额</span>
                <span className="text-2xl font-black text-[var(--glass-text-primary)] font-mono tracking-tighter">
                  {parseFloat(amount).toFixed(2)} <span className="text-sm text-[var(--glass-text-secondary)] font-bold">USDT</span>
                </span>
              </div>

              {address && (
                 <div className="flex flex-col mb-4 pb-4 border-b border-[var(--glass-border-outer)]">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-[var(--glass-text-secondary)] font-bold text-sm">转账地址 (核对尾号)</span>
                        <span className="text-xs text-[var(--glass-text-secondary)] bg-[var(--glass-border-outer)] px-2 py-0.5 rounded">TRC20</span>
                    </div>
                    <div className="font-mono text-lg font-bold text-[var(--glass-text-primary)] break-all text-right tracking-tight opacity-80">
                        {address.slice(0, 6)}...{address.slice(-6)}
                    </div>
                 </div>
              )}

              <div className="flex justify-between items-center mb-4">
                <span className="text-[var(--glass-text-secondary)] font-bold">实际转账</span>
                <span className="text-2xl font-black text-yellow-500 font-mono tracking-tighter flex items-center gap-2">
                  {parseFloat(amount).toFixed(2)} <span className="text-sm text-yellow-500/80 font-bold">USDT</span>
                  <AlertTriangle size={18} />
                </span>
              </div>

              <div className="bg-yellow-500/10 rounded-xl p-3 text-xs font-bold text-yellow-600 dark:text-yellow-500 leading-relaxed flex gap-2">
                 <Info size={16} className="shrink-0 mt-0.5" />
                 重要：请务必确保转账金额完全一致（精确到小数点），否则系统无法识别！
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={onClose}
                className="flex-1 py-4 rounded-2xl bg-[var(--glass-panel-bg)] text-[var(--glass-text-secondary)] font-bold text-lg hover:brightness-95 transition-colors border border-[var(--glass-border-outer)]"
              >
                取消
              </button>
              <button
                onClick={onConfirm}
                className="flex-[2] py-4 rounded-2xl bg-[#2563eb] text-white font-black text-lg hover:bg-[#1d4ed8] transition-all shadow-xl shadow-blue-900/20 transform active:scale-95 flex items-center justify-center gap-2"
              >
                {status === 'submitting' ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <ShieldCheck size={20} />
                    确认已转账
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Success */}
        {step === 'success' && (
          <div className="flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-green-500/10 flex items-center justify-center mb-6 animate-bounce ring-1 ring-green-500/20">
              <CheckCircle size={56} className="text-green-500" />
            </div>
            
            <h3 className="text-3xl font-black text-[var(--glass-text-primary)] mb-4 tracking-tight">提交成功</h3>
            <div className="space-y-2 mb-10">
              <p className="text-lg text-[var(--glass-text-secondary)] font-bold">
                支付凭证已提交！
              </p>
              <p className="text-[var(--glass-text-tertiary)]">
                系统正在审核中，请耐心等待<br/>
                <span className="text-xs opacity-70">预计 3-5 分钟内到账</span>
              </p>
            </div>

            <button
              onClick={onClose}
              className="w-full py-4 rounded-2xl bg-[var(--glass-panel-bg)] text-[var(--glass-text-primary)] font-black text-xl hover:brightness-95 transition-all shadow-lg transform active:scale-95 border border-[var(--glass-border-outer)]"
            >
              确定
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PaymentConfirmModal;
