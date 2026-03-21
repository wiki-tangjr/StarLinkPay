import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import { useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, ShoppingBag, LogOut, Menu, X, 
  Wallet, Copy, Activity, User, Briefcase, Settings, Shield,
  Bell, BellOff, CheckCheck, VolumeX, Volume2, Trash2, Zap, CheckCircle, AlertCircle, Info
} from 'lucide-react';
import '../styles/glass.css';

// Tabs
import OverviewTab from './admin/tabs/OverviewTab';
import OrdersTab from './admin/tabs/OrdersTab';
import UsersTab from './admin/tabs/UsersTab';
import FishActivityTab from '../components/dashboard/FishActivityTab';
import DistributionTab from './agent/tabs/DistributionTab';
import WithdrawalTab from './agent/tabs/WithdrawalTab';
import AgentQueueTab from './agent/tabs/AgentQueueTab';
import UserDetailModal from '../components/dashboard/UserDetailModal';
import { getAvatarUrl } from '../utils/adminUtils';

const AgentDashboard = () => {
  const { user, logout, updateProfile } = useAuth();
  const { toast, showConfirm } = useUI();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [viewingUser, setViewingUser] = useState(null);
  
  // Data State (Full DB)
  const [usersDb, setUsersDb] = useState([]);
  const [ordersDb, setOrdersDb] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  
  // Derived State (Agent's Data)
  const [myUsers, setMyUsers] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  
  // Stats
  const [stats, setStats] = useState({
    totalIncome: 0,
    accumulatedConsumption: 0,
    currentFrozen: 0,
    totalOrders: 0,
    totalUsers: 0,
    todayIncome: 0,
    totalAgents: 0,
    totalAgentRebate: 0,
    todayUsers: 0,
    agentOrders: 0,
    pendingRebateWithdrawal: 0
  });

  // Notification State
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const [historyNotifications, setHistoryNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]); 
  const [isMuted, setIsMuted] = useState(() => {
    return localStorage.getItem('agent_notification_muted') === 'true';
  });

  // Refs for change detection
  const lastUsersCountRef = useRef(0);
  const lastOrdersCountRef = useRef(0);
  const lastOrdersChecksumRef = useRef('');
  const lastActivityTimestampRef = useRef(Date.now());

  const referralCode = user?.referralCode || '';
  const referralLink = `${window.location.origin}/register?ref=${referralCode}`;

  useEffect(() => {
    if (!user) return;

    // Load Notification History
    try {
        const history = JSON.parse(localStorage.getItem(`agent_notification_history_${user.id}`) || '[]');
        setHistoryNotifications(history);
        setUnreadCount(history.filter(n => !n.read).length);
    } catch (e) {}

    // Init refs
    try {
        const allUsers = JSON.parse(localStorage.getItem('site_users_db') || '[]');
        const mySubordinates = allUsers.filter(u => u.referrerId === user.id || u.invitationCode === user.referralCode);
        lastUsersCountRef.current = mySubordinates.length;

        const allOrders = JSON.parse(localStorage.getItem('site_orders_db') || '[]');
        const myUserIds = new Set(mySubordinates.map(u => u.id));
        const mySubOrders = allOrders.filter(o => myUserIds.has(o.userId));
        lastOrdersCountRef.current = mySubOrders.length;
        lastOrdersChecksumRef.current = JSON.stringify(mySubOrders);
    } catch(e) {}

    const loadData = async () => {
      try {
        // Fetch Agent's isolated data from API
        const res = await fetch(`/api/agent/${user.id}/dashboard-data`);
        if (!res.ok) throw new Error('Failed to fetch dashboard data');
        
        const { users: agentUsers, orders: agentOrders } = await res.json();
        
        // Also load products/categories for display (these are public/global)
        const productsRes = await fetch('/api/products');
        const categoriesRes = await fetch('/api/categories');
        
        if (productsRes.ok) setProducts(await productsRes.json());
        if (categoriesRes.ok) setCategories(await categoriesRes.json());

        // Update State
        setMyUsers(agentUsers);
        setMyOrders(agentOrders);

        // --- Notification Logic ---
        
        // 1. Check New Users
        if (agentUsers.length > lastUsersCountRef.current) {
            const diff = agentUsers.length - lastUsersCountRef.current;
            // Assuming new users are appended or we can find them by ID if sorted differently.
            // For simplicity, let's just check if count increased.
            // Ideally backend returns sorted, or we sort by createdAt.
            const sortedUsers = [...agentUsers].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            const latestUser = sortedUsers[0];
            
            // Only notify if it's actually recent (e.g. within last minute) to avoid spam on reload
            if (latestUser && (Date.now() - new Date(latestUser.createdAt).getTime() < 60000)) {
                 if (diff === 1) {
                    addNotification('新用户注册', `您的下级用户 ${latestUser.username} (ID: ${latestUser.id}) 刚刚注册了账号`, 'info');
                    toast.success(`🎉 下级用户 ${latestUser.username} 注册成功!`);
                }
            }
            lastUsersCountRef.current = agentUsers.length;
        } else if (agentUsers.length !== lastUsersCountRef.current) {
            lastUsersCountRef.current = agentUsers.length;
        }

        // 2. Check New Orders
        const currentChecksum = JSON.stringify(agentOrders.map(o => o.id)); // Simple checksum of IDs
        if (currentChecksum !== lastOrdersChecksumRef.current) {
            if (agentOrders.length > lastOrdersCountRef.current) {
                const sortedOrders = [...agentOrders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                const latestOrder = sortedOrders[0];
                
                if (latestOrder && (Date.now() - new Date(latestOrder.createdAt).getTime() < 60000)) {
                     addNotification('新订单提醒', `下级用户 ${latestOrder.username} 提交了新订单 (￥${latestOrder.amount})`, 'info');
                     toast.success(`💰 下级订单: ￥${latestOrder.amount}`);
                }
            }
            lastOrdersCountRef.current = agentOrders.length;
            lastOrdersChecksumRef.current = currentChecksum;
        }

        // 3. Check User Activity (Optional: Needs backend support for activity log)
        // For now, skipping localStorage activity check as it's not isolated.
        
        // --- End Notification Logic ---

        // 3. Calculate Stats (Dynamic Commission)
        const commissionRate = (user.commissionRate || 30) / 100;
        
        const successOrders = agentOrders.filter(o => o.status === 'success');
        
        // Total Income (Commission)
        const totalIncome = successOrders.reduce((sum, o) => {
             if (o.agent_profit !== undefined && o.agent_profit !== null && parseFloat(o.agent_profit) > 0) {
                 return sum + parseFloat(o.agent_profit);
             }
             return sum + (parseFloat(o.amount || 0) * commissionRate);
        }, 0);
        
        // Today Income
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const todayIncome = successOrders
            .filter(o => new Date(o.createdAt).getTime() >= startOfDay)
            .reduce((sum, o) => {
                 if (o.agent_profit !== undefined && o.agent_profit !== null && parseFloat(o.agent_profit) > 0) {
                     return sum + parseFloat(o.agent_profit);
                 }
                 return sum + (parseFloat(o.amount || 0) * commissionRate);
            }, 0);

        // Accumulated Consumption (Total Order Amount of Subordinates)
        const accumulatedConsumption = successOrders.reduce((sum, o) => sum + parseFloat(o.amount || 0), 0);

        // Current Frozen (Pending Orders Amount)
        const currentFrozen = agentOrders
            .filter(o => ['pending', 'processing', 'recharging'].includes(o.status))
            .reduce((sum, o) => sum + parseFloat(o.amount || 0), 0);

        // Today Users
        const todayUsers = agentUsers.filter(u => new Date(u.createdAt).getTime() >= startOfDay).length;

        setStats({
            totalIncome, // Agent's Commission
            accumulatedConsumption, // Users' Spend
            currentFrozen,
            totalOrders: agentOrders.length,
            totalUsers: agentUsers.length,
            todayIncome,
            todayUsers,
            // Admin specific stats can be 0 or irrelevant
            totalAgents: 0,
            totalAgentRebate: 0,
            agentOrders: 0,
            pendingRebateWithdrawal: parseFloat(user.balance) || 0 // Agent Balance
        });

      } catch (e) {
        console.error("Failed to load data", e);
      }
    };

    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, [user, navigate, referralCode]);

  // Notification Helpers
  const toggleMute = () => {
      const newState = !isMuted;
      setIsMuted(newState);
      localStorage.setItem('agent_notification_muted', newState);
      toast.success(newState ? '已开启静音模式' : '已关闭静音模式');
  };

  const addNotification = (title, message, type = 'info') => {
      const id = Date.now();
      const newNotification = {
          id,
          title,
          message,
          type,
          timestamp: new Date().toISOString(),
          read: false,
          icon: type === 'visit' ? <Zap className="text-yellow-400" size={18} /> : 
                type === 'click' ? <CheckCircle className="text-blue-400" size={18} /> : 
                <Info className="text-blue-400" size={18} />
      };
      
      // Update History - Persisted per user
      setHistoryNotifications(prev => {
          const updated = [newNotification, ...prev].slice(0, 50);
          localStorage.setItem(`agent_notification_history_${user.id}`, JSON.stringify(updated));
          return updated;
      });
      setUnreadCount(prev => prev + 1);
      
      if (isMuted) return;

      setNotifications(prev => [newNotification, ...prev].slice(0, 3));

      // Auto dismiss toast
      setTimeout(() => {
          setNotifications(prev => prev.filter(n => n.id !== id));
      }, 5000);
  };

  const markAllAsRead = () => {
      const updated = historyNotifications.map(n => ({ ...n, read: true }));
      setHistoryNotifications(updated);
      setUnreadCount(0);
      localStorage.setItem(`agent_notification_history_${user.id}`, JSON.stringify(updated));
  };

  const clearNotifications = () => {
      if(window.confirm('确定清空所有通知记录吗？')) {
          setHistoryNotifications([]);
          setUnreadCount(0);
          localStorage.setItem(`agent_notification_history_${user.id}`, '[]');
      }
  };

  // Data Update Handlers (Merge Strategy)
  const handleUpdateMyUsers = (newMyUsers) => {
      // We need to update the FULL DB, not just overwrite with myUsers
      // Strategy: Remove old versions of my users from full DB, add new versions
      const otherUsers = usersDb.filter(u => !(u.referrerId === user.id || u.invitationCode === referralCode));
      
      // Ensure new users are properly bound if created
      const validatedNewUsers = newMyUsers.map(u => ({
          ...u,
          referrerId: u.referrerId || user.id, // Ensure referrerId is set
          invitationCode: u.invitationCode || referralCode
      }));

      const mergedUsers = [...otherUsers, ...validatedNewUsers];
      localStorage.setItem('site_users_db', JSON.stringify(mergedUsers));
      setUsersDb(mergedUsers);
      setMyUsers(validatedNewUsers);
      
      // Force reload to ensure consistency
      window.dispatchEvent(new Event('storage'));
  };

  const handleUpdateMyOrders = (newMyOrders) => {
      // Similar logic for orders
      // Identify orders belonging to my users
      const myUserIds = new Set(myUsers.map(u => u.id));
      const otherOrders = ordersDb.filter(o => !myUserIds.has(o.userId));
      
      const mergedOrders = [...otherOrders, ...newMyOrders];
      localStorage.setItem('site_orders_db', JSON.stringify(mergedOrders));
      setOrdersDb(mergedOrders);
      setMyOrders(newMyOrders);
      
      window.dispatchEvent(new Event('storage'));
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('复制成功');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleWithdrawSuccess = async (amount, address) => {
    // 1. Create Withdrawal Record
    const withdrawals = JSON.parse(localStorage.getItem('site_withdrawals_db') || '[]');
    const newWithdrawal = {
        id: Date.now(),
        userId: user.id,
        username: user.username,
        amount: amount,
        status: 'pending',
        method: 'USDT',
        address: address, // Save the address
        createdAt: new Date().toISOString()
    };
    withdrawals.unshift(newWithdrawal);
    localStorage.setItem('site_withdrawals_db', JSON.stringify(withdrawals));

    // 2. Deduct Balance
    await updateProfile({ balance: 0 }); // Assuming full withdrawal for now, logic in tab handles check
    // Wait, the tab logic handles amount check, but we need to deduct specific amount
    // The previous logic was clearing all balance. Let's fix this to deduct specific amount.
    // Actually, updateProfile merges. So we need current balance - amount.
    // But since `updateProfile` reads from DB, we can just pass the new balance if we knew it.
    // However, for consistency, let's just trigger a reload or rely on the tab to handle UI state
    // Re-reading user balance is safer.
    
    // Let's refine: We need to deduct `amount` from current balance.
    // Since `user` object might be slightly stale if not updated, let's trust the `amount` passed is valid
    // and let `updateProfile` handle the DB read-modify-write if possible, but `updateProfile` takes new state.
    // So we should read DB here.
    
    const usersDb = JSON.parse(localStorage.getItem('site_users_db') || '[]');
    const currentUser = usersDb.find(u => u.id === user.id);
    if (currentUser) {
        currentUser.balance = parseFloat((currentUser.balance - amount).toFixed(2));
        // Update DB
        usersDb[usersDb.findIndex(u => u.id === user.id)] = currentUser;
        localStorage.setItem('site_users_db', JSON.stringify(usersDb));
        
        // Update Session
        await updateProfile({ balance: currentUser.balance });
    }

    toast.success('提现申请已提交，请联系管理员审核');
    
    // Force reload to update UI immediately
    window.dispatchEvent(new Event('storage'));
  };

  if (!user) return null;

  const menuItems = [
    { id: 'overview', label: '数据概览', icon: LayoutDashboard },
    { id: 'queue-management', label: '排单管理', icon: Settings },
    { id: 'orders', label: '订单记录', icon: ShoppingBag },
    { id: 'distribution', label: '分销中心', icon: Briefcase },
    { id: 'withdrawal', label: '资金提现', icon: Wallet },
    { id: 'fish-activity', label: '鱼儿活动', icon: Activity },
    { id: 'users', label: '下级用户', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-[var(--glass-bg-base)] text-[var(--glass-text-primary)] font-sans flex transition-colors duration-300">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50 w-64 glass-panel border-r border-[var(--glass-border-outer)] transform transition-transform duration-300 ease-in-out rounded-none
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="h-full flex flex-col">
          {/* Logo Area */}
          <div className="p-6 border-b border-[var(--glass-border-outer)] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20">
                <Shield size={20} />
              </div>
              <span className="text-xl font-bold text-[var(--glass-text-primary)] tracking-tight">代理后台</span>
            </div>
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]"
            >
              <X size={20} />
            </button>
          </div>

          {/* User Info */}
          <div className="p-6 border-b border-[var(--glass-border-outer)] bg-[var(--glass-bg)]/30">
            <div className="bg-gradient-to-br from-blue-500/5 to-indigo-500/5 rounded-2xl p-4 border border-blue-500/10 mb-2">
                <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-0.5 shadow-lg shadow-blue-500/20">
                    <div className="w-full h-full rounded-full overflow-hidden bg-black">
                        <img src={getAvatarUrl(user.avatar, user.username)} alt={user.username} className="w-full h-full object-cover" />
                    </div>
                </div>
                <div className="flex-1 min-w-0">
                    <h3 className="text-[var(--glass-text-primary)] font-bold truncate text-xl mb-2">{user.username}</h3>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-500 border border-blue-500/20 font-bold tracking-wide">
                        核心代理
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-500 border border-purple-500/20 font-mono font-bold">
                        返利比例：{user.commissionRate || 30}%
                        </span>
                    </div>
                </div>
                </div>
                <div className="flex flex-col gap-3">
                    <div className="bg-[var(--glass-bg-base)]/40 rounded-xl p-3 border border-[var(--glass-border-outer)] flex items-center justify-between transition-all hover:bg-[var(--glass-bg-base)]/60 group">
                        <div>
                            <p className="text-xs font-medium text-[var(--glass-text-secondary)] mb-0.5 uppercase tracking-wider">今日收益</p>
                            <div className="flex items-baseline gap-1">
                                <p className="text-lg font-bold text-green-500 font-mono tracking-tight group-hover:scale-105 transition-transform origin-left">{stats.todayIncome.toFixed(2)}</p>
                                <span className="text-[10px] font-bold text-green-500/60">USDT</span>
                            </div>
                        </div>
                        <div className="p-2 rounded-lg bg-green-500/5 border border-green-500/10">
                            <Wallet size={18} className="text-green-500" />
                        </div>
                    </div>
                    <div className="bg-[var(--glass-bg-base)]/40 rounded-xl p-3 border border-[var(--glass-border-outer)] flex items-center justify-between transition-all hover:bg-[var(--glass-bg-base)]/60 group">
                        <div>
                             <p className="text-xs font-medium text-[var(--glass-text-secondary)] mb-0.5 uppercase tracking-wider">下级人数</p>
                             <div className="flex items-baseline gap-1">
                                <p className="text-lg font-bold text-blue-500 font-mono tracking-tight group-hover:scale-105 transition-transform origin-left">{stats.totalUsers}</p>
                                <span className="text-[10px] font-bold text-blue-500/60">人</span>
                             </div>
                        </div>
                        <div className="p-2 rounded-lg bg-blue-500/5 border border-blue-500/10">
                             <Users size={18} className="text-blue-500" />
                        </div>
                    </div>
                </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
            {menuItems.map(item => (
                <button
                key={item.id}
                onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                    activeTab === item.id 
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30 font-bold' 
                    : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)]'
                }`}
                >
                <item.icon size={18} className={`transition-transform duration-200 ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'}`} />
                <span className="font-medium">{item.label}</span>
                </button>
            ))}
          </nav>

          {/* Footer Actions */}
          <div className="p-4 border-t border-[var(--glass-border-outer)] space-y-2">
             <div className="px-4 py-3 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] mb-2">
                <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-[var(--glass-text-secondary)]">邀请码</span>
                    <button onClick={() => handleCopy(referralCode)} className="text-[var(--glass-text-secondary)] hover:text-blue-500">
                        <Copy size={12} />
                    </button>
                </div>
                <div className="font-mono font-bold text-lg text-[var(--glass-text-primary)] tracking-widest text-center">
                    {referralCode}
                </div>
             </div>

            <button 
              onClick={() => navigate('/dashboard')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] transition-colors"
            >
              <User size={18} />
              <span className="font-medium">返回用户中心</span>
            </button>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <LogOut size={18} />
              <span className="font-medium">退出登录</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
         {/* Background Decoration */}
        <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-blue-500/5 to-transparent pointer-events-none"></div>

        {/* Top Header */}
        <header className="h-16 glass-panel border-b border-[var(--glass-border-outer)] flex items-center justify-between px-4 lg:px-8 rounded-none sticky top-0 z-40 backdrop-blur-xl bg-[var(--glass-bg-base)]/80">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors rounded-lg hover:bg-[var(--glass-border-outer)]"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-lg font-bold text-[var(--glass-text-primary)] hidden sm:flex items-center gap-2">
              {menuItems.find(i => i.id === activeTab)?.icon && React.createElement(menuItems.find(i => i.id === activeTab).icon, { size: 20, className: 'text-blue-500' })}
              {menuItems.find(i => i.id === activeTab)?.label}
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Notification Center */}
            <div className="relative">
                <button 
                    onClick={() => setShowNotificationCenter(!showNotificationCenter)}
                    className="p-2 relative text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--glass-border-outer)] rounded-lg transition-colors"
                >
                    {isMuted ? <BellOff size={20} /> : <Bell size={20} />}
                    {unreadCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>
                    )}
                </button>

                {/* Notification Dropdown */}
                {showNotificationCenter && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setShowNotificationCenter(false)}></div>
                        <div className="absolute right-0 mt-3 w-80 sm:w-96 glass-panel border border-[var(--glass-border-outer)] rounded-2xl shadow-2xl z-50 overflow-hidden animate-fade-in-up bg-[var(--glass-bg-base)] backdrop-blur-xl">
                            <div className="flex items-center justify-between p-4 border-b border-[var(--glass-border-outer)] bg-[var(--glass-bg)]/50">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-[var(--glass-text-primary)]">通知中心</h3>
                                    {unreadCount > 0 && (
                                        <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">{unreadCount}</span>
                                    )}
                                </div>
                                <div className="flex items-center gap-1">
                                    <button 
                                        onClick={toggleMute}
                                        title={isMuted ? "开启声音" : "静音"}
                                        className={`p-1.5 rounded-lg transition-colors ${isMuted ? 'text-red-400 bg-red-400/10' : 'text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)]'}`}
                                    >
                                        {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                                    </button>
                                    <button 
                                        onClick={markAllAsRead}
                                        title="全部已读"
                                        className="p-1.5 text-[var(--glass-text-secondary)] hover:text-blue-400 hover:bg-[var(--glass-border-outer)] rounded-lg transition-colors"
                                    >
                                        <CheckCheck size={16} />
                                    </button>
                                    <button 
                                        onClick={clearNotifications}
                                        title="清空记录"
                                        className="p-1.5 text-[var(--glass-text-secondary)] hover:text-red-400 hover:bg-[var(--glass-border-outer)] rounded-lg transition-colors"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                            <div className="max-h-[60vh] overflow-y-auto custom-scrollbar p-2 space-y-2">
                                {historyNotifications.length === 0 ? (
                                    <div className="py-12 text-center text-[var(--glass-text-tertiary)] flex flex-col items-center gap-3">
                                        <BellOff size={32} className="opacity-20" />
                                        <p className="text-sm">暂无通知消息</p>
                                    </div>
                                ) : (
                                    historyNotifications.map(notification => (
                                        <div 
                                            key={notification.id} 
                                            className={`group relative p-3 rounded-xl border transition-all hover:scale-[1.02] active:scale-[0.98] cursor-default ${
                                                notification.read 
                                                ? 'bg-transparent border-transparent hover:bg-[var(--glass-border-outer)]/30' 
                                                : 'bg-[var(--glass-bg)] border-[var(--glass-border-outer)] shadow-sm'
                                            }`}
                                        >
                                            <div className="flex gap-3">
                                                <div className={`mt-1 p-2 rounded-lg h-fit ${
                                                    notification.read ? 'bg-gray-500/10 grayscale opacity-50' : 'bg-[var(--glass-bg-base)] shadow-inner'
                                                }`}>
                                                    {notification.icon}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start mb-1">
                                                        <h4 className={`text-sm font-bold truncate pr-2 ${notification.read ? 'text-[var(--glass-text-secondary)]' : 'text-[var(--glass-text-primary)]'}`}>
                                                            {notification.title}
                                                        </h4>
                                                        <span className="text-[10px] text-[var(--glass-text-tertiary)] whitespace-nowrap">
                                                            {new Date(notification.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                    <p className={`text-xs line-clamp-2 ${notification.read ? 'text-[var(--glass-text-tertiary)]' : 'text-[var(--glass-text-secondary)]'}`}>
                                                        {notification.message}
                                                    </p>
                                                </div>
                                            </div>
                                            {!notification.read && (
                                                <div className="absolute top-3 right-3 w-2 h-2 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.6)]"></div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>

             <div className="flex items-center gap-2 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] px-3 py-1.5 rounded-full shadow-sm">
                <Wallet size={14} className="text-green-500" />
                <span className="text-xs text-[var(--glass-text-secondary)]">可提现:</span>
                <span className="font-mono font-bold text-[var(--glass-text-primary)]">{stats.pendingRebateWithdrawal.toFixed(2)}</span>
             </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-2 md:px-[50px] relative z-10 custom-scrollbar">
          <div className="w-full space-y-4 md:space-y-6">
            {activeTab === 'overview' && (
                <OverviewTab 
                    stats={stats} 
                    ordersDb={myOrders} 
                    usersDb={myUsers} 
                    products={[]} // Not needed for charts
                    categories={[]} // Not needed for charts
                    setActiveTab={setActiveTab}
                    incomeCalculator={(order) => parseFloat(order.amount || 0) * ((user.commissionRate || 30) / 100)}
                    isAgent={true}
                />
            )}
            
            {activeTab === 'queue-management' && (
                <AgentQueueTab 
                    user={user}
                    myUsers={myUsers}
                    products={products}
                    categories={categories}
                />
            )}

            {activeTab === 'orders' && (
                <OrdersTab 
                    ordersDb={myOrders}
                    setOrdersDb={handleUpdateMyOrders} // Pass wrapped setter
                    usersDb={myUsers}
                    setUsersDb={handleUpdateMyUsers} // Pass wrapped setter for user updates if any
                    logAdminAction={() => {}} // Agents don't log to admin logs
                    products={[]} 
                    categories={[]}
                    readOnly={true} // Agents can only view orders
                />
            )}

            {activeTab === 'distribution' && (
                <DistributionTab 
                    myUsers={myUsers}
                    myOrders={myOrders}
                    commissionRate={(user.commissionRate || 30) / 100}
                />
            )}

            {activeTab === 'withdrawal' && (
                <WithdrawalTab 
                    balance={stats.pendingRebateWithdrawal}
                    onWithdrawSuccess={handleWithdrawSuccess}
                />
            )}

            {activeTab === 'fish-activity' && (
                <FishActivityTab role="agent" currentUser={user} />
            )}

            {activeTab === 'users' && (
                <UsersTab 
                    usersDb={myUsers}
                    setUsersDb={handleUpdateMyUsers}
                    setViewingUser={setViewingUser} 
                    defaultReferrerId={user.id} // Auto-bind new users to this agent
                    isAgent={true}
                />
            )}
            
            {/* User Detail Modal */}
            {viewingUser && (
                <UserDetailModal 
                    user={viewingUser} 
                    onClose={() => setViewingUser(null)} 
                />
            )}
          </div>
        </div>

      {/* Toast Notifications */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-3 pointer-events-none">
        {notifications.map(n => (
            <div 
                key={n.id}
                className="pointer-events-auto w-80 glass-panel border border-[var(--glass-border-outer)] p-4 rounded-xl shadow-[var(--glass-shadow-lg)] animate-slide-in-right flex gap-3 items-start bg-[var(--glass-bg-base)]/95 backdrop-blur-md"
            >
                <div className="p-2 bg-[var(--glass-bg)] rounded-lg shadow-inner">
                    {n.icon}
                </div>
                <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-1">{n.title}</h4>
                    <p className="text-xs text-[var(--glass-text-secondary)] leading-relaxed">{n.message}</p>
                </div>
                <button 
                    onClick={() => setNotifications(prev => prev.filter(item => item.id !== n.id))}
                    className="text-[var(--glass-text-tertiary)] hover:text-[var(--glass-text-primary)] transition-colors -mr-1 -mt-1 p-1"
                >
                    <X size={14} />
                </button>
            </div>
        ))}
      </div>
      </main>
    </div>
  );
};

export default AgentDashboard;
