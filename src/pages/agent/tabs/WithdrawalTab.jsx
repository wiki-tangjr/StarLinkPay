import React, { useState, useEffect } from 'react';
import { 
  Wallet, TrendingUp, TrendingDown, Clock, CheckCircle, AlertCircle, 
  ArrowUpRight, DollarSign, Calendar
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useUI } from '../../../context/UIContext';
import { useConfig } from '../../../context/ConfigContext';

const WithdrawalTab = ({ balance, onWithdrawSuccess }) => {
  const { user } = useAuth();
  const { toast, showConfirm } = useUI();
  const { usdtConfig } = useConfig();
  const [amount, setAmount] = useState('');
  const [address, setAddress] = useState('');
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(false);

  const getToken = () => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; site_auth_token=`);
      if (parts.length === 2) return parts.pop().split(';').shift();
      return null;
  };

  const fetchWithdrawals = async () => {
    if (!user) return;
    try {
        const token = getToken();
        if (!token) return;

        const res = await fetch('/api/withdraw', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
            const data = await res.json();
            setWithdrawals(data);
        }
    } catch (e) {
        console.error("Failed to load withdrawals", e);
    }
  };

  // Load withdrawal history
  useEffect(() => {
    fetchWithdrawals();
  }, [user]);

  const handleWithdraw = (e) => {
    e.preventDefault();
    const withdrawAmount = parseFloat(amount);
    
    if (isNaN(withdrawAmount) || withdrawAmount <= 0) {
        toast.error('请输入有效的提现金额');
        return;
    }

    if (withdrawAmount > balance) {
        toast.error('余额不足');
        return;
    }

    if (withdrawAmount < (usdtConfig?.minWithdrawal || 100)) { // Min withdrawal
        toast.error(`最低提现金额为 ${usdtConfig?.minWithdrawal || 100} USDT`);
        return;
    }

    if (!address.trim()) {
        toast.error('请输入提现地址');
        return;
    }

    showConfirm(
        <div className="text-left space-y-4">
            <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                <p className="text-sm text-blue-400 mb-1">提现金额</p>
                <p className="text-2xl font-bold text-blue-500">{withdrawAmount.toFixed(2)} USDT</p>
            </div>
            <div className="p-4 bg-[var(--glass-bg-base)] rounded-xl border border-[var(--glass-border-outer)]">
                <p className="text-sm text-[var(--glass-text-secondary)] mb-1">提现地址 (TRC20)</p>
                <p className="text-sm font-mono text-[var(--glass-text-primary)] break-all">{address}</p>
            </div>
            <div className="flex items-start gap-2 text-xs text-yellow-500 bg-yellow-500/5 p-3 rounded-lg">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <p>请仔细核对提现地址。一旦确认，资金将无法追回。</p>
            </div>
        </div>,
        '确认提现信息'
    ).then(async (result) => {
        if (result) {
            setLoading(true);
            try {
                const token = getToken();
                const res = await fetch('/api/withdraw', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ amount: withdrawAmount, address, network: 'TRC20' })
                });

                const data = await res.json();

                if (res.ok && data.success) {
                    toast.success('申请提交成功');
                    setAmount('');
                    setAddress('');
                    fetchWithdrawals();
                    if (onWithdrawSuccess) onWithdrawSuccess(); // Refresh parent balance
                } else {
                    throw new Error(data.error || '申请失败');
                }
            } catch (error) {
               console.error("Withdraw error", error);
               toast.error(error.message || '提现申请失败');
            } finally {
                setLoading(false);
            }
        }
    });
  };

  const getStatusColor = (status) => {
      switch(status) {
          case 'approved': return 'text-green-500 bg-green-500/10 border-green-500/20'; // Backend uses 'approved'
          case 'success': return 'text-green-500 bg-green-500/10 border-green-500/20'; // Legacy support
          case 'pending': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/20';
          case 'rejected': return 'text-red-500 bg-red-500/10 border-red-500/20';
          default: return 'text-gray-500 bg-gray-500/10 border-gray-500/20';
      }
  };

  const getStatusText = (status) => {
      switch(status) {
          case 'approved': return '已打款';
          case 'success': return '已打款';
          case 'pending': return '审核中';
          case 'rejected': return '已拒绝';
          default: return status;
      }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Withdrawal Form */}
        <div className="lg:col-span-1 space-y-6">
            {/* Balance Card */}
            <div className="glass-panel p-6 border border-[var(--glass-border-outer)] rounded-2xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 relative overflow-hidden">
                <div className="relative z-10">
                    <p className="text-sm text-[var(--glass-text-secondary)] font-medium mb-1">可提现余额 (USDT)</p>
                    <h3 className="text-3xl font-bold text-[var(--glass-text-primary)] font-mono mb-4">
                        {balance.toFixed(2)}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-[var(--glass-text-tertiary)]">
                        <CheckCircle size={14} className="text-green-500" />
                        <span>自动结算</span>
                        <span className="w-1 h-1 rounded-full bg-[var(--glass-text-tertiary)]"></span>
                        <span>极速到账</span>
                    </div>
                </div>
                <div className="absolute -bottom-4 -right-4 text-[var(--glass-text-primary)] opacity-5">
                    <Wallet size={120} />
                </div>
            </div>

            {/* Withdrawal Input */}
            <div className="glass-panel p-6 border border-[var(--glass-border-outer)] rounded-2xl">
                <h4 className="text-lg font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                    <ArrowUpRight size={20} className="text-blue-500" />
                    申请提现
                </h4>
                <form onSubmit={handleWithdraw} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm text-[var(--glass-text-secondary)]">提现金额</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--glass-text-tertiary)] font-bold">$</span>
                            <input 
                                type="number" 
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0.00"
                                min={usdtConfig?.minWithdrawal || 100}
                                step="0.01"
                                className="w-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-primary)] rounded-xl pl-8 pr-20 py-3 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all font-mono text-lg"
                            />
                            <button 
                                type="button"
                                onClick={() => setAmount(balance.toString())}
                                className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-xs font-bold text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors"
                            >
                                全部
                            </button>
                        </div>
                        <p className="text-xs text-[var(--glass-text-tertiary)] flex justify-between">
                            <span>最低提现: {usdtConfig?.minWithdrawal || 100} USDT</span>
                            <span>手续费: 0%</span>
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm text-[var(--glass-text-secondary)]">提现地址 (TRC20)</label>
                        <input 
                            type="text" 
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="输入 USDT-TRC20 钱包地址"
                            className="w-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-primary)] rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all font-mono text-sm"
                        />
                    </div>

                    <div className="p-4 bg-yellow-500/5 border border-yellow-500/10 rounded-xl space-y-3">
                        <div className="flex items-center gap-2 text-yellow-500">
                            <AlertCircle size={18} />
                            <span className="text-base font-bold">提现须知</span>
                        </div>
                        <ul className="text-sm text-[var(--glass-text-secondary)] space-y-2 list-disc pl-4 leading-relaxed">
                            <li>请务必核对提现地址是否正确，若因地址错误导致转账失败或资产丢失，平台概不负责。</li>
                            <li>提现产生的所有网络手续费由用户自行承担（将从到账金额中扣除）。</li>
                            <li>提现申请提交后需经管理员人工审核，通常在 24 小时内处理完成。</li>
                        </ul>
                    </div>
                    
                    <button 
                        type="submit" 
                        disabled={loading || balance <= 0}
                        className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                        {loading ? '处理中...' : '确认提现'}
                    </button>
                </form>
            </div>
        </div>

        {/* Right: History */}
        <div className="lg:col-span-2 glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-hidden flex flex-col h-[600px]">
            <div className="p-4 border-b border-[var(--glass-border-outer)] bg-[var(--glass-bg)]/30 flex justify-between items-center">
                <h3 className="font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
                    <Clock size={18} className="text-blue-500" />
                    提现记录
                </h3>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar p-0">
                {withdrawals.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-[var(--glass-text-tertiary)] gap-4">
                        <div className="w-16 h-16 rounded-full bg-[var(--glass-bg)] flex items-center justify-center">
                            <Clock size={32} className="opacity-20" />
                        </div>
                        <p>暂无提现记录</p>
                    </div>
                ) : (
                    <table className="w-full">
                        <thead className="sticky top-0 bg-[var(--glass-bg-base)] z-10 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider text-left border-b border-[var(--glass-border-outer)]">
                            <tr>
                                <th className="p-4 pl-6">时间</th>
                                <th className="p-4">金额 (USDT)</th>
                                <th className="p-4">信息</th>
                                <th className="p-4 text-right pr-6">状态</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--glass-border-outer)]">
                            {withdrawals.map((item) => (
                                <tr key={item.id} className="hover:bg-[var(--glass-border-outer)]/30 transition-colors">
                                    <td className="p-4 pl-6">
                                        <div className="text-sm text-[var(--glass-text-primary)] font-medium">
                                            {new Date(item.createdAt).toLocaleDateString()}
                                        </div>
                                        <div className="text-xs text-[var(--glass-text-tertiary)]">
                                            {new Date(item.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <span className="font-mono font-bold text-[var(--glass-text-primary)]">
                                            {parseFloat(item.amount).toFixed(2)}
                                        </span>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs font-bold text-[var(--glass-text-secondary)]">
                                                {item.network || 'TRC20'}
                                            </span>
                                            {item.address && (
                                                <span className="text-[10px] font-mono text-[var(--glass-text-tertiary)] break-all max-w-[150px]">
                                                    {item.address}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-4 pr-6 text-right">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusColor(item.status)}`}>
                                            {getStatusText(item.status)}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default WithdrawalTab;