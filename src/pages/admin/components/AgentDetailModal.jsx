import React, { useState, useMemo } from 'react';
import { 
    X, User, DollarSign, Users as UsersIcon, ShoppingBag, ChevronRight, 
    Search, Calendar, Award, LayoutDashboard, Shield, UserX, Wallet2, 
    TrendingUp, CheckCircle, Crown, Lock as LockIcon 
} from 'lucide-react';
import { formatDate, getAvatarUrl } from '../../../utils/adminUtils';
import VipBadge from '../../../components/VipBadge';

const AgentDetailModal = ({ agent, onClose, usersDb, ordersDb, onToggleStatus, onRevokeAgent, onUpdateCommissionRate }) => {
    const [activeTab, setActiveTab] = useState('overview'); // overview, subordinates, orders
    const [isEditingRate, setIsEditingRate] = useState(false);
    const [editRateValue, setEditRateValue] = useState(agent.commissionRate || 30);

    // Derived Data
    const subordinates = useMemo(() => {
        return usersDb.filter(u => u.referrerId === agent.id || u.invitationCode === agent.referralCode);
    }, [usersDb, agent]);

    const subordinateIds = useMemo(() => new Set(subordinates.map(u => u.id)), [subordinates]);

    const agentOrders = useMemo(() => {
        return ordersDb.filter(o => subordinateIds.has(o.userId));
    }, [ordersDb, subordinateIds]);

    const stats = useMemo(() => {
        const rate = (agent.commissionRate || 30) / 100;
        
        const totalSales = agentOrders
            .filter(o => o.status === 'success')
            .reduce((sum, o) => sum + parseFloat(o.amount || 0), 0);
            
        const totalCommission = agentOrders
            .filter(o => o.status === 'success')
            .reduce((sum, o) => sum + (parseFloat(o.amount || 0) * rate), 0);

        return {
            totalSales,
            totalCommission,
            subordinateCount: subordinates.length,
            orderCount: agentOrders.length
        };
    }, [agentOrders, subordinates, agent.commissionRate]);

    const handleSaveRate = () => {
        if (onUpdateCommissionRate) {
            onUpdateCommissionRate(agent.id, editRateValue);
            setIsEditingRate(false);
        }
    };

    const tabs = [
        { id: 'overview', label: '概览数据', icon: LayoutDashboard },
        { id: 'subordinates', label: `下级客户 (${stats.subordinateCount})`, icon: UsersIcon },
        { id: 'orders', label: `业绩订单 (${stats.orderCount})`, icon: ShoppingBag },
    ];

    if (!agent) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
                onClose();
            }
        }}>
            <div className="w-full max-w-4xl glass rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[85vh] relative animate-scale-in" onClick={(e) => e.stopPropagation()}>
                
                {/* Profile Header */}
                <div className="relative shrink-0">
                    {/* Cover Image */}
                    <div className="h-32 bg-gradient-to-r from-blue-100 to-indigo-100 relative overflow-hidden">
                        <div className="absolute inset-0 bg-white/30 backdrop-blur-xl"></div>
                        
                        {/* Top Actions */}
                        <div className="absolute top-4 right-4 flex items-center gap-2">
                            {onToggleStatus && (
                                <button 
                                    onClick={() => onToggleStatus(agent.id, agent.status)}
                                    className={`px-3 py-2 rounded-lg backdrop-blur-sm transition-colors border flex items-center gap-1.5 ${
                                        agent.status === 'banned' 
                                        ? 'bg-green-500/10 hover:bg-green-500/20 text-green-500 border-green-500/10' 
                                        : 'bg-red-500/10 hover:bg-red-500/20 text-red-500 border-red-500/10'
                                    }`}
                                    title={agent.status === 'banned' ? '解封代理商' : '封禁代理商'}
                                >
                                    <Shield size={16} />
                                    <span className="text-xs font-bold">{agent.status === 'banned' ? '解封' : '封禁'}</span>
                                </button>
                            )}
                            
                            {onRevokeAgent && (
                                <button 
                                    onClick={() => onRevokeAgent(agent.id)}
                                    className="px-3 py-2 bg-orange-500/10 hover:bg-orange-500/20 text-orange-500 rounded-lg backdrop-blur-sm transition-colors border border-orange-500/10 flex items-center gap-1.5"
                                    title="取消代理资格"
                                >
                                    <UserX size={16} />
                                    <span className="text-xs font-bold">取消资格</span>
                                </button>
                            )}

                            <div className="w-px h-6 bg-white/20 mx-1"></div>
                            <button 
                                onClick={onClose}
                                className="p-2 glass-btn rounded-lg hover:bg-white/40 transition-all"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Profile Info */}
                    <div className="px-8 pb-4 flex items-end -mt-12 relative z-10">
                        <div className="relative mr-6">
                            <div className="w-24 h-24 rounded-2xl glass p-1 shadow-xl">
                                <img src={getAvatarUrl(agent.avatar, agent.username)} className="w-full h-full rounded-xl object-cover bg-gray-100" alt="" />
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 border-4 border-white rounded-full bg-blue-500 flex items-center justify-center">
                                <Award size={10} className="text-white fill-current" />
                            </div>
                        </div>
                        
                        <div className="flex-1 pb-1">
                            <div className="flex items-center gap-3 mb-1">
                                <h2 className="text-2xl font-bold text-[var(--glass-text-primary)]">{agent.username}</h2>
                                <div className="flex gap-1">
                                    <span className="text-xs px-2.5 py-1 rounded-full border uppercase tracking-wider font-bold bg-blue-100 text-blue-600 border-blue-200">
                                        代理商
                                    </span>
                                    <VipBadge level={agent.vipLevel || 'normal'} />
                                </div>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-[var(--glass-text-secondary)] font-mono">
                                <span className="flex items-center gap-1.5">
                                    <span className="text-[var(--glass-text-tertiary)]">ID:</span> {agent.id}
                                </span>
                                <span className="w-1 h-1 rounded-full bg-[var(--glass-text-tertiary)]"></span>
                                <span className="flex items-center gap-1.5">
                                    <span className="text-[var(--glass-text-tertiary)]">邀请码:</span> <span className="text-[var(--glass-accent)]">{agent.referralCode}</span>
                                </span>
                                <span className="w-1 h-1 rounded-full bg-[var(--glass-text-tertiary)]"></span>
                                <span className="flex items-center gap-1.5">
                                    <span className="text-[var(--glass-text-tertiary)]">加入时间:</span> {new Date(agent.createdAt).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="px-8 border-b border-[var(--glass-border-outer)] flex gap-6 overflow-x-auto no-scrollbar">
                        {tabs.map(tab => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-2 pb-3 pt-2 text-sm font-medium transition-all relative ${
                                        isActive ? 'text-[var(--glass-accent)]' : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]'
                                    }`}
                                >
                                    <Icon size={16} className={isActive ? 'text-[var(--glass-accent)]' : ''} />
                                    {tab.label}
                                    {isActive && (
                                        <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[var(--glass-accent)] rounded-t-full"></div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-white">
                    {activeTab === 'overview' && (
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            {/* Stats Cards */}
                            <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                                            <Award size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">返利比例</span>
                                    </div>
                                    
                                    <div className="z-10 flex items-end gap-2">
                                        {isEditingRate ? (
                                            <div className="flex items-center gap-1">
                                                <input 
                                                    type="number" 
                                                    min="0" 
                                                    max="100" 
                                                    value={editRateValue} 
                                                    onChange={(e) => setEditRateValue(e.target.value)}
                                                    className="w-14 px-1 py-0.5 text-lg font-bold border rounded bg-white/50"
                                                    autoFocus
                                                />
                                                <span className="text-sm font-bold">%</span>
                                                <button onClick={handleSaveRate} className="p-1 bg-green-500 text-white rounded hover:bg-green-600"><CheckCircle size={14} /></button>
                                                <button onClick={() => setIsEditingRate(false)} className="p-1 bg-gray-200 text-gray-600 rounded hover:bg-gray-300"><X size={14} /></button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 group/edit">
                                                <span className="text-2xl font-bold font-mono text-amber-500">
                                                    {agent.commissionRate || 30}%
                                                </span>
                                                {onUpdateCommissionRate && (
                                                    <button 
                                                        onClick={() => { setIsEditingRate(true); setEditRateValue(agent.commissionRate || 30); }}
                                                        className="opacity-0 group-hover/edit:opacity-100 transition-opacity text-xs bg-amber-100 text-amber-600 px-2 py-0.5 rounded border border-amber-200"
                                                    >
                                                        修改
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <Award size={80} />
                                    </div>
                                </div>

                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                                            <Wallet2 size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">累计业绩</span>
                                    </div>
                                    <div className="text-2xl font-bold font-mono z-10 text-blue-500">
                                        {stats.totalSales.toFixed(2)} <span className="text-xs font-normal text-blue-500/60">USDT</span>
                                    </div>
                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <Wallet2 size={80} />
                                    </div>
                                </div>

                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500">
                                            <TrendingUp size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">累计佣金(估)</span>
                                    </div>
                                    <div className="text-2xl font-bold font-mono z-10 text-green-500">
                                        {stats.totalCommission.toFixed(2)} <span className="text-xs font-normal text-green-500/60">USDT</span>
                                    </div>
                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <TrendingUp size={80} />
                                    </div>
                                </div>

                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                                            <UsersIcon size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">下级人数</span>
                                    </div>
                                    <div className="text-2xl font-bold font-mono z-10 text-[var(--glass-text-primary)]">
                                        {stats.subordinateCount} <span className="text-xs font-normal text-[var(--glass-text-tertiary)]">人</span>
                                    </div>
                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <UsersIcon size={80} />
                                    </div>
                                </div>

                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                                            <ShoppingBag size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">贡献订单</span>
                                    </div>
                                    <div className="text-2xl font-bold font-mono z-10 text-[var(--glass-text-primary)]">
                                        {stats.orderCount} <span className="text-xs font-normal text-[var(--glass-text-tertiary)]">笔</span>
                                    </div>
                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <ShoppingBag size={80} />
                                    </div>
                                </div>
                            </div>

                            {/* Recent Activity / Subordinates Preview */}
                            <div className="md:col-span-4 space-y-6">
                                <div className="glass-panel p-6">
                                    <div className="flex justify-between items-center mb-4">
                                        <h4 className="text-[var(--glass-text-primary)] font-bold flex items-center gap-2 text-sm">
                                            <div className="w-1 h-4 bg-[var(--glass-accent)] rounded-full"></div>
                                            最近加入下级
                                        </h4>
                                        <button onClick={() => setActiveTab('subordinates')} className="text-xs text-blue-500 hover:text-blue-400 font-bold flex items-center gap-1 transition-colors">
                                            查看全部 <ChevronRight size={12} />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {subordinates.slice(0, 6).map(u => (
                                            <div key={u.id} className="glass-card p-4 flex items-center gap-4 hover:border-[var(--glass-accent)] transition-all group">
                                                <img src={getAvatarUrl(u.avatar, u.username)} className="w-10 h-10 rounded-full border border-white/10 group-hover:border-[var(--glass-accent)] transition-colors" alt="" />
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-[var(--glass-text-primary)] truncate">{u.username}</div>
                                                    <div className="text-xs text-[var(--glass-text-secondary)]">注册: {new Date(u.createdAt).toLocaleDateString()}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[10px] text-[var(--glass-text-tertiary)]">消费总额</div>
                                                    <div className="text-sm font-mono text-blue-500 font-bold">{(u.totalRecharge || 0).toFixed(2)}</div>
                                                </div>
                                            </div>
                                        ))}
                                        {subordinates.length === 0 && (
                                            <div className="col-span-2 text-center py-12 text-[var(--glass-text-tertiary)] border border-dashed border-[var(--glass-border-outer)] rounded-2xl bg-black/5">
                                                暂无下级用户
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'subordinates' && (
                        <div className="glass-table-container">
                            <table className="glass-table">
                                <thead>
                                    <tr>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">用户</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">ID</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">注册时间</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">消费总额</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">当前余额</th>
                                        <th className="text-right font-bold text-[var(--glass-text-secondary)]">状态</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {subordinates.map(u => (
                                        <tr key={u.id}>
                                            <td className="font-medium text-[var(--glass-text-primary)]">
                                                <div className="flex items-center gap-2">
                                                    <img src={getAvatarUrl(u.avatar, u.username)} className="w-8 h-8 rounded-full border border-[var(--glass-border-outer)]" alt="" />
                                                    {u.username}
                                                </div>
                                            </td>
                                            <td className="font-mono text-sm text-[var(--glass-text-tertiary)]">{u.id}</td>
                                            <td className="font-mono text-sm text-[var(--glass-text-secondary)]">{formatDate(u.createdAt)}</td>
                                            <td className="font-mono font-bold text-blue-500">{(parseFloat(u.totalRecharge) || 0).toFixed(2)}</td>
                                            <td className="font-mono text-[var(--glass-text-primary)]">{(parseFloat(u.balance) || 0).toFixed(2)}</td>
                                            <td className="text-right">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${u.status === 'banned' ? 'bg-red-500/20 text-red-500' : 'bg-green-500/20 text-green-500'}`}>
                                                    {u.status === 'banned' ? '封禁' : '正常'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {subordinates.length === 0 && (
                                        <tr><td colSpan="6" className="p-12 text-center text-[var(--glass-text-tertiary)]">暂无下级用户</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === 'orders' && (
                        <div className="glass-table-container">
                            <table className="glass-table">
                                <thead>
                                    <tr>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">订单号</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">下单用户</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">商品</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">金额</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">时间</th>
                                        <th className="text-right font-bold text-[var(--glass-text-secondary)]">状态</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {agentOrders.map(o => (
                                        <tr key={o.id}>
                                            <td className="font-mono text-sm text-[var(--glass-text-tertiary)]">{o.id}</td>
                                            <td className="font-medium text-[var(--glass-text-primary)]">{o.username}</td>
                                            <td className="text-[var(--glass-text-secondary)] truncate max-w-[200px]" title={o.productName}>{o.productName}</td>
                                            <td className="font-mono font-bold text-[var(--glass-text-primary)]">{(parseFloat(o.amount || o.price) || 0).toFixed(2)}</td>
                                            <td className="font-mono text-sm text-[var(--glass-text-secondary)]">{formatDate(o.createdAt)}</td>
                                            <td className="text-right">
                                                <span className={`px-2 py-1 rounded text-xs font-bold ${
                                                    o.status === 'success' ? 'bg-green-500/20 text-green-500' : 
                                                    o.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' : 'bg-red-500/20 text-red-500'
                                                }`}>
                                                    {o.status === 'success' ? '成功' : o.status === 'pending' ? '待处理' : '失败'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {agentOrders.length === 0 && (
                                        <tr><td colSpan="6" className="p-12 text-center text-[var(--glass-text-tertiary)]">暂无业绩订单</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AgentDetailModal;