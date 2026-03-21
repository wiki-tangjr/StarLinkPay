import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Filter, CheckCircle, XCircle, Clock, ChevronDown, 
  ArrowUpRight, User, Wallet, AlertCircle, Loader2, Edit
} from 'lucide-react';
import { useUI } from '../../../context/UIContext';

const WithdrawalManagementTab = () => {
  const { toast, showConfirm } = useUI();
  const [withdrawals, setWithdrawals] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all'); // all, pending, success, rejected
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ address: '', amount: '' });

  const getAdminToken = () => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; site_admin_token=`);
      if (parts.length === 2) return parts.pop().split(';').shift();
      return null;
  };

  const loadData = async () => {
      try {
          const token = getAdminToken();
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

  // Load data
  useEffect(() => {
    loadData();
    // Poll every 10s for new requests
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  const filteredWithdrawals = useMemo(() => {
    let result = [...withdrawals];
    
    // Filter by Status
    if (filterStatus !== 'all') {
      // Map 'success' to 'approved' for legacy compatibility if backend returns approved
      if (filterStatus === 'success') {
          result = result.filter(w => w.status === 'approved' || w.status === 'success');
      } else {
          result = result.filter(w => w.status === filterStatus);
      }
    }

    // Search
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(w => 
        (w.User && w.User.username.toLowerCase().includes(lower)) || 
        String(w.userId).includes(lower) ||
        String(w.id).includes(lower)
      );
    }

    // Sort by Date (Newest first)
    result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return result;
  }, [withdrawals, filterStatus, searchTerm]);

  const handleApprove = async (withdrawal) => {
      if (window.confirm(`确认同意打款 ${parseFloat(withdrawal.amount).toFixed(2)} USDT 到地址\n${withdrawal.address} 吗？`)) {
          setIsLoading(true);
          try {
              const token = getAdminToken();
              const res = await fetch(`/api/withdraw/${withdrawal.id}`, {
                  method: 'PUT',
                  headers: { 
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({ status: 'approved' })
              });

              if (res.ok) {
                  toast.success('提现已批准');
                  loadData();
              } else {
                  const data = await res.json();
                  throw new Error(data.error || '操作失败');
              }
          } catch (e) {
              console.error(e);
              toast.error(e.message || '操作失败');
          } finally {
              setIsLoading(false);
          }
      }
  };

  const handleReject = async (withdrawal) => {
      if (window.confirm('确定要拒绝该提现申请吗？拒绝后资金将退回用户余额。')) {
          const reason = prompt('请输入拒绝原因:', '信息填写错误');
          if (reason === null) return; 

          setIsLoading(true);
          try {
              const token = getAdminToken();
              const res = await fetch(`/api/withdraw/${withdrawal.id}`, {
                  method: 'PUT',
                  headers: { 
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({ status: 'rejected', remark: reason })
              });

              if (res.ok) {
                  toast.success('提现已拒绝并退款');
                  loadData();
              } else {
                  const data = await res.json();
                  throw new Error(data.error || '操作失败');
              }
          } catch (e) {
              console.error(e);
              toast.error(e.message || '操作失败');
          } finally {
              setIsLoading(false);
          }
      }
  };

  // Editing logic removed or simplified as backend doesn't support edit yet
  // Or we can just disable edit button for now
  const handleEdit = (withdrawal) => {
      toast.info('暂不支持修改提现申请，请拒绝后让用户重新提交');
  };

  const getStatusBadge = (status) => {
      switch(status) {
          case 'pending': return <span className="px-2 py-1 rounded-full bg-yellow-500/10 text-yellow-500 text-xs font-bold border border-yellow-500/20 flex items-center gap-1"><Clock size={12}/> 待审核</span>;
          case 'approved': return <span className="px-2 py-1 rounded-full bg-green-500/10 text-green-500 text-xs font-bold border border-green-500/20 flex items-center gap-1"><CheckCircle size={12}/> 已打款</span>;
          case 'success': return <span className="px-2 py-1 rounded-full bg-green-500/10 text-green-500 text-xs font-bold border border-green-500/20 flex items-center gap-1"><CheckCircle size={12}/> 已打款</span>;
          case 'rejected': return <span className="px-2 py-1 rounded-full bg-red-500/10 text-red-500 text-xs font-bold border border-red-500/20 flex items-center gap-1"><XCircle size={12}/> 已拒绝</span>;
          default: return <span className="px-2 py-1 rounded-full bg-gray-500/10 text-gray-500 text-xs font-bold border border-gray-500/20">{status}</span>;
      }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-5 border border-[var(--glass-border-outer)] rounded-2xl relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-sm text-[var(--glass-text-secondary)] font-medium mb-1">待审核金额</p>
            <h3 className="text-2xl font-bold text-[var(--glass-text-primary)] font-mono">
              {withdrawals.filter(w => w.status === 'pending').reduce((sum, w) => sum + parseFloat(w.amount), 0).toFixed(2)}
            </h3>
          </div>
          <div className="absolute right-4 bottom-4 opacity-10"><Clock size={40} /></div>
        </div>
        <div className="glass-panel p-5 border border-[var(--glass-border-outer)] rounded-2xl relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-sm text-[var(--glass-text-secondary)] font-medium mb-1">累计已打款</p>
            <h3 className="text-2xl font-bold text-green-500 font-mono">
              {withdrawals.filter(w => w.status === 'approved' || w.status === 'success').reduce((sum, w) => sum + parseFloat(w.amount), 0).toFixed(2)}
            </h3>
          </div>
          <div className="absolute right-4 bottom-4 opacity-10"><CheckCircle size={40} /></div>
        </div>
        <div className="glass-panel p-5 border border-[var(--glass-border-outer)] rounded-2xl relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-sm text-[var(--glass-text-secondary)] font-medium mb-1">待处理笔数</p>
            <h3 className="text-2xl font-bold text-blue-500 font-mono">
              {withdrawals.filter(w => w.status === 'pending').length}
            </h3>
          </div>
          <div className="absolute right-4 bottom-4 opacity-10"><Wallet size={40} /></div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="glass-panel p-4 border border-[var(--glass-border-outer)] rounded-2xl flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex items-center gap-2">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--glass-text-tertiary)]" size={16} />
                <input 
                    type="text" 
                    placeholder="搜索用户..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-xl text-sm focus:outline-none focus:border-blue-500/50 w-64"
                />
            </div>
            <div className="flex gap-1 p-1 bg-[var(--glass-bg)] rounded-xl border border-[var(--glass-border-outer)]">
                {['all', 'pending', 'success', 'rejected'].map(status => (
                    <button
                        key={status}
                        onClick={() => setFilterStatus(status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            filterStatus === status 
                            ? 'bg-blue-500 text-white shadow-md' 
                            : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--glass-border-outer)]'
                        }`}
                    >
                        {status === 'all' ? '全部' : status === 'pending' ? '待审核' : status === 'success' ? '已打款' : '已拒绝'}
                    </button>
                ))}
            </div>
        </div>
      </div>

      {/* Table */}
      <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead>
                    <tr className="border-b border-[var(--glass-border-outer)] bg-[var(--glass-bg)]/50 text-left text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">
                        <th className="p-4">用户</th>
                        <th className="p-4">类型</th>
                        <th className="p-4">金额 (USDT)</th>
                        <th className="p-4">提现信息</th>
                        <th className="p-4">状态</th>
                        <th className="p-4">时间</th>
                        <th className="p-4 text-right">操作</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[var(--glass-border-outer)]">
                    {filteredWithdrawals.length === 0 ? (
                        <tr>
                            <td colSpan="7" className="p-8 text-center text-[var(--glass-text-tertiary)]">暂无数据</td>
                        </tr>
                    ) : (
                        filteredWithdrawals.map(w => (
                            <tr key={w.id} className="hover:bg-[var(--glass-border-outer)]/30 transition-colors">
                                <td className="p-4">
                                    <div className="flex flex-col">
                                        <span className="font-bold text-[var(--glass-text-primary)]">{w.User ? w.User.username : `User ${w.userId}`}</span>
                                        <span className="text-xs text-[var(--glass-text-tertiary)]">ID: {w.userId}</span>
                                    </div>
                                </td>
                                <td className="p-4">
                                    <span className="px-2 py-0.5 rounded text-xs font-bold border bg-blue-500/10 text-blue-500 border-blue-500/20">
                                        代理提现
                                    </span>
                                </td>
                                <td className="p-4">
                                    <span className="font-mono font-bold text-lg text-[var(--glass-text-primary)]">
                                        {parseFloat(w.amount).toFixed(2)}
                                    </span>
                                </td>
                                <td className="p-4">
                                    <div className="flex flex-col gap-1 max-w-[200px]">
                                        <div className="flex items-center gap-1 text-xs text-[var(--glass-text-secondary)]">
                                            <span className="font-bold">{w.network || 'TRC20'}</span>
                                        </div>
                                        {w.address && (
                                            <div className="text-xs break-all font-mono bg-[var(--glass-bg)] p-1.5 rounded border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)]">
                                                {w.address}
                                            </div>
                                        )}
                                    </div>
                                </td>
                                <td className="p-4">
                                    {getStatusBadge(w.status)}
                                    {w.status === 'rejected' && w.remark && (
                                        <div className="text-xs text-red-400 mt-1 max-w-[150px] truncate" title={w.remark}>
                                            原因: {w.remark}
                                        </div>
                                    )}
                                </td>
                                <td className="p-4">
                                    <div className="text-xs text-[var(--glass-text-secondary)]">
                                        {new Date(w.createdAt).toLocaleString()}
                                    </div>
                                </td>
                                <td className="p-4 text-right">
                                    {w.status === 'pending' && (
                                        <div className="flex justify-end gap-2">
                                            <button 
                                                onClick={() => handleApprove(w)}
                                                className="p-1.5 bg-green-500/10 hover:bg-green-500/20 text-green-500 rounded-lg transition-colors border border-green-500/20"
                                                title="通过"
                                            >
                                                <CheckCircle size={16} />
                                            </button>
                                            <button 
                                                onClick={() => handleReject(w)}
                                                className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg transition-colors border border-red-500/20"
                                                title="拒绝"
                                            >
                                                <XCircle size={16} />
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default WithdrawalManagementTab;