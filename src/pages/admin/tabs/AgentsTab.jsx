import React, { useState, useMemo } from 'react';
import { 
    Search, SlidersHorizontal, ChevronDown, CheckCircle, Trash2, Check, 
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
    User, Lock as LockIcon, MoreHorizontal, Eye, Shield, Award, Wallet, Users, UserX
} from 'lucide-react';
import { useUI } from '../../../context/UIContext';
import CustomSelect from '../components/CustomSelect';
import AgentDetailModal from '../components/AgentDetailModal';
import { formatDate, getAvatarUrl } from '../../../utils/adminUtils';

const AgentsTab = ({ usersDb, setUsersDb, ordersDb }) => {
    const { toast, showConfirm } = useUI();
    
    // Local State
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedAgentIds, setSelectedAgentIds] = useState(new Set());
    const [viewingAgent, setViewingAgent] = useState(null);
    const [showFilterMenu, setShowFilterMenu] = useState(false);
    
    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    // --- Helpers ---
    const getAgentStats = (agent) => {
        const agentId = agent.id;
        const referralCode = agent.referralCode;
        const rate = (agent.commissionRate || 30) / 100;

        // Find subordinates
        const subordinates = usersDb.filter(u => u.referrerId === agentId || u.invitationCode === referralCode);
        const subordinateIds = new Set(subordinates.map(u => u.id));
        
        // Find orders from subordinates
        const agentOrders = ordersDb.filter(o => subordinateIds.has(o.userId) && o.status === 'success');
        
        // Calculate totals
        const totalSales = agentOrders.reduce((sum, o) => sum + parseFloat(o.amount || 0), 0);
        const totalCommission = totalSales * rate; 

        return {
            subordinateCount: subordinates.length,
            totalSales,
            totalCommission
        };
    };

    // --- Handlers ---
    const handleSelectAll = (e, filteredAgents) => {
        if (e.target.checked) {
            setSelectedAgentIds(new Set(filteredAgents.map(u => u.id)));
        } else {
            setSelectedAgentIds(new Set());
        }
    };

    const handleSelectAgent = (id) => {
        const newSelected = new Set(selectedAgentIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedAgentIds(newSelected);
    };

    const handleToggleStatus = (id, currentStatus) => {
        const newStatus = currentStatus === 'active' ? 'banned' : 'active';
        showConfirm(
            newStatus === 'banned' ? '封禁代理商' : '解封代理商',
            `确定要${newStatus === 'banned' ? '封禁' : '解封'}该代理商吗？${newStatus === 'banned' ? '封禁后该代理商将无法登录后台。' : ''}`,
            async () => {
                try {
                    const res = await fetch(`/api/users/${id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status: newStatus })
                    });

                    if (res.ok) {
                        const newUsersDb = usersDb.map(u => u.id === id ? { ...u, status: newStatus } : u);
                        setUsersDb(newUsersDb);
                        toast.success(newStatus === 'active' ? '代理商已解封' : '代理商已封禁');
                    } else {
                        throw new Error('Failed to update status');
                    }
                } catch (e) {
                    console.error("Failed to update status", e);
                    toast.error('操作失败');
                }
            }
        );
    };

    const handleRevokeAgent = (id) => {
        showConfirm('取消代理资格', '确定要取消该用户的代理商资格吗？该用户将变为普通用户。', async () => {
            try {
                const res = await fetch(`/api/users/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ role: 'user', agentExpiry: null })
                });

                if (res.ok) {
                    const newUsersDb = usersDb.map(u => u.id === id ? { ...u, role: 'user', agentExpiry: null } : u);
                    setUsersDb(newUsersDb);
                    toast.success('已取消代理资格');
                } else {
                    throw new Error('Failed to revoke agent');
                }
            } catch (e) {
                console.error("Failed to revoke agent", e);
                toast.error('操作失败');
            }
        });
    };

    const handleUpdateCommissionRate = async (id, newRate) => {
        try {
            // API Call
            const res = await fetch(`/api/users/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ commissionRate: parseFloat(newRate) })
            });

            if (res.ok) {
                // Optimistic update
                const newUsersDb = usersDb.map(u => u.id === id ? { ...u, commissionRate: parseFloat(newRate) } : u);
                setUsersDb(newUsersDb);
                
                toast.success('返利比例已更新');
                
                // Update viewing agent if open
                if (viewingAgent && viewingAgent.id === id) {
                    setViewingAgent({ ...viewingAgent, commissionRate: parseFloat(newRate) });
                }
            } else {
                throw new Error('Failed to update commission rate');
            }
        } catch (e) {
            console.error("Failed to update commission rate", e);
            toast.error('更新失败');
        }
    };

    // --- Render Logic ---
    const agents = useMemo(() => usersDb.filter(u => u.role === 'agent' || (u.role === 'admin' && u.isAgent)), [usersDb]);

    const filteredAgents = useMemo(() => agents.filter(u => 
        (statusFilter === 'all' || u.status === statusFilter) &&
        (u.username.toLowerCase().includes(searchTerm.toLowerCase()) || u.id.toString().includes(searchTerm))
    ), [agents, statusFilter, searchTerm]);

    // Pagination
    const totalPages = Math.ceil(filteredAgents.length / pageSize) || 1;
    const paginatedAgents = filteredAgents.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    // Reset page when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter, pageSize]);

    return (
        <div className="space-y-6 animate-fade-in relative" onClick={() => setShowFilterMenu(false)}>
            <div>
                <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">代理商管理</h2>
                <p className="text-[var(--glass-text-secondary)] mt-1">查看代理商业绩、管理下级与佣金情况</p>
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-4" onClick={() => setShowFilterMenu(false)}>
                <div className="p-1.5 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-full flex items-center shadow-sm gap-2">
                    <div className="relative w-64 ml-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--glass-text-tertiary)] pointer-events-none" size={16} />
                        <input 
                            type="text" 
                            placeholder="搜索代理商..." 
                            className="w-full bg-transparent border-none h-9 pl-9 pr-4 text-sm focus:ring-0 focus:outline-none placeholder-[var(--glass-text-tertiary)] text-[var(--glass-text-primary)]"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="h-6 w-px bg-[var(--glass-border-outer)] mx-1"></div>

                    <div className="relative mr-1">
                        <button 
                            onClick={(e) => { e.stopPropagation(); setShowFilterMenu(!showFilterMenu); }}
                            className={`flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-bold transition-all ${showFilterMenu ? 'text-blue-500 bg-blue-50' : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--glass-border-outer)]/50'}`}
                        >
                            <SlidersHorizontal size={16} strokeWidth={2.5} /> <span className="hidden sm:inline">筛选</span>
                        </button>
                        
                        {/* Filter Menu Dropdown */}
                        {showFilterMenu && (
                            <div 
                                onClick={(e) => e.stopPropagation()} 
                                className="absolute top-full right-0 mt-4 w-56 glass-panel border border-[var(--glass-border-outer)] rounded-xl shadow-[var(--glass-shadow-lg)] z-50 py-1 animate-fade-in-up overflow-visible bg-white dark:bg-[#1e1e24]"
                            >
                                <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--glass-border-outer)] mb-1">
                                    <span className="text-sm font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">筛选条件</span>
                                    <button onClick={() => {
                                        setStatusFilter('all');
                                        setSearchTerm('');
                                        setShowFilterMenu(false);
                                    }} className="text-sm font-medium text-blue-500 hover:text-blue-400 transition-colors">重置</button>
                                </div>
                                
                                <div className="space-y-1 p-1">
                                    <div className="px-2 py-1">
                                        <label className="block text-xs font-bold text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wide">状态</label>
                                        <div className="relative z-20">
                                            <CustomSelect 
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                                options={[
                                                    { value: 'all', label: '全部状态' },
                                                    { value: 'active', label: '正常' },
                                                    { value: 'banned', label: '封禁' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-visible">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] font-bold border-b border-[var(--glass-border-outer)]">
                            <tr>
                                <th className="p-3 w-10">
                                    <div className="relative flex items-center justify-center">
                                        <input 
                                            type="checkbox" 
                                            className="peer appearance-none w-4 h-4 border border-[var(--glass-border-outer)] rounded bg-[var(--glass-bg)] checked:bg-blue-500 checked:border-blue-500 transition-all cursor-pointer"
                                            onChange={(e) => handleSelectAll(e, filteredAgents)}
                                            checked={selectedAgentIds.size > 0 && selectedAgentIds.size === filteredAgents.length}
                                        />
                                        <Check size={10} className="absolute text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={4} />
                                    </div>
                                </th>
                                <th className="p-3">代理商信息</th>
                                <th className="p-3">邀请码</th>
                                <th className="p-3">下级人数</th>
                                <th className="p-3">累计业绩</th>
                                <th className="p-3">累计佣金(估)</th>
                                <th className="p-3">余额</th>
                                <th className="p-3">状态</th>
                                <th className="p-3 text-right">操作</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--glass-border-outer)]">
                            {paginatedAgents.map((agent) => {
                                const stats = getAgentStats(agent);
                                return (
                                    <tr key={agent.id} className={`hover:bg-[var(--glass-border-outer)] transition-colors group ${selectedAgentIds.has(agent.id) ? 'bg-blue-500/5' : ''}`}>
                                        <td className="p-3">
                                            <div className="relative flex items-center justify-center">
                                                <input 
                                                    type="checkbox" 
                                                    className="peer appearance-none w-4 h-4 border border-[var(--glass-border-outer)] rounded bg-[var(--glass-bg)] checked:bg-blue-500 checked:border-blue-500 transition-all cursor-pointer"
                                                    checked={selectedAgentIds.has(agent.id)}
                                                    onChange={() => handleSelectAgent(agent.id)}
                                                />
                                                <Check size={10} className="absolute text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={4} />
                                            </div>
                                        </td>
                                        <td className="p-3">
                                            <div className="flex items-center gap-3">
                                                <img src={getAvatarUrl(agent.avatar, agent.username)} className="w-10 h-10 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)]" alt="" />
                                                <div>
                                                    <div className="font-bold text-[var(--glass-text-primary)]">{agent.username}</div>
                                                    <div className="text-xs text-[var(--glass-text-tertiary)] font-mono">ID: {agent.id}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-3 font-mono font-bold text-blue-500">{agent.referralCode}</td>
                                        <td className="p-3">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-bold text-xs">
                                                <Users size={12} /> {stats.subordinateCount}
                                            </span>
                                        </td>
                                        <td className="p-3 font-mono font-bold">{stats.totalSales.toFixed(2)}</td>
                                        <td className="p-3 font-mono font-bold text-green-600">{stats.totalCommission.toFixed(2)}</td>
                                        <td className="p-3 font-mono">{(parseFloat(agent.balance) || 0).toFixed(2)}</td>
                                        <td className="p-3">
                                            <span className={`px-2 py-0.5 rounded text-xs font-bold border ${agent.status === 'banned' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-green-500/10 text-green-500 border-green-500/20'}`}>
                                                {agent.status === 'banned' ? '封禁' : '正常'}
                                            </span>
                                        </td>
                                        <td className="p-3 text-right">
                                            <button 
                                                onClick={() => setViewingAgent(agent)}
                                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors shadow-lg shadow-blue-500/20"
                                            >
                                                操作
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {paginatedAgents.length === 0 && (
                                <tr>
                                    <td colSpan="9" className="p-8 text-center text-[var(--glass-text-tertiary)]">
                                        暂无代理商数据
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                <div className="flex flex-col sm:flex-row justify-end items-center gap-8 mt-6 px-4 pr-24 pb-4 relative z-50">
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-[var(--glass-text-secondary)] whitespace-nowrap">每页显示</span>
                        <div className="w-20">
                            <CustomSelect 
                                value={pageSize}
                                onChange={(e) => {
                                    setPageSize(Number(e.target.value));
                                    setCurrentPage(1);
                                }}
                                options={[
                                    { value: 20, label: '20' },
                                    { value: 50, label: '50' },
                                    { value: 100, label: '100' }
                                ]}
                                size="compact"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-[var(--glass-text-secondary)]">
                        <span>第</span>
                        <input
                            type="text"
                            value={currentPage}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') {
                                    setCurrentPage('');
                                    return;
                                }
                                const num = Number(val);
                                if (!isNaN(num)) {
                                    const maxPage = totalPages;
                                    if (num > maxPage) {
                                        setCurrentPage(maxPage);
                                    } else {
                                        setCurrentPage(num);
                                    }
                                }
                            }}
                            onBlur={() => {
                                if (currentPage === '' || currentPage === 0) {
                                    setCurrentPage(1);
                                }
                            }}
                            className="h-9 w-9 text-center bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg font-bold text-[var(--glass-text-primary)] shadow-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all select-all cursor-text"
                        />
                        <span>页，共 {totalPages} 页</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => setCurrentPage(1)}
                            disabled={currentPage === 1}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="首页"
                        >
                            <ChevronsLeft size={16} />
                        </button>
                        <button 
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="上一页"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button 
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            disabled={currentPage === totalPages || totalPages === 0}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="下一页"
                        >
                            <ChevronRight size={16} />
                        </button>
                        <button 
                            onClick={() => setCurrentPage(totalPages)}
                            disabled={currentPage === totalPages || totalPages === 0}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="末页"
                        >
                            <ChevronsRight size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Detail Modal */}
            {viewingAgent && (
                <AgentDetailModal 
                    agent={viewingAgent} 
                    onClose={() => setViewingAgent(null)} 
                    usersDb={usersDb}
                    ordersDb={ordersDb}
                    onToggleStatus={handleToggleStatus}
                    onRevokeAgent={handleRevokeAgent}
                    onUpdateCommissionRate={handleUpdateCommissionRate}
                />
            )}
        </div>
    );
};

export default AgentsTab;
