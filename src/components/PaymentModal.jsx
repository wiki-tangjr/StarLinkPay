import React, { useState, useEffect } from 'react';
import { X, Copy, Check, QrCode, AlertCircle } from 'lucide-react';
import '../styles/glass.css';

const PaymentModal = ({ product, onClose }) => {
  const [currency, setCurrency] = useState('USDT-TRC20');
  const [copied, setCopied] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  if (!product) return null;

  const walletAddresses = {
    'USDT-TRC20': 'TXxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', 
    'USDT-ERC20': '0xXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(walletAddresses[currency]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 200);
  };

  return (
    <div 
      className={`fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 transition-opacity duration-200 ${isVisible ? 'opacity-100' : 'opacity-0'}`}
      onClick={handleClose}
    >
      <div 
        className={`glass w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl transform transition-all duration-200 scrollbar-hide ${isVisible ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'}`}
        onClick={e => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="bg-white/5 p-4 flex justify-between items-center border-b border-[var(--glass-border-inner)] sticky top-0 backdrop-blur-md z-10">
          <h3 className="font-bold text-lg text-[var(--glass-text-primary)]">订单支付确认</h3>
          <button 
            onClick={handleClose} 
            className="p-1 rounded-full text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-white/10 transition-colors"
          >
            <X size={24} />
          </button>
        </div>
        
        <div className="p-4 sm:p-6">
          {/* Product Info */}
          <div className="flex items-center mb-6 bg-white/5 p-3 rounded-xl border border-[var(--glass-border-inner)]">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white font-bold text-xl mr-4 ${product.color || 'bg-blue-500'}`}>
              {product.icon}
            </div>
            <div>
              <h4 className="font-bold text-[var(--glass-text-primary)] text-lg">{product.name}</h4>
              <div className="flex items-center">
                <span className="text-[var(--glass-text-secondary)] line-through text-sm mr-2">{product.originalPrice}</span>
                <span className="text-blue-400 font-bold text-lg">{product.price}</span>
              </div>
            </div>
          </div>

          {/* Currency Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-[var(--glass-text-secondary)] mb-3">选择支付网络</label>
            <div className="grid grid-cols-2 gap-3">
              <button 
                className={`p-3 border rounded-xl flex items-center justify-center transition-all ${currency === 'USDT-TRC20' ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-[var(--glass-border-outer)] bg-white/5 text-[var(--glass-text-secondary)] hover:bg-white/10'}`}
                onClick={() => setCurrency('USDT-TRC20')}
              >
                <span className="font-bold text-sm sm:text-base">USDT (TRC20)</span>
              </button>
              <button 
                className={`p-3 border rounded-xl flex items-center justify-center transition-all ${currency === 'USDT-ERC20' ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-[var(--glass-border-outer)] bg-white/5 text-[var(--glass-text-secondary)] hover:bg-white/10'}`}
                onClick={() => setCurrency('USDT-ERC20')}
              >
                <span className="font-bold text-sm sm:text-base">USDT (ERC20)</span>
              </button>
            </div>
          </div>

          {/* Payment Details */}
          <div className="bg-black/20 p-5 rounded-xl border border-[var(--glass-border-inner)] mb-6 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-blue-600"></div>
            
            <p className="text-sm text-[var(--glass-text-secondary)] mb-2">请支付准确金额</p>
            <div className="text-2xl sm:text-3xl font-black text-[var(--glass-text-primary)] mb-4">{product.price.replace('$', '')} USDT</div>
            
            <div className="bg-white p-2 rounded-lg inline-block mb-4 shadow-lg">
               {/* Placeholder QR Code */}
               <div className="w-32 h-32 sm:w-40 sm:h-40 bg-gray-200 flex items-center justify-center rounded">
                  <QrCode size={80} className="text-gray-800" />
               </div>
            </div>
            
            <div 
              className="bg-black/30 border border-[var(--glass-border-inner)] p-3 rounded-lg flex items-center justify-between mb-1 group hover:border-blue-500/30 transition-colors cursor-pointer active:bg-black/40"
              onClick={handleCopy}
            >
              <code className="text-xs sm:text-sm text-blue-400 break-all font-mono text-left">{walletAddresses[currency]}</code>
              <button className="ml-2 text-[var(--glass-text-secondary)] hover:text-white transition-colors shrink-0" title="复制地址">
                {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
              </button>
            </div>
            <p className="text-xs text-[var(--glass-text-secondary)] mt-2">点击上方地址复制</p>
          </div>

          {/* Action Buttons */}
          <button className="w-full glass-btn-primary py-3.5 rounded-xl transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 transform hover:-translate-y-0.5 active:scale-95 flex justify-center">
            我已完成支付
          </button>
          
          <div className="flex items-center justify-center mt-4 text-xs text-[var(--glass-text-secondary)]">
            <AlertCircle size={12} className="mr-1" />
            <span>支付后请等待1-5分钟，系统将自动确认</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
