import React, { useState } from 'react';
import { LayoutDashboard, Users as UsersIcon, Shield, Activity, Monitor, Wallet2, Edit, Trash2, X, Crown, TrendingUp, ShoppingBag, Laptop, Smartphone, Lock as LockIcon, User, AlertTriangle } from 'lucide-react';
import VipBadge from '../../../components/VipBadge';
import { getAvatarUrl } from '../../../utils/adminUtils';

const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${y}-${m}-${d} ${h}:${min}:${s}`;
};

const getMockLocation = (ip) => {
    if (!ip) return '未知地区';
    if (ip === '::1' || ip === '127.0.0.1' || ip === 'localhost') return '本地开发环境';
    
    // Simple hash to get consistent location for same IP
    let sum = 0;
    if (ip.includes('.')) {
        sum = ip.split('.').reduce((acc, part) => acc + (parseInt(part) || 0), 0);
    } else {
        sum = ip.length;
    }
    
    const locations = [
        '中国北京', '中国上海', '中国广州', '中国深圳', '中国成都', 
        '中国杭州', '中国武汉', '中国西安', '中国南京', '中国重庆',
        '中国香港', '中国台湾'
    ];
    return locations[sum % locations.length];
};

const UserDetailsModal = ({ user, onClose, usersDb, onEdit, onDelete }) => {
    const [activeTab, setActiveTab] = useState('overview');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    
    if (!user) return null;

    const referrals = usersDb.filter(u => u.referrerId === user.id);
    const referrer = usersDb.find(u => u.id === user.referrerId);
    
    // Extract unique devices
    const devices = Array.from(new Set(user.loginLogs?.map(l => l.device) || [])).map(d => ({
        name: d,
        lastSeen: user.loginLogs?.find(l => l.device === d)?.time
    }));

    const tabs = [
        { id: 'overview', label: '概览', icon: LayoutDashboard },
        { id: 'wallet', label: '财务', icon: Wallet2 },
        { id: 'logs', label: '日志', icon: Shield },
        { id: 'activity', label: '轨迹', icon: Activity },
        { id: 'network', label: '团队', icon: UsersIcon },
        { id: 'devices', label: '设备', icon: Monitor },
    ];

    const handleDelete = (e) => {
        e.stopPropagation();
        e.preventDefault();
        setShowDeleteConfirm(true);
    };

    const confirmDelete = (e) => {
        e.stopPropagation();
        if (onDelete) {
            onDelete(user.id);
        }
        setShowDeleteConfirm(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => {
            if (e.target === e.currentTarget && !showDeleteConfirm) {
                onClose();
            }
        }}>
            <div className="w-full max-w-4xl glass rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[85vh] relative animate-scale-in" onClick={(e) => e.stopPropagation()}>
                
                {/* Delete Confirmation Overlay */}
                {showDeleteConfirm && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={(e) => {
                        e.stopPropagation();
                        setShowDeleteConfirm(false);
                    }}>
                        <div className="bg-white border border-red-100 shadow-2xl rounded-2xl p-6 max-w-sm w-full mx-4 text-center transform scale-100 animate-scale-in" onClick={(e) => e.stopPropagation()}>
                            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
                                <AlertTriangle size={24} />
                            </div>
                            <h4 className="text-lg font-bold text-gray-900 mb-2">确认删除用户？</h4>
                            <p className="text-sm text-gray-500 mb-6">
                                您确定要删除用户 <span className="font-bold text-gray-700">{user.username}</span> (ID: {user.id}) 吗？此操作无法撤销。
                            </p>
                            <div className="flex gap-3">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowDeleteConfirm(false);
                                    }}
                                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors"
                                >
                                    取消
                                </button>
                                <button 
                                    onClick={confirmDelete}
                                    className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 shadow-lg shadow-red-500/30 transition-colors"
                                >
                                    确认删除
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                
                {/* Profile Header */}
                <div className="relative shrink-0">
                    {/* Cover Image */}
                    <div className="h-32 bg-gradient-to-r from-blue-100 to-purple-100 relative overflow-hidden">
                        <div className="absolute inset-0 bg-white/30 backdrop-blur-xl"></div>
                        
                        {/* Top Actions */}
                        <div className="absolute top-4 right-4 flex items-center gap-2">
                            <button 
                                onClick={() => onEdit && onEdit(user)}
                                className="px-3 py-2 glass-btn rounded-lg flex items-center gap-1.5 hover:bg-white/40 transition-all"
                                title="编辑用户"
                            >
                                <Edit size={16} />
                                <span className="text-xs font-bold">编辑</span>
                            </button>
                            {user.role !== 'admin' && (
                                <button 
                                    onClick={handleDelete}
                                    className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg backdrop-blur-sm transition-colors border border-red-500/10 flex items-center gap-1.5"
                                    title="删除用户"
                                >
                                    <Trash2 size={16} />
                                    <span className="text-xs font-bold">删除</span>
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
                                <img src={getAvatarUrl(user.avatar, user.username)} className="w-full h-full rounded-xl object-cover bg-gray-100" alt="" />
                            </div>
                            <div className={`absolute -bottom-1 -right-1 w-6 h-6 border-4 border-white rounded-full ${user.role === 'admin' ? 'bg-amber-500' : 'bg-green-500'} flex items-center justify-center`}>
                                {user.role === 'admin' && <Crown size={10} className="text-white fill-current" />}
                            </div>
                        </div>
                        
                        <div className="flex-1 pb-1">
                            <div className="flex items-center gap-3 mb-1">
                                <h2 className="text-2xl font-bold text-[var(--glass-text-primary)]">{user.username}</h2>
                                <div className="flex gap-1">
                                    {user.role === 'admin' && (
                                        <span className="text-xs px-2.5 py-1 rounded-full border uppercase tracking-wider font-bold bg-amber-100 text-amber-600 border-amber-200">
                                            管理员
                                        </span>
                                    )}
                                    {(user.role === 'agent' || (user.role === 'admin' && user.isAgent)) && (
                                        <span className="text-xs px-2.5 py-1 rounded-full border uppercase tracking-wider font-bold bg-blue-100 text-blue-600 border-blue-200">
                                            代理商
                                        </span>
                                    )}
                                    {user.role === 'user' && !user.isAgent && (
                                        <span className="text-xs px-2.5 py-1 rounded-full border uppercase tracking-wider font-bold bg-gray-100 text-gray-600 border-gray-200">
                                            普通用户
                                        </span>
                                    )}
                                </div>
                                <VipBadge level={user.vipLevel || 'normal'} />
                            </div>
                            <div className="flex items-center gap-4 text-sm text-[var(--glass-text-secondary)] font-mono">
                                <span className="flex items-center gap-1.5">
                                    <span className="text-[var(--glass-text-tertiary)]">用户ID:</span> {user.id}
                                </span>
                                <span className="w-1 h-1 rounded-full bg-[var(--glass-text-tertiary)]"></span>
                                <span className="flex items-center gap-1.5">
                                    <span className="text-[var(--glass-text-tertiary)]">邀请码:</span> 
                                    <span 
                                        className="text-[var(--glass-accent)] cursor-pointer hover:underline"
                                        onClick={() => {
                                            const code = user.invite_code || user.referralCode;
                                            if(code) {
                                                navigator.clipboard.writeText(code);
                                                // Assuming toast is available or just let it copy
                                            }
                                        }}
                                        title="点击复制"
                                    >
                                        {user.invite_code || user.referralCode}
                                    </span>
                                </span>
                                <span className="w-1 h-1 rounded-full bg-[var(--glass-text-tertiary)]"></span>
                                <span className="flex items-center gap-1.5">
                                    <span className="text-[var(--glass-text-tertiary)]">注册时间:</span> {formatDate(user.createdAt).split(' ')[0]}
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
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Stats Cards */}
                            <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                                            <Wallet2 size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">账户余额</span>
                                    </div>
                                    <div className={`text-2xl font-bold font-mono z-10 ${(parseFloat(user.balance) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'}`}>
                                        {(parseFloat(user.balance) || 0).toFixed(2)} <span className={`text-xs font-normal ${(parseFloat(user.balance) || 0) > 0 ? 'text-blue-500/60' : 'text-[var(--glass-text-tertiary)]'}`}>USDT</span>
                                    </div>
                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <Wallet2 size={80} />
                                    </div>
                                </div>

                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-gray-500/10 flex items-center justify-center text-gray-500">
                                            <LockIcon size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">冻结余额</span>
                                    </div>
                                    <div className={`text-2xl font-bold font-mono z-10 ${(parseFloat(user.frozenBalance) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'}`}>
                                        {(parseFloat(user.frozenBalance) || 0).toFixed(2)} <span className={`text-xs font-normal ${(parseFloat(user.frozenBalance) || 0) > 0 ? 'text-blue-500/60' : 'text-[var(--glass-text-tertiary)]'}`}>USDT</span>
                                    </div>
                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <LockIcon size={80} />
                                    </div>
                                </div>

                                <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 p-5 rounded-2xl border border-purple-500/20 flex flex-col justify-between h-32 relative overflow-hidden group backdrop-blur-sm">
                                    <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 pointer-events-none">
                                        <div className="absolute bottom-0 left-0 w-[200%] h-full flex animate-wave">
                                            <svg viewBox="0 0 1440 320" className="w-1/2 h-full fill-purple-500" preserveAspectRatio="none">
                                                <path d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,181.3C960,181,1056,235,1152,234.7C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                                            </svg>
                                            <svg viewBox="0 0 1440 320" className="w-1/2 h-full fill-purple-500" preserveAspectRatio="none">
                                                <path d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,181.3C960,181,1056,235,1152,234.7C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                                            </svg>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center text-purple-500">
                                            <TrendingUp size={20} />
                                        </div>
                                        <span className="text-xs text-purple-500/80 font-medium">累计充值</span>
                                    </div>
                                    <div className={`text-2xl font-bold font-mono z-10 ${(parseFloat(user.totalRecharge) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'}`}>
                                        {(parseFloat(user.totalRecharge) || 0).toFixed(2)} <span className={`text-xs font-normal ${(parseFloat(user.totalRecharge) || 0) > 0 ? 'text-purple-500/60' : 'text-[var(--glass-text-tertiary)]'}`}>USDT</span>
                                    </div>
                                </div>

                                <div className="bg-gradient-to-br from-pink-500/10 to-rose-500/10 p-5 rounded-2xl border border-pink-500/20 flex flex-col justify-between h-32 relative overflow-hidden group backdrop-blur-sm">
                                    <div className="absolute bottom-0 left-0 right-0 h-16 opacity-30 pointer-events-none">
                                        <div className="absolute bottom-0 left-0 w-[200%] h-full flex animate-wave" style={{ animationDelay: '-2s' }}>
                                            <svg viewBox="0 0 1440 320" className="w-1/2 h-full fill-pink-500" preserveAspectRatio="none">
                                                <path d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,181.3C960,181,1056,235,1152,234.7C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                                            </svg>
                                            <svg viewBox="0 0 1440 320" className="w-1/2 h-full fill-pink-500" preserveAspectRatio="none">
                                                <path d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,181.3C960,181,1056,235,1152,234.7C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
                                            </svg>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-pink-500/20 flex items-center justify-center text-pink-500">
                                            <ShoppingBag size={20} />
                                        </div>
                                        <span className="text-xs text-pink-500/80 font-medium">累计消费</span>
                                    </div>
                                    <div className="text-2xl font-bold text-[var(--glass-text-primary)] font-mono z-10">
                                        {(Math.max(0, (parseFloat(user.totalRecharge) || 0) - (parseFloat(user.balance) || 0))).toFixed(2)} <span className="text-xs text-pink-500/60 font-normal">USDT</span>
                                    </div>
                                </div>

                                <div className="glass-card p-5 flex flex-col justify-between h-32 relative overflow-hidden group hover:shadow-lg transition-all">
                                    <div className="flex justify-between items-start z-10">
                                         <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500">
                                            <UsersIcon size={20} />
                                        </div>
                                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium">推广人数</span>
                                    </div>
                                    <div className="text-2xl font-bold text-[var(--glass-text-primary)] font-mono z-10">
                                        {referrals.length} <span className="text-xs text-[var(--glass-text-tertiary)] font-normal">人</span>
                                    </div>
                                    <div className="absolute -right-4 -bottom-4 opacity-5 text-[var(--glass-text-primary)]">
                                         <UsersIcon size={80} />
                                    </div>
                                </div>
                            </div>

                            {/* Details Column */}
                            <div className="md:col-span-2 space-y-6">
                                <div className="glass-panel p-6">
                                    <h4 className="text-[var(--glass-text-primary)] font-bold mb-4 flex items-center gap-2 text-sm">
                                        <div className="w-1 h-4 bg-[var(--glass-accent)] rounded-full"></div>
                                        基本资料
                                    </h4>
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center py-3 border-b border-[var(--glass-border-outer)]">
                                            <span className="text-[var(--glass-text-secondary)] text-sm">用户名</span>
                                            <span className="text-[var(--glass-text-primary)] font-medium">{user.username}</span>
                                        </div>
                                        <div className="flex justify-between items-center py-3 border-b border-[var(--glass-border-outer)]">
                                            <span className="text-[var(--glass-text-secondary)] text-sm">注册 IP</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[var(--glass-text-primary)] font-mono text-sm">{user.loginLogs?.[user.loginLogs.length-1]?.ip || '-'}</span>
                                                {user.loginLogs?.[user.loginLogs.length-1]?.ip && <span className="text-xs text-[var(--glass-text-tertiary)]">({user.loginLogs[user.loginLogs.length-1].location || getMockLocation(user.loginLogs[user.loginLogs.length-1].ip)})</span>}
                                            </div>
                                        </div>
                                        <div className="flex justify-between items-center py-3 border-b border-[var(--glass-border-outer)]">
                                            <span className="text-[var(--glass-text-secondary)] text-sm">最后登录 IP</span>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[var(--glass-text-primary)] font-mono text-sm">{user.lastLoginIp || '-'}</span>
                                                {user.lastLoginIp && <span className="text-xs text-[var(--glass-text-tertiary)]">({user.lastLoginLocation || getMockLocation(user.lastLoginIp)})</span>}
                                            </div>
                                        </div>
                                        <div className="flex justify-between items-center py-3 border-b border-[var(--glass-border-outer)]">
                                            <span className="text-[var(--glass-text-secondary)] text-sm">最后登录时间</span>
                                            <span className="text-[var(--glass-text-primary)] font-mono text-sm">{formatDate(user.lastLoginTime)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column */}
                            <div className="space-y-6">
                                <div className="glass-panel p-6">
                                    <h4 className="text-[var(--glass-text-primary)] font-bold mb-4 flex items-center gap-2 text-sm">
                                        <div className="w-1 h-4 bg-green-500 rounded-full"></div>
                                        账号状态
                                    </h4>
                                    <div className="flex flex-col gap-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-[var(--glass-text-secondary)] text-sm">状态</span>
                                            <span className={`px-2 py-1 rounded text-xs font-bold ${user.status === 'banned' ? 'bg-red-500/20 text-red-500' : 'bg-green-500/20 text-green-500'}`}>
                                                {user.status === 'banned' ? '已封禁' : '正常活跃'}
                                            </span>
                                        </div>
                                        {(user.role === 'agent' || (user.role === 'admin' && user.isAgent)) && (
                                            <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/20 mt-2">
                                                <div className="flex items-center gap-2 text-blue-500 font-bold text-sm mb-1">
                                                    {/* <Briefcase size={14}/> */} 代理商权益
                                                </div>
                                                <div className="text-xs text-blue-500/70 mb-2">有效期至: {user.agentExpiry ? new Date(user.agentExpiry).toLocaleDateString() : '永久'}</div>
                                                <div className="w-full bg-blue-900/10 h-1.5 rounded-full overflow-hidden">
                                                    <div className="bg-blue-500 h-full w-3/4"></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'wallet' && (
                        <div className="space-y-6">
                            <div className="glass-panel p-6">
                                <h4 className="text-[var(--glass-text-primary)] font-bold mb-6">财务概览</h4>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-[var(--glass-border-outer)] p-4 rounded-xl border border-[var(--glass-border-outer)]">
                                        <div className="text-[var(--glass-text-secondary)] text-xs mb-1">单笔最高充值</div>
                                        <div className={`${(parseFloat(user.maxSingleRecharge) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'} font-bold font-mono text-lg`}>{(parseFloat(user.maxSingleRecharge) || 0).toFixed(2)} <span className={`text-xs font-normal ${(parseFloat(user.maxSingleRecharge) || 0) > 0 ? 'text-blue-500/60' : 'text-[var(--glass-text-tertiary)]'}`}>USDT</span></div>
                                    </div>
                                    <div className="bg-[var(--glass-border-outer)] p-4 rounded-xl border border-[var(--glass-border-outer)]">
                                        <div className="text-[var(--glass-text-secondary)] text-xs mb-1">累计充值次数</div>
                                        <div className={`${(user.rechargeCount || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'} font-bold font-mono text-lg`}>{user.rechargeCount || 0} <span className={`text-xs font-normal ${(user.rechargeCount || 0) > 0 ? 'text-blue-500/60' : 'text-[var(--glass-text-tertiary)]'}`}>次</span></div>
                                    </div>
                                    <div className="bg-[var(--glass-border-outer)] p-4 rounded-xl border border-[var(--glass-border-outer)]">
                                        <div className="text-[var(--glass-text-secondary)] text-xs mb-1">推广返利总额</div>
                                        <div className="text-amber-500 font-bold font-mono text-lg">+{(parseFloat(user.totalRebateEarned) || 0).toFixed(2)} <span className="text-xs font-normal text-amber-500/60">USDT</span></div>
                                    </div>
                                    <div className="bg-[var(--glass-border-outer)] p-4 rounded-xl border border-[var(--glass-border-outer)]">
                                        <div className="text-[var(--glass-text-secondary)] text-xs mb-1">待提现返利</div>
                                        <div className="text-green-500 font-bold font-mono text-lg">{(parseFloat(user.rebateBalance) || 0).toFixed(2)} <span className="text-xs font-normal text-green-500/60">USDT</span></div>
                                    </div>
                                    <div className="bg-[var(--glass-border-outer)] p-4 rounded-xl border border-[var(--glass-border-outer)]">
                                        <div className="text-[var(--glass-text-secondary)] text-xs mb-1">冻结余额</div>
                                        <div className={`${(parseFloat(user.frozenBalance) || 0) > 0 ? 'text-blue-500' : 'text-[var(--glass-text-tertiary)]'} font-bold font-mono text-lg`}>{(parseFloat(user.frozenBalance) || 0).toFixed(2)} <span className={`text-xs font-normal ${(parseFloat(user.frozenBalance) || 0) > 0 ? 'text-blue-500/60' : 'text-[var(--glass-text-tertiary)]'}`}>USDT</span></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'logs' && (
                        <div className="glass-table-container">
                            <table className="glass-table">
                                <thead>
                                    <tr>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">时间</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">IP地址</th>
                                        <th className="font-bold text-[var(--glass-text-secondary)]">设备/浏览器</th>
                                        <th className="text-right font-bold text-[var(--glass-text-secondary)]">状态</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {[...(user.loginLogs || [])].reverse().map((log, i) => (
                                        <tr key={i}>
                                            <td className="font-mono text-sm text-[var(--glass-text-primary)]">{formatDate(log.time)}</td>
                                            <td className="font-mono text-sm">
                                                <span className="text-[var(--glass-accent)]">{log.ip}</span>
                                                <span className="text-[var(--glass-text-tertiary)] ml-2 text-xs">({log.location || getMockLocation(log.ip)})</span>
                                            </td>
                                            <td className="text-[var(--glass-text-secondary)] truncate max-w-xs text-sm" title={log.device}>{log.device?.split(')')[0] + ')'}</td>
                                            <td className="text-right">
                                                <span className="px-2 py-1 rounded text-xs font-bold bg-green-500/20 text-green-500 whitespace-nowrap">
                                                    登录成功
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                    {(!user.loginLogs || user.loginLogs.length === 0) && (
                                        <tr><td colSpan="4" className="p-12 text-center text-[var(--glass-text-tertiary)]">暂无登录日志</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === 'activity' && (
                        <div className="relative pl-8 space-y-8 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--glass-border-inner)]">
                            {(user.activityLogs || []).length > 0 ? (
                                user.activityLogs.map((log, i) => (
                                    <div key={i} className="relative">
                                        <div className={`absolute -left-[29px] top-1 w-5 h-5 rounded-full border-4 border-white dark:border-gray-800 ${
                                            log.type === 'visit' ? 'bg-blue-500' : 
                                            log.type === 'click' ? 'bg-purple-500' : 'bg-gray-500'
                                        }`}></div>
                                        <div className="glass-card p-4 transition-colors">
                                            <div className="flex justify-between items-start mb-2">
                                                <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                                                    log.type === 'visit' ? 'bg-blue-500/10 text-blue-500' : 
                                                    log.type === 'click' ? 'bg-purple-500/10 text-purple-500' : 'bg-gray-500/10 text-gray-500'
                                                }`}>
                                                    {log.type === 'visit' ? '访问页面' : log.type === 'click' ? '点击操作' : log.type}
                                                </span>
                                                <span className="text-xs text-[var(--glass-text-tertiary)] font-mono">{formatDate(log.time)}</span>
                                            </div>
                                            <p className="text-sm text-[var(--glass-text-primary)] font-medium">{log.action}</p>
                                            <div className="flex items-center gap-4 mt-3 text-xs text-[var(--glass-text-secondary)] font-mono border-t border-[var(--glass-border-outer)] pt-3">
                                                <span>Path: {log.path}</span>
                                                <span>IP: {log.ip}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12 text-[var(--glass-text-tertiary)] ml-[-24px]">
                                    <Activity size={48} className="mx-auto mb-4 opacity-20"/>
                                    暂无活动轨迹记录
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'network' && (
                        <div className="space-y-8">
                            <div className="glass-panel p-6">
                                <h3 className="text-[var(--glass-text-primary)] font-bold mb-4 flex items-center gap-2">
                                    <div className="w-1 h-4 bg-orange-500 rounded-full"></div>
                                    上级推荐人
                                </h3>
                                {referrer ? (
                                    <div className="flex items-center gap-4 bg-black/5 p-4 rounded-xl border border-[var(--glass-border-outer)]">
                                        <img src={getAvatarUrl(referrer.avatar, referrer.username)} className="w-12 h-12 rounded-full" alt="" />
                                        <div>
                                            <div className="font-bold text-[var(--glass-text-primary)] flex items-center gap-2 text-lg">
                                                {referrer.username} 
                                                <span className="text-xs bg-black/10 px-2 py-0.5 rounded text-[var(--glass-text-secondary)]">#{referrer.id}</span>
                                                {referrer.role === 'agent' && <span className="text-xs bg-blue-500/20 text-blue-500 px-2 py-0.5 rounded border border-blue-500/20">代理商</span>}
                                            </div>
                                            <div className="text-sm text-[var(--glass-text-secondary)] mt-1">邀请码: <span className="font-mono text-[var(--glass-accent)]">{referrer.referralCode}</span></div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-[var(--glass-text-tertiary)] text-sm flex items-center gap-3 bg-black/5 p-4 rounded-xl border border-[var(--glass-border-outer)] border-dashed">
                                        <div className="w-10 h-10 rounded-full bg-black/5 flex items-center justify-center"><User size={20}/></div>
                                        <span>无上级推荐人 (根用户)</span>
                                    </div>
                                )}
                            </div>

                            <div>
                                <h3 className="text-[var(--glass-text-primary)] font-bold mb-4 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1 h-4 bg-green-500 rounded-full"></div>
                                        直推下级 ({referrals.length})
                                    </div>
                                    <div className="text-xs font-normal text-[var(--glass-text-tertiary)]">显示最近 20 条</div>
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {referrals.map(ref => (
                                        <div key={ref.id} className="glass-card p-4 flex items-center gap-4 hover:border-[var(--glass-accent)] transition-all cursor-pointer group hover:-translate-y-1">
                                            <img src={getAvatarUrl(ref.avatar, ref.username)} className="w-10 h-10 rounded-full border border-white/10 group-hover:border-[var(--glass-accent)] transition-colors" alt="" />
                                            <div className="flex-1 min-w-0">
                                                <div className="font-bold text-[var(--glass-text-primary)] truncate group-hover:text-[var(--glass-accent)] transition-colors">{ref.username}</div>
                                                <div className="text-xs text-[var(--glass-text-secondary)]">注册: {new Date(ref.createdAt).toLocaleDateString()}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-[10px] text-[var(--glass-text-tertiary)]">贡献收益</div>
                                                <div className="text-sm font-mono text-green-500 font-bold">+{ref.totalRecharge || 0}</div>
                                            </div>
                                        </div>
                                    ))}
                                    {referrals.length === 0 && (
                                        <div className="col-span-1 md:col-span-2 text-center py-12 text-[var(--glass-text-tertiary)] border border-dashed border-[var(--glass-border-outer)] rounded-2xl bg-black/5">
                                            暂无下级用户
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'devices' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {devices.map((dev, i) => (
                                <div key={i} className="glass-card p-5 flex items-center justify-between group hover:border-[var(--glass-accent)] transition-all hover:shadow-lg">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500 group-hover:bg-blue-500/20 transition-colors">
                                            {dev.name.includes('Windows') ? <Monitor size={24} /> : 
                                             dev.name.includes('iPhone') || dev.name.includes('Android') ? <Smartphone size={24} /> : <Laptop size={24} />}
                                        </div>
                                        <div>
                                            <div className="font-bold text-[var(--glass-text-primary)] max-w-[180px] truncate" title={dev.name}>{dev.name}</div>
                                            <div className="text-xs text-[var(--glass-text-secondary)] mt-1">最后活跃: {formatDate(dev.lastSeen)}</div>
                                        </div>
                                    </div>
                                    <button className="text-xs text-red-500 hover:text-red-400 border border-red-500/20 px-3 py-1.5 rounded-lg hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100">
                                        下线
                                    </button>
                                </div>
                            ))}
                            {devices.length === 0 && (
                                <div className="col-span-2 text-center py-12 text-[var(--glass-text-tertiary)] glass-panel">
                                    <Monitor size={48} className="mx-auto mb-4 opacity-20"/>
                                    暂无设备记录
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserDetailsModal;
