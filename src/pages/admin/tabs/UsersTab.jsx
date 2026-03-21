import React, { useState } from 'react';
import { 
    Plus, Zap, Search, SlidersHorizontal, ChevronDown, Wallet2, Lock as LockIcon, 
    CheckCircle, Trash2, Check, Gem, Crown, User, Ticket,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
    Loader2, XCircle
} from 'lucide-react';
import { useUI } from '../../../context/UIContext';
import CustomSelect from '../components/CustomSelect';
import { formatDate, getMockLocation, isUserOnline, formatAmount, getAvatarUrl } from '../../../utils/adminUtils';

const UsersTab = ({ usersDb, setUsersDb, setViewingUser, defaultReferrerId, isAgent = false }) => {
    const { toast } = useUI();
    
    const [searchTerm, setSearchTerm] = useState('');
    const [userFilters, setUserFilters] = useState({ role: 'all', vipLevel: 'all', status: 'all' });
    const [selectedUserIds, setSelectedUserIds] = useState(new Set());
    const [showFilterMenu, setShowFilterMenu] = useState(false);
    const [showActionMenu, setShowActionMenu] = useState(false);
    
    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    // Modals State
    const [showCreateUserModal, setShowCreateUserModal] = useState(false);
    const [showBalanceModal, setShowBalanceModal] = useState(false);
    const [newUserData, setNewUserData] = useState({ username: '', password: '', invitationCode: '' });
    const [balanceChangeAmount, setBalanceChangeAmount] = useState('');

    // --- Referrer Search State ---
    const [referrerSearchTerm, setReferrerSearchTerm] = useState('');
    const [isSearchingReferrer, setIsSearchingReferrer] = useState(false);
    const [referrerSearchResult, setReferrerSearchResult] = useState(null);
    const [referrerSearchError, setReferrerSearchError] = useState('');

    // --- Referrer Search Logic ---
    React.useEffect(() => {
        if (!referrerSearchTerm) {
            setReferrerSearchResult(null);
            setReferrerSearchError('');
            setIsSearchingReferrer(false);
            return;
        }

        setIsSearchingReferrer(true);
        setReferrerSearchError('');
        setReferrerSearchResult(null);

        const timer = setTimeout(() => {
            const term = referrerSearchTerm.trim().toLowerCase();
            if (!term) {
                setIsSearchingReferrer(false);
                return;
            }

            // Search Logic: Exact ID match > Exact Username match > Fuzzy Username match
            let found = usersDb.find(u => u.id.toString() === term);
            
            if (!found) {
                found = usersDb.find(u => u.username.toLowerCase() === term);
            }

            if (!found) {
                // Fuzzy search - prioritize startsWith for better relevance
                found = usersDb.find(u => u.username.toLowerCase().startsWith(term));
            }
            
            if (!found) {
                 found = usersDb.find(u => u.username.toLowerCase().includes(term));
            }

            if (found) {
                setReferrerSearchResult(found);
                setNewUserData(prev => ({ ...prev, invitationCode: found.referralCode }));
                setReferrerSearchError('');
            } else {
                setReferrerSearchResult(null);
                setReferrerSearchError('未找到匹配的用户');
                // Optional: Clear invitation code if search fails to avoid confusion
                setNewUserData(prev => ({ ...prev, invitationCode: '' }));
            }
            setIsSearchingReferrer(false);
        }, 500); // Debounce 500ms

        return () => clearTimeout(timer);
    }, [referrerSearchTerm, usersDb]);

    // --- Handlers ---

    const handleSelectAll = (e, filteredUsers) => {
        if (e.target.checked) {
            setSelectedUserIds(new Set(filteredUsers.map(u => u.id)));
        } else {
            setSelectedUserIds(new Set());
        }
    };

    const handleSelectUser = (id) => {
        const newSelected = new Set(selectedUserIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedUserIds(newSelected);
    };

    const handleBatchDelete = async () => {
        if (selectedUserIds.size === 0) return toast.warning('请先选择用户');
        // window.confirm 在某些环境下会被阻止，直接执行删除

        try {
            const ids = Array.from(selectedUserIds);
            // Parallel delete (better would be batch API)
            await Promise.all(ids.map(id => 
                fetch(`/api/users/${id}`, { method: 'DELETE' })
            ));

            const newUsersDb = usersDb.filter(u => !selectedUserIds.has(u.id));
            setUsersDb(newUsersDb);
            setSelectedUserIds(new Set());
            setShowActionMenu(false);
            toast.success('批量删除成功');
            window.location.reload();
        } catch (error) {
            console.error(error);
            toast.error('部分用户删除失败');
        }
    };

    const handleBatchStatusChange = async (status) => {
        if (selectedUserIds.size === 0) return toast.warning('请先选择用户');
        
        try {
            const ids = Array.from(selectedUserIds);
            await Promise.all(ids.map(id => {
                const user = usersDb.find(u => u.id === id);
                if (user && user.role !== 'admin') {
                    return fetch(`/api/users/${id}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status })
                    });
                }
                return Promise.resolve();
            }));

            const newUsersDb = usersDb.map(u => {
                if (selectedUserIds.has(u.id) && u.role !== 'admin') {
                    return { ...u, status };
                }
                return u;
            });
            setUsersDb(newUsersDb);
            setSelectedUserIds(new Set());
            setShowActionMenu(false);
            toast.success(status === 'banned' ? '批量封禁成功' : '批量解封成功');
        } catch (error) {
            console.error(error);
            toast.error('操作失败');
        }
    };

    // Helper to get token
    const getToken = () => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; site_admin_token=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    };

    const handleBatchBalanceChange = async () => {
        if (selectedUserIds.size === 0) return toast.warning('请先选择用户');
        if (!balanceChangeAmount || isNaN(balanceChangeAmount)) return toast.warning('请输入有效金额');

        const amount = parseFloat(balanceChangeAmount);
        const token = getToken();
        if (!token) return toast.error('未授权，请重新登录');

        try {
            const ids = Array.from(selectedUserIds);
            await Promise.all(ids.map(id => {
                const user = usersDb.find(u => u.id === id);
                if (user) {
                    const newBalance = Math.max(0, (parseFloat(user.balance) || 0) + amount);
                    return fetch(`/api/users/${id}`, {
                        method: 'PUT',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({ balance: newBalance })
                    });
                }
                return Promise.resolve();
            }));

            const newUsersDb = usersDb.map(u => {
                if (selectedUserIds.has(u.id)) {
                    const newBalance = Math.max(0, (parseFloat(u.balance) || 0) + amount);
                    return { ...u, balance: newBalance };
                }
                return u;
            });
            
            setUsersDb(newUsersDb);
            setShowBalanceModal(false);
            setBalanceChangeAmount('');
            setSelectedUserIds(new Set());
            toast.success('批量修改余额成功');
        } catch (error) {
            console.error(error);
            toast.error('操作失败');
        }
    };

    const handleToggleUserStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'active' ? 'banned' : 'active';
        const token = getToken();
        if (!token) return toast.error('未授权');

        try {
            const res = await fetch(`/api/users/${id}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: newStatus })
            });
            if (res.ok) {
                const newUsersDb = usersDb.map(u => u.id === id ? { ...u, status: newStatus } : u);
                setUsersDb(newUsersDb);
                toast.success(newStatus === 'active' ? '用户已解封' : '用户已封禁');
            } else {
                toast.error('操作失败');
            }
        } catch (error) {
            toast.error('网络错误');
        }
    };

    const handleSingleDelete = async (id) => {
        if (!window.confirm('确定删除该用户吗？此操作无法撤销。')) return;
        
        const token = getToken();
        if (!token) return toast.error('未授权');

        try {
            const res = await fetch(`/api/users/${id}`, { 
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const newUsersDb = usersDb.filter(u => u.id !== id);
                setUsersDb(newUsersDb);
                toast.success('删除用户成功');
            } else {
                const data = await res.json();
                toast.error(data.error || '删除失败');
            }
        } catch (error) {
            toast.error('网络错误');
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        if (!newUserData.username || !newUserData.password) {
            toast.error('用户名和密码不能为空');
            return;
        }
        
        const token = getToken();
        if (!token) return toast.error('未授权');
        
        // Prepare payload
        const payload = {
            username: newUserData.username,
            password: newUserData.password,
            role: 'user', // Default role
            status: 'active',
            balance: 0,
            vipLevel: 'normal'
        };

        // Handle invitation code / referrer
        if (isAgent && defaultReferrerId) {
             // If creating by agent, automatically bind to current agent
             payload.referrerId = defaultReferrerId;
        } else if (newUserData.invitationCode) {
             // Admin manually selected referrer
             // We pass invitationCode to backend and let backend resolve it
             payload.invitationCode = newUserData.invitationCode;
        }

        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (response.ok && data.success) {
                const newUser = data.user;
                
                // Update local state
                const updatedUsers = [...usersDb, newUser];
                setUsersDb(updatedUsers);
                
                toast.success('创建用户成功');
                setShowCreateUserModal(false);
                setNewUserData({ username: '', password: '', invitationCode: '' });
                setReferrerSearchTerm('');
                setReferrerSearchResult(null);
            } else {
                toast.error(data.error || '创建用户失败');
            }
        } catch (error) {
            console.error('Create user error:', error);
            toast.error('网络错误，请重试');
        }
    };

    // --- Render Logic ---
    const filteredUsers = usersDb.filter(u => 
        (userFilters.role === 'all' || u.role === userFilters.role) &&
        (userFilters.vipLevel === 'all' || u.vipLevel === userFilters.vipLevel) &&
        (userFilters.status === 'all' || u.status === userFilters.status) &&
        (u.username.toLowerCase().includes(searchTerm.toLowerCase()) || u.id.toString().includes(searchTerm))
    );

    // Reset page when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, userFilters, pageSize]);

    const totalPages = Math.ceil(filteredUsers.length / pageSize) || 1;
    const paginatedUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    return (
        <div className="space-y-6 animate-fade-in relative" onClick={() => { setShowFilterMenu(false); setShowActionMenu(false); }}>
            <div>
                <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">用户列表</h2>
                <p className="text-[var(--glass-text-secondary)] mt-1">查看和管理所有注册用户信息</p>
            </div>
            <div className="flex items-center gap-4">
                <div className="p-1.5 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-full flex items-center shadow-sm gap-2">
                    <button 
                        onClick={(e) => { e.stopPropagation(); setShowCreateUserModal(true); }}
                        className="flex-none flex items-center gap-2 bg-white text-blue-500 px-6 h-10 rounded-full text-base font-bold transition-all shadow-[0_4px_14px_0_rgba(0,118,255,0.15)] hover:shadow-[0_6px_20px_0_rgba(0,118,255,0.23)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[0_2px_10px_0_rgba(0,118,255,0.12)] border border-transparent hover:border-blue-100"
                    >
                        <Plus size={20} strokeWidth={2.5} /> 创建用户
                    </button>
                    
                    <div className="relative w-64 mr-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--glass-text-tertiary)] pointer-events-none" size={16} />
                        <input 
                        type="text" 
                        placeholder="搜索用户名/ID..." 
                        className="w-full bg-transparent border-none h-9 pl-9 pr-4 text-sm focus:ring-0 focus:outline-none placeholder-[var(--glass-text-tertiary)] text-[var(--glass-text-primary)]"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="h-6 w-px bg-[var(--glass-border-outer)] mx-1"></div>

                    <div className="relative">
                        <button 
                            onClick={(e) => { e.stopPropagation(); setShowFilterMenu(!showFilterMenu); setShowActionMenu(false); }}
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
                                        setUserFilters({ role: 'all', vipLevel: 'all', status: 'all' });
                                        setSearchTerm('');
                                        setShowFilterMenu(false);
                                    }} className="text-sm font-medium text-blue-500 hover:text-blue-400 transition-colors">重置</button>
                                </div>
                                
                                <div className="space-y-1 p-1">
                                    <div className="px-2 py-1">
                                        <label className="block text-xs font-bold text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wide">角色</label>
                                        <div className="relative z-30">
                                            <CustomSelect 
                                                value={userFilters.role}
                                                onChange={(e) => setUserFilters({...userFilters, role: e.target.value})}
                                                options={[
                                                    { value: 'all', label: '全部角色' },
                                                    { value: 'user', label: '普通用户' },
                                                    { value: 'agent', label: '代理商' },
                                                    { value: 'admin', label: '管理员' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                    
                                    <div className="px-2 py-1">
                                        <label className="block text-xs font-bold text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wide">状态</label>
                                        <div className="relative z-20">
                                            <CustomSelect 
                                                value={userFilters.status}
                                                onChange={(e) => setUserFilters({...userFilters, status: e.target.value})}
                                                options={[
                                                    { value: 'all', label: '全部状态' },
                                                    { value: 'active', label: '正常' },
                                                    { value: 'banned', label: '已封禁' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                    
                                    <div className="px-2 py-1">
                                        <label className="block text-xs font-bold text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wide">等级</label>
                                        <div className="relative z-10">
                                            <CustomSelect 
                                                value={userFilters.vipLevel}
                                                onChange={(e) => setUserFilters({...userFilters, vipLevel: e.target.value})}
                                                options={[
                                                    { value: 'all', label: '全部等级' },
                                                    { value: 'normal', label: '普通会员' },
                                                    { value: 'vip', label: 'VIP 会员' },
                                                    { value: 'svip', label: 'SVIP 至尊会员' }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="relative mr-1">
                        {!isAgent && (
                            <>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setShowActionMenu(!showActionMenu); setShowFilterMenu(false); }}
                                    className={`flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-bold transition-all ${showActionMenu ? 'text-blue-500 bg-blue-50' : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--glass-border-outer)]/50'}`}
                                >
                                    <span className="hidden sm:inline">批量操作</span> <ChevronDown size={16} strokeWidth={2.5} className={`transition-transform duration-200 ${showActionMenu ? 'rotate-180' : ''}`} />
                                </button>
                                {showActionMenu && (
                                    <div 
                                        onClick={(e) => e.stopPropagation()} 
                                        className="absolute top-full right-0 mt-4 w-48 glass-panel border border-[var(--glass-border-outer)] rounded-xl shadow-[var(--glass-shadow-lg)] z-50 py-1 animate-fade-in-up overflow-hidden bg-white dark:bg-[#1e1e24]"
                                    >
                                        <div className="px-3 py-2 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider border-b border-[var(--glass-border-outer)] mb-1">
                                            选中 {selectedUserIds.size} 项
                                        </div>
                                        <button onClick={() => { setShowBalanceModal(true); setShowActionMenu(false); }} disabled={selectedUserIds.size === 0} className="w-full text-left px-4 py-2.5 text-sm text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-blue-400 flex items-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                            <Wallet2 size={16} /> 修改余额
                                        </button>
                                        <button onClick={() => handleBatchStatusChange('banned')} disabled={selectedUserIds.size === 0} className="w-full text-left px-4 py-2.5 text-sm text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-red-400 flex items-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                            <LockIcon size={16} /> 封禁账号
                                        </button>
                                        <button onClick={() => handleBatchStatusChange('active')} disabled={selectedUserIds.size === 0} className="w-full text-left px-4 py-2.5 text-sm text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-green-400 flex items-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                            <CheckCircle size={16} /> 解封账号
                                        </button>
                                        <div className="h-px bg-[var(--glass-border-outer)] my-1"></div>
                                        <button onClick={handleBatchDelete} disabled={selectedUserIds.size === 0} className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                            <Trash2 size={16} /> 删除用户
                                        </button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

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
                                onChange={(e) => {
                                    handleSelectAll(e, filteredUsers);
                                }}
                                checked={selectedUserIds.size > 0 && selectedUserIds.size === filteredUsers.length}
                            />
                            <Check size={10} className="absolute text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={4} />
                        </div>
                    </th>
                    <th className="p-3">ID</th>
                    <th className="p-3">用户</th>
                    <th className="p-3">角色</th>
                    <th className="p-3">等级</th>
                    <th className="p-3">余额</th>
                    <th className="p-3">冻结余额</th>
                    <th className="p-3">累计充值</th>
                    <th className="p-3">累计消费</th>
                    <th className="p-3">邀请码</th>
                    <th className="p-3">上级</th>
                    <th className="p-3">最近登录</th>
                    <th className="p-3">状态</th>
                    <th className="p-3 text-right">操作</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[var(--glass-border-outer)]">
                    {paginatedUsers.map((u, index) => (
                    <tr key={u.id} className={`hover:bg-[var(--glass-border-outer)] transition-colors group ${selectedUserIds.has(u.id) ? 'bg-blue-500/5' : ''}`}>
                        <td className="p-3">
                            <div className="relative flex items-center justify-center">
                                <input 
                                    type="checkbox" 
                                    className="peer appearance-none w-4 h-4 border border-[var(--glass-border-outer)] rounded bg-[var(--glass-bg)] checked:bg-blue-500 checked:border-blue-500 transition-all cursor-pointer"
                                    checked={selectedUserIds.has(u.id)}
                                    onChange={() => handleSelectUser(u.id)}
                                />
                                <Check size={10} className="absolute text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={4} />
                            </div>
                        </td>
                        <td className="p-3 text-blue-500 font-mono font-bold text-base">{u.id}</td>
                        <td className="p-3">
                        <div className="flex items-center gap-3">
                            <div className="relative">
                            <img
                                src={getAvatarUrl(u.avatar, u.username)}
                                className="w-8 h-8 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)]"
                                alt=""
                            />
                            {isUserOnline(u.lastActiveTime) && (
                                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-[var(--glass-bg)] rounded-full shadow-[0_0_8px_rgba(34,197,94,0.8)]" title="在线"></span>
                            )}
                            </div>
                            <span className={`font-medium ${u.role === 'admin' ? 'text-amber-500 font-bold' : 'text-[var(--glass-text-primary)]'}`}>
                                {u.username}
                            </span>
                        </div>
                        </td>
                        <td className="p-3">
                        <div className="flex flex-col items-start gap-1">
                            <div className="flex flex-wrap gap-1">
                                {u.role === 'admin' && (
                                    <span className="px-2 py-0.5 rounded text-xs font-bold border bg-amber-500/20 text-amber-500 border-amber-500/40">
                                        管理员
                                    </span>
                                )}
                                {(u.role === 'agent' || (u.role === 'admin' && u.isAgent)) && (
                                    <span className="px-2 py-0.5 rounded text-xs font-bold border bg-blue-500/20 text-blue-500 border-blue-500/40">
                                        代理商
                                    </span>
                                )}
                                {u.role === 'user' && !u.isAgent && (
                                    <span className="px-2 py-0.5 rounded text-xs font-bold border bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] border-[var(--glass-border-outer)]">
                                        普通用户
                                    </span>
                                )}
                            </div>
                            
                            {(u.role === 'agent' || (u.role === 'admin' && u.isAgent)) && u.agentExpiry && (
                                <span className="text-xs text-[var(--glass-text-tertiary)] scale-90 origin-left">
                                    到期: {new Date(u.agentExpiry).toLocaleDateString()}
                                </span>
                            )}
                        </div>
                        </td>
                        <td className="p-3">
                        {u.vipLevel === 'svip' ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-bold border bg-purple-500/20 text-purple-500 border-purple-500/40 shadow-[0_0_10px_rgba(168,85,247,0.2)]">
                                <Gem size={12} className="text-purple-500" />
                                SVIP
                            </span>
                        ) : u.vipLevel === 'vip' ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-bold border bg-yellow-500/20 text-yellow-500 border-yellow-500/40 shadow-[0_0_10px_rgba(234,179,8,0.2)]">
                                <Crown size={12} className="text-yellow-500" />
                                VIP
                            </span>
                        ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border bg-blue-500/20 text-blue-500 border-blue-500/40">
                                <User size={12} className="text-blue-500" />
                                普通会员
                                </span>
                            )}
                        </td>
                        <td className={`p-3 font-mono ${(parseFloat(u.balance) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'}`}>
                        {formatAmount(u.balance)} <span className="text-xs font-bold text-[var(--glass-text-tertiary)]">USDT</span>
                        </td>
                        <td className={`p-3 font-mono ${(parseFloat(u.frozenBalance) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'}`}>
                        {formatAmount(u.frozenBalance)} <span className="text-xs font-bold text-[var(--glass-text-tertiary)]">USDT</span>
                        </td>
                        <td className={`p-3 font-mono ${(parseFloat(u.totalRecharge) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'}`}>
                            {formatAmount(u.totalRecharge)} <span className="text-xs font-bold text-[var(--glass-text-tertiary)]">USDT</span>
                            </td>
                            <td className={`p-3 font-mono ${(parseFloat(u.total_consume || u.totalConsume) || 0) > 0 ? 'text-purple-500' : 'text-[var(--glass-text-tertiary)]'}`}>
                            {formatAmount(u.total_consume || u.totalConsume)} <span className="text-xs font-bold text-[var(--glass-text-tertiary)]">USDT</span>
                            </td>
                            <td className="p-3">
                            <div 
                            onClick={() => {
                                const code = u.invite_code || u.referralCode;
                                if (code) {
                                navigator.clipboard.writeText(code);
                                toast.success('邀请码已复制');
                                }
                            }}
                            className="inline-flex items-center justify-center px-2 py-1 rounded border border-[var(--glass-border-outer)] bg-[var(--glass-bg)] text-[var(--glass-text-secondary)] font-mono font-medium text-sm hover:bg-[var(--glass-border-outer)] hover:border-blue-500/30 cursor-pointer transition-all active:scale-95 select-none"
                            title="点击复制邀请码"
                            >
                            {u.invite_code || u.referralCode || '-'}
                            </div>
                        </td>
                        <td className="p-3">
                            {(() => {
                                if (!u.referrerId) return <span className="text-[var(--glass-text-tertiary)]">-</span>;
                                const referrer = usersDb.find(r => r.id === u.referrerId);
                                return referrer ? (
                                    <div className="flex flex-col">
                                        <span className="text-[var(--glass-text-primary)] font-bold text-sm">{referrer.username}</span>
                                        <span className="text-xs text-purple-400 font-mono">ID: {referrer.id}</span>
                                    </div>
                                ) : (
                                    <span className="text-[var(--glass-text-tertiary)] font-mono">-</span>
                                );
                            })()}
                        </td>

                        <td className="p-3">
                            <div className="flex flex-col text-xs">
                            <span className="text-[var(--glass-text-secondary)] font-mono mb-1">{formatDate(u.lastLoginTime)}</span>
                            <div className="flex items-center gap-2">
                                <span className="text-blue-500 font-mono font-medium">{u.lastLoginIp || ''}</span>
                                {u.lastLoginIp && (
                                    <span className="text-[var(--glass-text-tertiary)] bg-[var(--glass-border-outer)] border border-[var(--glass-border-outer)] px-1.5 py-0.5 rounded text-[10px]">
                                        {u.lastLoginLocation || getMockLocation(u.lastLoginIp)}
                                    </span>
                                )}
                            </div>
                            </div>
                        </td>
                        <td className="p-3">
                        {!isAgent && (
                            <button 
                                onClick={() => handleToggleUserStatus(u.id, u.status)}
                                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${u.status === 'banned' ? 'bg-red-500' : 'bg-green-500'}`}
                            >
                                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${u.status === 'banned' ? 'translate-x-1' : 'translate-x-4.5'}`} />
                            </button>
                        )}
                        {isAgent && (
                            <span className={`px-2 py-0.5 rounded text-xs font-bold border ${u.status === 'banned' ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-green-500/10 text-green-500 border-green-500/20'}`}>
                                {u.status === 'banned' ? '封禁' : '正常'}
                            </span>
                        )}
                        </td>
                        <td className="p-3 text-right">
                        <button 
                            onClick={() => setViewingUser(u)}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors shadow-lg shadow-blue-500/20"
                        >
                            {isAgent ? '查看' : '操作'}
                        </button>
                        </td>
                    </tr>
                    ))}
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

            {/* Create User Modal */}
            {showCreateUserModal && (
                <div 
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/10 backdrop-blur-sm animate-fade-in" 
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget) {
                            setShowCreateUserModal(false);
                            setReferrerSearchTerm('');
                            setReferrerSearchResult(null);
                        }
                    }}
                >
                    <div 
                        className="relative w-full max-w-md p-8 overflow-hidden transition-all transform bg-white/80 backdrop-blur-2xl border border-white/60 shadow-2xl rounded-3xl animate-scale-in"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Decorative background elements for glass effect enhancement */}
                        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-blue-400/20 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none"></div>

                        {/* Close Button - Positioned absolutely to avoid layout issues */}
                        <button 
                            onClick={() => {
                                setShowCreateUserModal(false);
                                setReferrerSearchTerm('');
                                setReferrerSearchResult(null);
                            }} 
                            className="absolute top-6 right-6 p-2 rounded-full bg-black/5 hover:bg-black/10 text-slate-500 hover:text-slate-700 transition-colors z-20"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 18 18"/></svg>
                        </button>

                        <div className="relative z-10">
                            <div className="mb-8 pr-10">
                                <h3 className="text-2xl font-bold text-slate-800 tracking-tight">创建新用户</h3>
                                <p className="text-sm text-slate-500 mt-1 font-medium">填写以下信息以添加用户</p>
                            </div>
                            
                            <form onSubmit={handleCreateUser} className="space-y-6">
                                <div className="space-y-2">
                                    <label className="block text-sm font-bold text-slate-700 ml-1">用户名</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <User className="text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                                        </div>
                                        <input 
                                            type="text" 
                                            value={newUserData.username}
                                            onChange={(e) => setNewUserData({...newUserData, username: e.target.value})}
                                            className="w-full pl-11 pr-4 py-3.5 bg-white/50 border border-white/40 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all text-slate-800 placeholder-slate-400 shadow-sm"
                                            placeholder="请输入用户名"
                                        />
                                    </div>
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="block text-sm font-bold text-slate-700 ml-1">密码</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                            <LockIcon className="text-slate-400 group-focus-within:text-blue-600 transition-colors" size={20} />
                                        </div>
                                        <input 
                                            type="text"  
                                            value={newUserData.password}
                                            onChange={(e) => setNewUserData({...newUserData, password: e.target.value})}
                                            className="w-full pl-11 pr-4 py-3.5 bg-white/50 border border-white/40 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/50 transition-all text-slate-800 placeholder-slate-400 shadow-sm"
                                            placeholder="设置登录密码"
                                        />
                                    </div>
                                </div>

                                {!isAgent && (
                                    <div className="space-y-4 bg-slate-50 p-5 rounded-2xl border border-slate-100/80 shadow-inner">
                                        <label className="block text-sm font-bold text-slate-700">绑定上级 <span className="text-slate-400 font-normal text-xs">(选填)</span></label>
                                        
                                        {/* Search Input */}
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                {isSearchingReferrer ? (
                                                    <Loader2 className="text-blue-500 animate-spin" size={18} />
                                                ) : (
                                                    <Search className="text-slate-400 group-focus-within:text-blue-600 transition-colors" size={18} />
                                                )}
                                            </div>
                                            <input 
                                                type="text" 
                                                value={referrerSearchTerm}
                                                onChange={(e) => setReferrerSearchTerm(e.target.value)}
                                                className="w-full pl-11 pr-10 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 placeholder-slate-400 shadow-sm"
                                                placeholder="搜索上级用户名或 ID..."
                                            />
                                            {referrerSearchTerm && (
                                                <button 
                                                    type="button"
                                                    onClick={() => {
                                                        setReferrerSearchTerm('');
                                                        setReferrerSearchResult(null);
                                                        setNewUserData({...newUserData, invitationCode: ''});
                                                    }}
                                                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                                                >
                                                    <XCircle size={16} />
                                                </button>
                                            )}
                                        </div>

                                        {/* Search Result / Status */}
                                        {referrerSearchResult ? (
                                            <div className="flex items-center gap-3 p-3 bg-blue-50/80 border border-blue-100 rounded-xl animate-fade-in-up">
                                                <img src={getAvatarUrl(referrerSearchResult.avatar, referrerSearchResult.username)} className="w-10 h-10 rounded-full bg-white shadow-sm border border-blue-100" alt="" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-bold text-slate-800 truncate">{referrerSearchResult.username}</p>
                                                    <div className="flex items-center gap-2 text-xs text-slate-500">
                                                        <span className="font-mono bg-white px-1.5 rounded border border-blue-100 text-blue-600 font-bold">ID: {referrerSearchResult.id}</span>
                                                        <span className="text-slate-400">|</span>
                                                        <span>邀请码: <span className="font-mono font-bold text-slate-700">{referrerSearchResult.referralCode}</span></span>
                                                    </div>
                                                </div>
                                                <div className="text-green-500 bg-white p-1.5 rounded-full shadow-sm border border-green-100">
                                                    <Check size={16} strokeWidth={3} />
                                                </div>
                                            </div>
                                        ) : referrerSearchError ? (
                                            <div className="flex items-center gap-2 text-sm text-red-500 px-1 animate-fade-in">
                                                <XCircle size={16} />
                                                <span>{referrerSearchError}</span>
                                            </div>
                                        ) : null}

                                        {/* Readonly Invitation Code Input (Visual Confirmation) */}
                                        <div className={`relative transition-all duration-300 ${referrerSearchResult ? 'opacity-100' : 'opacity-60'}`}>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label className="block text-xs font-bold text-slate-500 ml-1 uppercase tracking-wide">系统自动填入</label>
                                                {referrerSearchResult && <span className="text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-full border border-green-100">已自动获取</span>}
                                            </div>
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                    <Ticket className={`transition-colors ${referrerSearchResult ? 'text-blue-500' : 'text-slate-300'}`} size={18} />
                                                </div>
                                                <input 
                                                    type="text" 
                                                    value={newUserData.invitationCode}
                                                    readOnly
                                                    className={`w-full pl-11 pr-4 py-2.5 border rounded-xl text-sm font-mono font-bold focus:outline-none cursor-not-allowed transition-all ${
                                                        referrerSearchResult 
                                                        ? 'bg-blue-50/50 border-blue-200 text-blue-700' 
                                                        : 'bg-slate-100 border-slate-200 text-slate-400'
                                                    }`}
                                                    placeholder="等待搜索结果..."
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="flex gap-4 mt-8 pt-4">
                                    <button 
                                        type="button" 
                                        onClick={() => setShowCreateUserModal(false)}
                                        className="flex-1 px-4 py-3.5 rounded-2xl bg-white/50 hover:bg-white/80 text-slate-600 font-bold text-sm transition-all duration-200 border border-white/40 hover:shadow-sm"
                                    >
                                        取消
                                    </button>
                                    <button 
                                        type="submit" 
                                        className="flex-1 px-4 py-3.5 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 text-white shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 font-bold text-sm tracking-wide"
                                    >
                                        确认创建
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Balance Edit Modal */}
            {showBalanceModal && (
                <div 
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm animate-fade-in" 
                    onMouseDown={(e) => e.target === e.currentTarget && setShowBalanceModal(false)}
                >
                    <div 
                        className="w-full max-w-[360px] bg-[#fcfcfc] rounded-[28px] p-6 shadow-[0_20px_40px_-12px_rgba(0,0,0,0.15)] transform transition-all border border-white/50 animate-scale-in"
                        onClick={e => e.stopPropagation()}
                    >
                        <h3 className="text-[22px] font-black text-gray-900 mb-3 tracking-tight">批量修改余额</h3>
                        
                        <div className="text-gray-500 text-[15px] mb-6 leading-relaxed font-medium">
                            <p>
                                将对选中的 <span className="text-blue-500 font-bold px-1">{selectedUserIds.size}</span> 名用户进行余额调整。
                            </p>
                            <p>正数增加，负数扣除。</p>
                        </div>

                        <div className="mb-8">
                            <label className="block text-gray-400 text-[13px] font-medium mb-2 pl-1">变动金额</label>
                            <input 
                                type="text"
                                value={balanceChangeAmount}
                                onChange={(e) => setBalanceChangeAmount(e.target.value)}
                                className="w-full bg-[#f0f2f5] border-none rounded-xl px-4 py-3.5 text-lg font-medium text-gray-900 placeholder-gray-400 focus:ring-0 focus:bg-gray-200 transition-all text-center tracking-wide"
                                placeholder="例如：100 或 -50"
                            />
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={() => setShowBalanceModal(false)}
                                className="flex-[0.8] py-3 rounded-xl bg-[#f0f2f5] text-gray-600 font-bold text-[15px] hover:bg-gray-200 transition-colors"
                            >
                                取消
                            </button>
                            <button 
                                onClick={handleBatchBalanceChange}
                                className="flex-[1.2] py-3 rounded-xl bg-[#2563eb] text-white font-bold text-[15px] hover:bg-[#1d4ed8] shadow-[0_4px_12px_rgba(37,99,235,0.3)] transition-all hover:-translate-y-0.5 active:translate-y-0"
                            >
                                确认调整
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersTab;