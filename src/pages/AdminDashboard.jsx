import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useConfig } from '../context/ConfigContext';
// Hardcoded nicknames to avoid import issues
const defaultNicknames = [
  "拾光", "Kevin", "奶油泡芙", "Luna", "月色真美", "Jason", "代码搬砖工", "归零", "Sophie", "晚风微凉", 
  "Leo", "星河鹭起", "梦想家", "Bella", "快乐的小青蛙", "沉星", "Allen", "孤勇者", "半杯薄荷糖", "Chloe", 
  "远方不远", "落日弥漫的橘", "Steven", "浅酌", "清风徐来", "Coco", "暴躁小萝莉", "此间少年", "Ryan", "人间不值得", 
  "雾隐", "Grace", "一只大肥猫", "云端漫步", "Eric", "努力搞钱", "不吃香菜", "Daisy", "墨染", "顺其自然", 
  "Fiona", "深海里的星星", "好运连连", "拂晓", "Alice", "熬夜冠军", "夏天的风", "Jack", "心向往之", "随风而行", 
  "Sunny", "极简主义", "橘子汽水", "Jerry", "平安喜乐", "碎月", "Emma", "山河入梦", "吃不饱的猪", "Andy", 
  "保持理智", "青灯", "Olivia", "这里的山路十八弯", "逐光", "Tom", "小鱼干", "微醺时刻", "Zoe", "风继续吹", 
  "惊鸿", "David", "柠檬精", "未来可期", "Vicky", "云卷云舒", "离歌", "全村的希望", "Peter", "温柔半两", 
  "恰好心动", "栖迟", "Sarah", "脆皮大学生", "往事随风", "Leo", "春暖花开", "断桥", "Ivy", "摸鱼大师", 
  "眼里有星辰", "保持热爱", "弦音", "Tony", "马路杀手", "诗和远方", "Linda", "知足常乐", "予安", "Michael", 
  "幼儿园扛把子", "似水流年", "Tina", "天道酬勤", "烟波", "没头脑", "Alex", "浮光掠影", "万事如意", "破晓", 
  "Emily", "资深咸鱼", "岁月静好", "大器晚成", "寒潭", "Betty", "快乐喷泉", "一叶知秋", "Chris", "宁静致远", 
  "孤影", "智商掉线", "Cathy", "半城烟沙", "厚德载物", "潮汐", "Daniel", "气质这块", "纸短情长", "顺风顺水", 
  "枯叶", "Echo", "别理我", "南风知我意", "平常心", "乐多", "Frank", "我还没醒", "浅笑安然", "勇往直前", 
  "团子", "George", "反向走位", "醉清风", "乘风破浪", "啾啾", "Helen", "我很忙", "繁花落尽", "执着", 
  "Iris", "栗子", "搬砖小哥", "且听风吟", "凯旋", "Justin", "乖乖", "路边摊摊主", "烟雨平生", "进击的小强", 
  "憨憨", "Judy", "单身狗粮", "孤芳自赏", "展翅", "闹闹", "Ken", "我是一颗小豆芽", "暮色微凉", "超越", 
  "旺仔", "Lily", "猪突猛进", "锦书", "奋斗者", "Mark", "脆脆", "躺平人生", "离殇", "满格", 
  "Nancy", "萌酱", "半分清醒", "寻觅", "Oscar", "冲鸭", "糖醋", "绝绝子", "守望", "锦鲤", 
  "Paul", "考拉", "这里的空气很清新", "清澈", "万事顺意", "胖虎", "Rose", "低调的奢华", "灵犀", "加油站", 
  "泡芙", "Sam", "奥特曼打怪兽", "阡陌", "奋斗中", "布丁", "Taylor", "隔壁老王", "逍遥", "向阳而生", 
  "嘟嘟", "Victor", "别cue我", "琴心", "努力鸭", "歪歪", "Wendy", "精神小伙", "剑意", "追梦人", 
  "甜筒", "Yoyo", "快乐星球", "寒烟", "不负韶华", "奶茶", "Aaron", "不高兴", "墨韵", "向上爬", 
  "果冻", "社会摇", "舒卷", "Bonnie", "阳光灿烂", "朵朵", "帅到掉渣", "飞羽", "Charles", "启航", 
  "糯米", "贫民窟女孩", "凌云", "Doris", "破茧成蝶", "卷卷", "五音不全", "沧海", "堅強", "Edward", 
  "麦兜", "这里的风景不错", "拾荒者", "自律", "Flora", "哆啦", "别看我", "寻梦", "蜕变", "饭团", 
  "Gigi", "又是新的一天", "卓越", "柚子", "Henry", "带我去旅行", "稳赢", "仙草", "Joy", "晚安世界", 
  "巅峰", "Kelly", "Louis", "Mandy", "Nick", "Owen", "Penny", "Quinn", "Richard", "Sherry", 
  "Tiffany", "Una", "Vivian", "William", "Xavier", "Yvonne", "Zack"
];
import { useAdminAuth } from '../context/AdminAuthContext';
import { useUI } from '../context/UIContext';
import {
  LayoutDashboard, Users as UsersIcon, ShoppingBag, Settings,
  LogOut, Shield, Plus, X, Edit, Trash2,
  ChevronRight, ChevronLeft,
  CheckCircle, Clock, AlertCircle, Menu, Zap, Image as ImageIcon,
  DollarSign, HelpCircle, ChevronDown, Package, Tags, Layers, Gauge, Globe, ClipboardList,
  ChevronsLeft, ChevronsRight,
  MessageSquare, Briefcase, Bell, BellOff, CheckCheck, VolumeX, Volume2, Info, Wallet, Activity, Lock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar
} from 'recharts';
import AdminChat from '../components/AdminChat';

import '../styles/glass.css';

// Imported Components
import CustomSelect from './admin/components/CustomSelect';
import UserDetailsModal from './admin/components/UserDetailsModal';
import EditUserModal from './admin/components/EditUserModal';

import TutorialsTab from './admin/tabs/TutorialsTab';


// Imported Tabs
import OverviewTab from './admin/tabs/OverviewTab';
import UsersTab from './admin/tabs/UsersTab';
import AgentApplicationsTab from './admin/tabs/AgentApplicationsTab';
import AgentsTab from './admin/tabs/AgentsTab';
import OrdersTab from './admin/tabs/OrdersTab';
import QueueManagementTab from './admin/tabs/QueueManagementTab';
import WithdrawalManagementTab from './admin/tabs/WithdrawalManagementTab';
import FishActivityTab from '../components/dashboard/FishActivityTab';

// Utils
import { formatDate, getMockLocation, isUserOnline as checkUserOnline, getAvatarUrl } from '../utils/adminUtils';

// --- Components ---

const SidebarItem = ({ 
    id, 
    icon: Icon, 
    label, 
    hasSubmenu = false, 
    submenuItems = [], 
    badge = null,
    activeTab,
    setActiveTab,
    setIsMobileMenuOpen
}) => {
    // Determine if submenu should be active
    const isSubmenuActive = hasSubmenu && submenuItems.some(item => activeTab === item.id || activeTab.startsWith(item.id + '-'));
    const isActive = activeTab === id || isSubmenuActive;
    
    // State for expansion
    const [isExpanded, setIsExpanded] = useState(isSubmenuActive);

    // Update expansion state when active tab changes
    useEffect(() => {
        if (isSubmenuActive) {
            setIsExpanded(true);
        }
    }, [isSubmenuActive]);

    return (
      <div className="w-full mb-2">
        <button
          onClick={() => {
             if (hasSubmenu) {
                 setIsExpanded(!isExpanded);
             } else {
                 setActiveTab(id);
                 setIsMobileMenuOpen(false);
             }
          }}
          className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group relative overflow-hidden ${
            isActive
              ? 'bg-[var(--glass-accent)]/10 text-[var(--glass-accent)] shadow-[var(--glass-shadow-sm)]' 
              : 'hover:bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]'
          }`}
        >
          {/* Active Indicator Bar (iOS style) */}
          {isActive && <div className="absolute left-0 top-3 bottom-3 w-1 bg-[var(--glass-accent)] rounded-r-full"></div>}
          
          <div className="flex items-center space-x-3.5 relative z-10 flex-1 pl-2">
            <div className={`p-1.5 rounded-xl transition-all duration-300 ${isActive ? 'bg-[var(--glass-accent)] text-white shadow-lg shadow-[var(--glass-accent)]/30' : 'bg-transparent text-current group-hover:scale-110'}`}>
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
            </div>
            <span className={`font-medium tracking-wide text-sm transition-all duration-300 ${isActive ? 'font-bold' : ''}`}>
                {label}
            </span>
            {badge && (
                <span className="ml-auto bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse shadow-lg shadow-red-500/40">
                    {badge}
                </span>
            )}
          </div>
          {hasSubmenu && (
             <ChevronDown size={14} className={`relative z-10 transition-transform duration-300 ${isExpanded ? 'rotate-180 text-[var(--glass-accent)]' : 'text-[var(--glass-text-tertiary)] group-hover:text-[var(--glass-text-primary)]'}`} />
          )}
        </button>
        
        {/* Submenu */}
        <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-96 opacity-100 mt-1' : 'max-h-0 opacity-0'}`}>
            <div className="space-y-1 pl-6 relative">
                {/* Connecting Line */}
                <div className="absolute left-[29px] top-0 bottom-4 w-px bg-gradient-to-b from-[var(--glass-border-inner)] to-transparent"></div>
                
                {submenuItems.map((item, index) => {
                    const isItemActive = activeTab === item.id;
                    return (
                        <button
                            key={item.id}
                            onClick={() => { setActiveTab(item.id); setIsMobileMenuOpen(false); }}
                            className={`relative w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm transition-all duration-200 group/item ml-2 ${
                                isItemActive 
                                    ? 'text-[var(--glass-accent)] bg-[var(--glass-accent)]/5 font-bold shadow-sm' 
                                    : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--glass-border-outer)]'
                            }`}
                            style={{ animationDelay: `${index * 50}ms` }}
                        >
                            <span className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${isItemActive ? 'bg-[var(--glass-accent)] shadow-[0_0_8px_rgba(var(--glass-accent),0.8)] scale-125' : 'bg-[var(--glass-text-tertiary)] group-hover/item:bg-[var(--glass-text-secondary)]'}`}></span>
                            <span className="flex-1 text-left font-medium">{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
      </div>
    );
};

// --- Helpers ---
// (Helpers moved to utils or components)
const AdminDashboard = () => {
  const { 
    products, categories, usdtConfig, adminPath, bannerConfig, faqConfig, footerConfig, feedConfig, registerConfig, referralConfig, contactConfig, updateContactConfig,
    updateProduct, addProduct, deleteProduct, 
    addCategory, updateCategory, deleteCategory,
    tags, addTag, deleteTag,
    updateUsdtConfig, updateAdminPath, 
    updateBannerConfig, updateFaqConfig, updateFooterConfig, updateFeedConfig, updateRegisterConfig, updateReferralConfig,
    basicConfig, updateBasicConfig,
    users: usersDb, setUsers: setUsersDb,
    orders: ordersDb, setOrders: setOrdersDb
  } = useConfig();
  const { admin, adminLogout: logout } = useAdminAuth();
  const user = admin; // Alias for compatibility
  const { toast, showAlert, showConfirm } = useUI();
  const navigate = useNavigate();

  const [editingUser, setEditingUser] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('from-pink-500 to-rose-500');

  // Dashboard State
  const [activeTab, setActiveTab] = useState(() => {
      return localStorage.getItem('admin_active_tab') || 'overview';
  });

  // Agent Applications State
  const [agentApplications, setAgentApplications] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);

  useEffect(() => {
      // Load Agent Applications from server config
      const loadApps = async () => {
          try {
              const res = await fetch('/api/config/site_agent_applications');
              if (res.ok) {
                  const data = await res.json();
                  setAgentApplications(Array.isArray(data) ? data : []);
              }
          } catch (e) { console.error("Failed to load agent apps", e); }
      };
      loadApps();
      
      const loadWithdrawals = async () => {
          try {
              const res = await fetch('/api/withdraw');
              if (res.ok) {
                  const data = await res.json();
                  setWithdrawals(data);
              }
          } catch (e) { console.error("Failed to load withdrawals", e); }
      };
      loadWithdrawals();
      const interval = setInterval(loadWithdrawals, 10000); // Poll every 10s
      return () => clearInterval(interval);
  }, []);

  useEffect(() => {
      localStorage.setItem('admin_active_tab', activeTab);
  }, [activeTab]);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [highContrastMode, setHighContrastMode] = useState(false);
  
  // Data State (Managed by ConfigContext)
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

  // Feed Config State (Nicknames + Display Settings)
  const [feedNicknames, setFeedNicknames] = useState([]);
  const [feedProducts, setFeedProducts] = useState([]);
  const [newFeedNickname, setNewFeedNickname] = useState('');
  const [editingFeedNickname, setEditingFeedNickname] = useState(null);
  const [feedNicknameSearch, setFeedNicknameSearch] = useState('');
  const [feedLoading, setFeedLoading] = useState(false);

  // Load feed nicknames from database
  const loadFeedNicknames = async () => {
    try {
      setFeedLoading(true);
      const token = (() => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; site_admin_token=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
      })();

      const res = await fetch('/api/nicknames', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setFeedNicknames(data);
      }
    } catch (e) {
      console.error('Failed to load feed nicknames:', e);
    } finally {
      setFeedLoading(false);
    }
  };

  // Load products for feed
  const loadFeedProducts = async () => {
    try {
      const res = await fetch('/api/products');
      if (res.ok) {
        const data = await res.json();
        setFeedProducts(data);
      }
    } catch (e) {
      console.error('Failed to load feed products:', e);
    }
  };

  // Add feed nickname
  const addFeedNickname = async () => {
    if (!newFeedNickname.trim()) {
      toast.error('请输入昵称');
      return;
    }

    try {
      const token = (() => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; site_admin_token=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
      })();

      const res = await fetch('/api/nicknames', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newFeedNickname.trim() })
      });

      if (res.ok) {
        toast.success('昵称添加成功');
        setNewFeedNickname('');
        loadFeedNicknames();
      } else {
        const error = await res.json();
        toast.error(error.error || '添加失败');
      }
    } catch (e) {
      console.error('Failed to add feed nickname:', e);
      toast.error('添加昵称失败');
    }
  };

  // Update feed nickname
  const updateFeedNickname = async () => {
    if (!editingFeedNickname || !editingFeedNickname.name.trim()) {
      toast.error('请输入昵称');
      return;
    }

    try {
      const token = (() => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; site_admin_token=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
      })();

      const res = await fetch(`/api/nicknames/${editingFeedNickname.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: editingFeedNickname.name.trim() })
      });

      if (res.ok) {
        toast.success('昵称更新成功');
        setEditingFeedNickname(null);
        loadFeedNicknames();
      } else {
        const error = await res.json();
        toast.error(error.error || '更新失败');
      }
    } catch (e) {
      console.error('Failed to update feed nickname:', e);
      toast.error('更新昵称失败');
    }
  };

  // Delete feed nickname
  const deleteFeedNickname = async (id) => {
    if (!confirm('确定要删除这个昵称吗？')) return;

    try {
      const token = (() => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; site_admin_token=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
      })();

      const res = await fetch(`/api/nicknames/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        toast.success('昵称删除成功');
        loadFeedNicknames();
      } else {
        toast.error('删除失败');
      }
    } catch (e) {
      console.error('Failed to delete feed nickname:', e);
      toast.error('删除昵称失败');
    }
  };

  // Load feed data on mount
  useEffect(() => {
    if (activeTab === 'frontend-feed') {
      loadFeedNicknames();
      loadFeedProducts();
    }
  }, [activeTab]);
  useEffect(() => {
      const loadAdminData = async () => {
          if (!admin) return;
          
          const getToken = () => {
              const value = `; ${document.cookie}`;
              const parts = value.split(`; site_admin_token=`);
              if (parts.length === 2) return parts.pop().split(';').shift();
              return null;
          };
          const token = getToken();
          if (!token) return;

          try {
              const usersRes = await fetch('/api/users', {
                  headers: { 'Authorization': `Bearer ${token}` }
              });
              if (usersRes.ok) setUsersDb(await usersRes.json());
              
              const ordersRes = await fetch('/api/orders', {
                  headers: { 'Authorization': `Bearer ${token}` }
              });
              if (ordersRes.ok) setOrdersDb(await ordersRes.json());
          } catch(e) {
              console.error("Failed to load admin data", e);
          }
      };
      
      loadAdminData();
      
      // Optional: Poll for updates every 30 seconds
      const interval = setInterval(loadAdminData, 30000);
      return () => clearInterval(interval);
  }, [admin]);

  // Calculate stats - Memoize this calculation or put in useEffect that depends only on DB
  useEffect(() => {
    // Calculate Stats based on new logic
    const successOrders = ordersDb.filter(o => o.status === 'success');
    
    // 1. Total Income (Accumulated Recharge): Only orders with productId starting with 'recharge-'
    const rechargeOrders = successOrders.filter(o => o.productId && String(o.productId).startsWith('recharge-'));
    const totalIncome = rechargeOrders.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);
    
    // 2. Accumulated Consumption: Success orders NOT starting with 'recharge-'
    const consumptionOrders = successOrders.filter(o => !o.productId || !String(o.productId).startsWith('recharge-'));
    const accumulatedConsumption = consumptionOrders.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);

    // 3. Current Frozen: Pending/Processing/Recharging orders NOT starting with 'recharge-'
    const frozenOrders = ordersDb.filter(o => 
        ['pending', 'processing', 'recharging'].includes(o.status) && 
        (!o.productId || !String(o.productId).startsWith('recharge-'))
    );
    const currentFrozen = frozenOrders.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);
    
    // 4. Today Income: Recharge orders created today
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayTimestamp = today.getTime();
    
    const todayRechargeOrders = rechargeOrders.filter(o => {
        const d = new Date(o.createdAt);
        d.setHours(0,0,0,0);
        return d.getTime() === todayTimestamp;
    });
    const todayIncome = todayRechargeOrders.reduce((acc, curr) => acc + parseFloat(curr.amount || 0), 0);

    // Today Users
    const todayUsers = usersDb.filter(u => {
        const d = new Date(u.createdAt);
        d.setHours(0,0,0,0);
        return d.getTime() === todayTimestamp;
    }).length;

    // Agent Stats
    const agents = usersDb.filter(u => u.role === 'agent');
    const totalAgents = agents.length;
    
    // Agent Orders (Orders where user has a referrer)
    const usersWithReferrer = new Set(usersDb.filter(u => u.referrerId).map(u => u.id));
    const agentOrders = ordersDb.filter(o => usersWithReferrer.has(o.userId)).length;

    // Rebate stats
    const totalRebate = usersDb.reduce((acc, u) => acc + (parseFloat(u.totalRebateEarned || 0)), 0);
    const pendingRebateWithdrawal = usersDb.reduce((acc, u) => acc + (parseFloat(u.rebateBalance || 0)), 0);

    setStats({
        totalIncome,
        accumulatedConsumption,
        currentFrozen,
        todayIncome,
        totalOrders: ordersDb.length,
        totalUsers: usersDb.length,
        totalAgents,
        totalAgentRebate: totalRebate,
        todayUsers,
        agentOrders,
        pendingRebateWithdrawal
    });
  }, [usersDb, ordersDb]);


  // Fish Activity State - Moved to FishActivityTab component


  // Admin Logs State
  const [adminLogs, setAdminLogs] = useState([]);
  const [logsPageSize, setLogsPageSize] = useState(20);
  const [currentLogsPage, setCurrentLogsPage] = useState(1);
  const [logsRetentionDays, setLogsRetentionDays] = useState(30);

  // Helper to log admin actions
  const logAdminAction = (actionType, target, details) => {
      try {
          const newLog = {
              id: Date.now(),
              admin: user?.username || 'admin',
              actionType, // 'create', 'update', 'delete', 'system'
              target, // 'product', 'user', 'order', 'category', 'config'
              details,
              timestamp: new Date().toISOString()
          };
          
          const logs = JSON.parse(localStorage.getItem('site_admin_logs') || '[]');
          const updatedLogs = [newLog, ...logs];
          localStorage.setItem('site_admin_logs', JSON.stringify(updatedLogs));
          
          // If currently viewing logs, update state
          if (activeTab === 'admin-logs') {
              setAdminLogs(updatedLogs);
          }
      } catch (e) {
          console.error("Failed to log admin action", e);
      }
  };

  const cleanupOldLogs = useCallback(() => {
        const logs = JSON.parse(localStorage.getItem('site_admin_logs') || '[]');
        const now = Date.now();
        const retentionMs = logsRetentionDays * 24 * 60 * 60 * 1000;
        const filteredLogs = logs.filter(log => {
            const logTime = new Date(log.timestamp).getTime();
            return (now - logTime) < retentionMs;
        });
        
        if (filteredLogs.length !== logs.length) {
            localStorage.setItem('site_admin_logs', JSON.stringify(filteredLogs));
            setAdminLogs(filteredLogs);
            // We don't log this action to avoid recursion or spam, but in a real system we might log to a system file
        }
  }, [logsRetentionDays]);

  useEffect(() => {
        cleanupOldLogs();
        // Check periodically
        const interval = setInterval(cleanupOldLogs, 60 * 60 * 1000); 
        return () => clearInterval(interval);
  }, [cleanupOldLogs]);

  const handleClearLogs = async () => {
        if (await showConfirm('确定要清空所有操作日志吗？此操作不可恢复。', '清空日志', 'error', '确认清空')) {
            localStorage.setItem('site_admin_logs', '[]');
            setAdminLogs([]);
            // Re-log the clear action itself so the log isn't empty immediately after (optional, but good for audit)
            // But since user asked to clear, maybe empty is better. Let's keep it empty but maybe log to console.
            console.log('Admin logs cleared by user');
            toast.success('操作日志已清空');
        }
  };

  useEffect(() => {
    if (activeTab === 'admin-logs') {
        try {
            const logs = JSON.parse(localStorage.getItem('site_admin_logs') || '[]');
            setAdminLogs(logs);
        } catch (e) {
            console.error("Failed to load admin logs", e);
        }
    }
  }, [activeTab]);

  // Edit States
  const [editingProduct, setEditingProduct] = useState(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '', originalPrice: '', usdtPrice: '', amount: '',
    currency: '抖币', platform: 'douyin', tag: '', description: '', iconUrl: '', isDisplayPrice: false,
    images: [] 
  });
  


  // Config States
  const [newAdminPath, setNewAdminPath] = useState(adminPath);
  
  // Sync local state with context when context updates (e.g. after fetch from server)
  useEffect(() => {
      setNewAdminPath(adminPath);
  }, [adminPath]);

  const [newWallet, setNewWallet] = useState({ address: '', network: 'TRC20', label: '' });

  const handleAddWallet = () => {
      if (!newWallet.address) return toast.error('请输入钱包地址');
      const newId = usdtConfig.wallets && usdtConfig.wallets.length > 0 ? Math.max(...usdtConfig.wallets.map(w => w.id)) + 1 : 1;
      const updatedWallets = [...(usdtConfig.wallets || []), { ...newWallet, id: newId }];
      updateUsdtConfig({ wallets: updatedWallets });
      logAdminAction('update', 'config', `添加收款钱包: ${newWallet.address} (${newWallet.network})`);
      setNewWallet({ address: '', network: 'TRC20', label: '' });
      toast.success('钱包添加成功');
  };

  const handleDeleteWallet = (id) => {
      if (usdtConfig.wallets.length <= 1) return toast.error('至少保留一个收款钱包');
      const updatedWallets = usdtConfig.wallets.filter(w => w.id !== id);
      updateUsdtConfig({ wallets: updatedWallets });
      logAdminAction('update', 'config', `删除收款钱包 ID: ${id}`);
      toast.success('钱包已删除');
  };

  // Category States
  const [editingCategory, setEditingCategory] = useState(null);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategory, setNewCategory] = useState({ name: '', sortOrder: 1, images: [] });
  const [isUploading, setIsUploading] = useState(false);

  // User Management State


  // Initialize & Auth Check
  useEffect(() => {
    if (user && user.role === 'admin') {
      // refreshData(); // Removed redundant call
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate(`/${adminPath}/login`);
  };

  const handleDeleteUser = async (userId) => {
    // window.confirm 在某些环境下会被阻止，直接执行删除
    try {
        const res = await fetch(`/api/users/${userId}`, { 
            method: 'DELETE'
        });
        if (res.ok || res.status === 404) {
            toast.success('用户删除成功');
            window.location.reload();
        } else {
            toast.error('删除失败');
        }
    } catch (e) {
        console.error("Delete user failed", e);
        toast.error('网络错误');
    }
  };

  const handleUpdateUser = async (updatedUser) => {
    const getToken = () => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; site_admin_token=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    };
    const token = getToken();
    if (!token) return toast.error('未授权');

    try {
        const res = await fetch(`/api/users/${updatedUser.id}`, {
            method: 'PUT',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(updatedUser)
        });
        
        if (res.ok) {
            const newUsersDb = usersDb.map(u => u.id === updatedUser.id ? updatedUser : u);
            setUsersDb(newUsersDb);
            
            if (viewingUser && viewingUser.id === updatedUser.id) {
                setViewingUser(updatedUser);
            }
            setEditingUser(null);
            toast.success('用户信息更新成功');
        } else {
            toast.error('更新失败');
        }
    } catch (e) {
        console.error("Update user failed", e);
        toast.error('网络错误');
    }
  };

  // --- Helpers ---

  // Fish Activity State
  // fishActivities, fishPageSize, currentFishPage defined above
  const [showNotificationCenter, setShowNotificationCenter] = useState(false);
  const [historyNotifications, setHistoryNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  // Add notifications state if it is used somewhere
  const [notifications, setNotifications] = useState([]); 
  const [isMuted, setIsMuted] = useState(() => {
    return localStorage.getItem('admin_notification_muted') === 'true';
  });

  useEffect(() => {
    try {
        const history = JSON.parse(localStorage.getItem('admin_notification_history') || '[]');
        setHistoryNotifications(history);
        setUnreadCount(history.filter(n => !n.read).length);
    } catch (e) {}
  }, []);

  const toggleMute = () => {
      const newState = !isMuted;
      setIsMuted(newState);
      localStorage.setItem('admin_notification_muted', newState);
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
      
      // Update History - Always record
      setHistoryNotifications(prev => {
          const updated = [newNotification, ...prev].slice(0, 50);
          localStorage.setItem('admin_notification_history', JSON.stringify(updated));
          return updated;
      });
      setUnreadCount(prev => prev + 1);
      
      // If muted, skip toast and animation
      if (isMuted) return;

      // Update Toast Notifications (Max 3)
      setNotifications(prev => [newNotification, ...prev].slice(0, 3));

      // Trigger animation on the bell icon
      const bell = document.getElementById('notification-bell');
      if (bell) {
          bell.classList.remove('animate-swing');
          void bell.offsetWidth; // trigger reflow
          bell.classList.add('animate-swing');
      }

      // Auto dismiss toast
      setTimeout(() => {
          setNotifications(prev => prev.filter(n => n.id !== id));
      }, 5000);
  };

  const markAllAsRead = () => {
      const updated = historyNotifications.map(n => ({ ...n, read: true }));
      setHistoryNotifications(updated);
      setUnreadCount(0);
      localStorage.setItem('admin_notification_history', JSON.stringify(updated));
  };

  const clearNotifications = () => {
      if(window.confirm('确定清空所有通知记录吗？')) {
          setHistoryNotifications([]);
          setUnreadCount(0);
          localStorage.setItem('admin_notification_history', '[]');
      }
  };

  // 实时数据监控与通知系统
  const lastUsersCountRef = useRef(0);
  const lastOrdersCountRef = useRef(0);
  const lastOrdersChecksumRef = useRef(''); // Add checksum ref
  const lastActivityTimestampRef = useRef(Date.now());

  useEffect(() => {
    // 初始化计数器状态
    const initState = () => {
        try {
            const users = JSON.parse(localStorage.getItem('site_users_db') || '[]');
            lastUsersCountRef.current = users.length;
            
            const orders = JSON.parse(localStorage.getItem('site_orders_db') || '[]');
            lastOrdersCountRef.current = orders.length;
            lastOrdersChecksumRef.current = JSON.stringify(orders); // Init checksum

            const activity = JSON.parse(localStorage.getItem('site_latest_activity') || 'null');
            if (activity) lastActivityTimestampRef.current = activity.timestamp;
        } catch(e) {}
    };
    initState();

    const checkForUpdates = () => {
        try {
            // 1. 检查新用户注册
            const users = JSON.parse(localStorage.getItem('site_users_db') || '[]');
            if (users.length > lastUsersCountRef.current) {
                const diff = users.length - lastUsersCountRef.current;
                const latestUser = users[users.length - 1];
                
                if (diff === 1) {
                    addNotification('新用户注册', `用户 ${latestUser.username} (ID: ${latestUser.id}) 刚刚注册了账号`, 'info');
                    toast.success(`🎉 新用户 ${latestUser.username} 注册成功!`);
                }
                lastUsersCountRef.current = users.length;
                setUsersDb(users); // 同步列表状态
            } else if (users.length !== lastUsersCountRef.current) {
                lastUsersCountRef.current = users.length;
                setUsersDb(users); // 同步删除或其他变更
            }

            // 2. 检查新订单 (Improved logic with checksum)
            const orders = JSON.parse(localStorage.getItem('site_orders_db') || '[]');
            const currentChecksum = JSON.stringify(orders);
            
            if (currentChecksum !== lastOrdersChecksumRef.current) {
                // Check if it's a new order
                if (orders.length > lastOrdersCountRef.current) {
                    const latestOrder = orders[0]; // 假设新订单在头部 (unshift)
                    addNotification('新订单提醒', `用户 ${latestOrder.username} 提交了新订单 (￥${latestOrder.amount})`, 'info');
                    toast.success(`💰 收到新订单: ￥${latestOrder.amount}`);
                }
                
                lastOrdersCountRef.current = orders.length;
                lastOrdersChecksumRef.current = currentChecksum;
                setOrdersDb(orders);
            }

            // 3. 检查用户活动 (访问/点击)
            const activity = JSON.parse(localStorage.getItem('site_latest_activity') || 'null');
            if (activity && activity.timestamp > lastActivityTimestampRef.current) {
                // 忽略管理员自己的操作
                if (activity.user && activity.user.role === 'admin') {
                     lastActivityTimestampRef.current = activity.timestamp;
                     return;
                }

                // 记录到鱼儿活动列表
                const fishUser = usersDb.find(u => u.id === activity.user?.id);
                
                const newFish = {
                    id: activity.id,
                    ip: activity.ip || '未知IP',
                    action: activity.details,
                    device: activity.userAgent || 'Web Browser',
                    time: new Date(activity.timestamp).toLocaleTimeString(),
                    timestamp: activity.timestamp,
                    username: fishUser ? fishUser.username : (activity.user?.username || '访客'),
                    userId: fishUser ? fishUser.id : (activity.user?.id || '无'),
                    avatar: fishUser ? fishUser.avatar : null,
                    vipLevel: fishUser ? fishUser.vipLevel : 'normal',
                    balance: fishUser ? fishUser.balance : 0,
                    totalRecharge: fishUser ? fishUser.totalRecharge : 0,
                    location: getMockLocation(activity.ip || '127.0.0.1')
                };
                setFishActivities(prev => [newFish, ...prev].slice(0, 100)); // Keep more history for pagination

                // 触发通知
                // if (activity.type === 'visit') {
                //      const pageName = activity.details.replace('访问了页面: ', '');
                //      addNotification('用户访问', `用户 ${newFish.username} 正在浏览 ${pageName}`, 'visit');
                // } else 
                if (activity.type === 'click') {
                     const action = activity.details;
                     // 仅关注支付相关的高价值行为
                     if (action.includes('充值') || action.includes('购买') || action.includes('支付') || action.includes('下单') || action.includes('购物车')) {
                         addNotification('用户操作', `用户 ${newFish.username} ${action.replace('点击了: ', '')}`, 'click');
                         toast.info(`用户正在操作: ${action.replace('点击了: ', '')}`);
                     }
                }
                lastActivityTimestampRef.current = activity.timestamp;
            }

        } catch (e) {
            console.error("Sync error", e);
        }
    };

    // 轮询 + 事件监听双重保障
    const interval = setInterval(checkForUpdates, 2000);
    
    const handleStorage = (e) => {
        if (['site_users_db', 'site_orders_db', 'site_latest_activity'].includes(e.key)) {
            checkForUpdates();
        }
    };
    window.addEventListener('storage', handleStorage);

    return () => {
        clearInterval(interval);
        window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // --- Handlers ---





  const handleSaveProduct = async () => {
    const productToSave = editingProduct || newProduct;
    // Simple validation
    if (!productToSave.name || !productToSave.usdtPrice) {
      toast.warning('请填写必要信息（名称、价格）');
      return;
    }

    if (editingProduct) {
      try {
        console.log('[PRODUCT] Saving product:', productToSave);
        // 确保数值字段是正确的类型
        const dataToSend = {
          ...productToSave,
          usdtPrice: parseInt(productToSave.usdtPrice) || 0,
          originalPrice: productToSave.originalPrice ? parseInt(productToSave.originalPrice) : null,
          amount: productToSave.amount ? parseInt(productToSave.amount) : 1,
          categoryId: productToSave.categoryId ? parseInt(productToSave.categoryId) : null,
          images: productToSave.images && Array.isArray(productToSave.images) ? JSON.stringify(productToSave.images) : null
        };
        await updateProduct(editingProduct.id, dataToSend);
        logAdminAction('update', 'product', `更新了商品 ${productToSave.name} (ID: ${editingProduct.id})`);
        setEditingProduct(null);
        setShowAddProduct(false);
        toast.success('商品修改成功');
      } catch (error) {
        console.error('[PRODUCT] Save error:', error);
        toast.error('商品修改失败: ' + error.message);
      }
    } else {
      try {
        // 确保数值字段是正确的类型
        const dataToSend = {
          ...productToSave,
          usdtPrice: parseInt(productToSave.usdtPrice) || 0,
          originalPrice: productToSave.originalPrice ? parseInt(productToSave.originalPrice) : null,
          amount: productToSave.amount ? parseInt(productToSave.amount) : 1,
          categoryId: productToSave.categoryId ? parseInt(productToSave.categoryId) : null,
          images: productToSave.images && Array.isArray(productToSave.images) ? JSON.stringify(productToSave.images) : null
        };
        await addProduct(dataToSend);
        logAdminAction('create', 'product', `创建了新商品 ${productToSave.name}`);
        setShowAddProduct(false);
        setNewProduct({
          name: '', originalPrice: '', usdtPrice: '', amount: '',
          currency: '抖币', platform: 'douyin', tag: '', icon: '', images: []
        });
        toast.success('商品添加成功');
      } catch (error) {
        console.error('[PRODUCT] Add error:', error);
        toast.error('商品添加失败: ' + error.message);
      }
    }
  };

  const handleSaveCategory = async () => {
    const categoryToSave = editingCategory || newCategory;
    if (!categoryToSave.name) {
      toast.warning('请填写类目名称');
      return;
    }

    if (editingCategory) {
      try {
        // 只发送基本字段，避免发送可能有问题的字段
        const updateData = {
          name: categoryToSave.name,
          description: categoryToSave.description || '',
          sortOrder: parseInt(categoryToSave.sortOrder) || 0,
          tag: categoryToSave.tag || '',
          icon: categoryToSave.icon || '',
          rating: parseFloat(categoryToSave.rating) || 0,
          reviewCount: categoryToSave.reviewCount || '',
          soldCount: categoryToSave.soldCount || '',
          productDetails: categoryToSave.productDetails || '',
          productNotes: categoryToSave.productNotes || ''
        };
        console.log('[SAVE] Saving category with data:', updateData);
        await updateCategory(editingCategory.id, updateData);
        logAdminAction('update', 'category', `更新了类目 ${categoryToSave.name} (ID: ${editingCategory.id})`);
        setEditingCategory(null);
        setShowAddCategory(false);
        toast.success('类目修改成功');
      } catch (error) {
        console.error('[SAVE] Category save error:', error);
        toast.error('类目修改失败: ' + error.message);
      }
    } else {
      try {
        await addCategory({
            ...categoryToSave,
            sortOrder: parseInt(categoryToSave.sortOrder) || 1,
            productDetails: categoryToSave.productDetails || '',
            productNotes: categoryToSave.productNotes || ''
        });
        logAdminAction('create', 'category', `创建了新类目 ${categoryToSave.name}`);
        setShowAddCategory(false);
        setNewCategory({ name: '', sortOrder: 1, rating: 4.9, soldCount: '10w+', productDetails: '', productNotes: '' });
        toast.success('类目添加成功');
      } catch (error) {
        console.error('[SAVE] Category add error:', error);
        toast.error('类目添加失败: ' + error.message);
      }
    }
  };

  const handleImageUpload = async (e, isEditing) => {
    // Replaced with server-side upload
    const file = e.target.files[0];
    if (!file) return;

    // 强制要求先保存类目，以便获取 ID
    if (!isEditing) {
        toast.error("请先保存新建的类目，生成 ID 后再上传图片");
        e.target.value = '';
        return;
    }

    // 保存当前的 category ID 和名称，避免异步操作中状态变化
    const categoryId = editingCategory?.id;
    const categoryName = editingCategory?.name;

    if (!categoryId) {
        toast.error("类目 ID 不存在，请先保存类目");
        return;
    }

    setIsUploading(true);
    const formData = new FormData();

    // 使用商品名称作为文件名
    if (categoryName) {
        formData.append('customName', categoryName);
    }

    formData.append('image', file);
    formData.append('uploadType', 'category');

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        if (!res.ok) {
            throw new Error(`Upload failed with status ${res.status}`);
        }

        const data = await res.json();

        if (data.url) {
             console.log('[UPLOAD] Category icon uploaded:', data.url);
             const updatedCategory = { ...editingCategory, icon: data.url };
             setEditingCategory(updatedCategory);
             console.log('[UPLOAD] Updating editingCategory state:', updatedCategory);
             // 立即保存到数据库
             try {
                 console.log('[UPLOAD] Calling updateCategory with id:', categoryId, 'data:', { icon: data.url });
                 const result = await updateCategory(categoryId, { icon: data.url });
                 console.log('[UPLOAD] Category icon saved to database, result:', result);
                 toast.success('图标上传成功');
             } catch (err) {
                 console.error('[UPLOAD] Failed to save icon to database:', err);
                 toast.error('保存到数据库失败: ' + err.message);
             }
        } else {
            throw new Error(data.error || 'Upload failed');
        }
    } catch (error) {
        console.error("Category icon upload failed", error);
        toast.error("图片上传失败: " + error.message);
    } finally {
        setIsUploading(false);
    }
  };



  const handleRemoveImage = (isEditing) => {
      if (isEditing) {
          setEditingCategory(prev => ({ ...prev, icon: '' }));
      } else {
          setNewCategory(prev => ({ ...prev, icon: '' }));
      }
  };

  const handleFaviconUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('uploadType', 'favicon'); // 明确标识为 Favicon 上传

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();
        
        if (data.url) {
            updateBasicConfig({ favicon: data.url });
            toast.success("ICO 图标上传成功，请刷新页面查看效果");
        } else {
            throw new Error('Upload failed');
        }
    } catch (error) {
        console.error("Favicon upload failed", error);
        toast.error("图片上传失败，请重试");
    } finally {
        setIsUploading(false);
    }
  };



  const handleCategoryCarouselUpload = async (e, isEditing) => {
    // Replaced with server-side upload
    const file = e.target.files[0];
    if (!file) return;

    // 强制要求先保存类目，以便获取 ID
    if (!isEditing) {
        toast.error("请先保存新建的类目，生成 ID 后再上传图片");
        e.target.value = '';
        return;
    }

    // 保存当前的 category ID 和名称，避免异步操作中状态变化
    const categoryId = editingCategory?.id;
    const categoryName = editingCategory?.name;

    if (!categoryId) {
        toast.error("类目 ID 不存在，请先保存类目");
        return;
    }

    setIsUploading(true);
    const formData = new FormData();

    // 使用 categoryId 进行文件夹归类
    formData.append('categoryId', categoryId);
    formData.append('uploadType', 'carousel');
    // 添加商品名称用于文件命名
    if (categoryName) {
        formData.append('customName', categoryName);
    }

    formData.append('image', file);

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();

        if (data.url) {
             console.log('[UPLOAD] Carousel image uploaded:', data.url);

             // 保存到数据库
             try {
                 console.log('[UPLOAD] Saving carousel to database with categoryId:', categoryId, 'imageUrl:', data.url);
                 const saveRes = await fetch(`/api/categories/${categoryId}/carousels`, {
                     method: 'POST',
                     headers: { 'Content-Type': 'application/json' },
                     body: JSON.stringify({ imageUrl: data.url, sortOrder: 0 })
                 });

                 if (!saveRes.ok) throw new Error('Failed to save carousel');

                 const carousel = await saveRes.json();
                 console.log('[UPLOAD] Carousel saved to database:', carousel);

                 // 更新前端状态
                 const updatedImages = [...(editingCategory.images || []), data.url];
                 setEditingCategory(prev => ({ ...prev, images: updatedImages }));

                 toast.success('轮播图上传成功');
             } catch (err) {
                 console.error('[UPLOAD] Failed to save carousel to database:', err);
                 toast.error('保存到数据库失败: ' + err.message);
             }
        } else {
            throw new Error('Upload failed');
        }
    } catch (error) {
        console.error("Category carousel upload failed", error);
        toast.error("图片上传失败，请重试");
    } finally {
        setIsUploading(false);
    }
  };

  const handleRemoveCategoryCarouselImage = (index, isEditing) => {
      if (isEditing) {
          setEditingCategory(prev => ({ ...prev, images: (prev.images || []).filter((_, i) => i !== index) }));
      } else {
          setNewCategory(prev => ({ ...prev, images: (prev.images || []).filter((_, i) => i !== index) }));
      }
  };

  const loadCategoryCarousels = async (categoryId) => {
      try {
          const res = await fetch(`/api/categories/${categoryId}/carousels`);
          if (res.ok) {
              const carousels = await res.json();
              const imageUrls = carousels.map(c => c.imageUrl);
              console.log('[LOAD] Loaded carousels for category', categoryId, ':', imageUrls);
              return imageUrls;
          }
      } catch (error) {
          console.error('[LOAD] Failed to load carousels:', error);
      }
      return [];
  };

  const handleProductImageUpload = async (e, isEditing) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('uploadType', 'product');

    try {
        const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();

        if (data.url) {
            console.log('[UPLOAD] Product image uploaded:', data.url);
            if (isEditing) {
                const updatedImages = [...(editingProduct?.images || []), data.url];
                setEditingProduct(prev => ({ ...prev, images: updatedImages }));
            } else {
                const updatedImages = [...(newProduct?.images || []), data.url];
                setNewProduct(prev => ({ ...prev, images: updatedImages }));
            }
            toast.success('图片上传成功');
        } else {
            throw new Error('Upload failed');
        }
    } catch (error) {
        console.error("Product image upload failed", error);
        toast.error("图片上传失败，请重试");
    } finally {
        setIsUploading(false);
        e.target.value = '';
    }
  };

  const handleRemoveProductImage = (index, isEditing) => {
      if (isEditing) {
          setEditingProduct(prev => ({ ...prev, images: (prev.images || []).filter((_, i) => i !== index) }));
      } else {
          setNewProduct(prev => ({ ...prev, images: (prev.images || []).filter((_, i) => i !== index) }));
      }
  };

  // --- Components ---
  // SidebarItem has been moved to top-level


  // --- Render Dashboard ---
  return (
    <div className={`min-h-screen font-sans flex ${highContrastMode ? 'high-contrast-mode' : ''}`}>
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 glass border-l-0 border-y-0 border-r border-[var(--glass-border-outer)] transform transition-transform duration-300 md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} shadow-[var(--glass-shadow-lg)] rounded-none flex flex-col`}>
        <div className="p-6 border-b border-[var(--glass-border-outer)] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-tr from-blue-500 to-blue-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 text-white">
              <Settings className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold text-[var(--glass-text-primary)] tracking-tight">后台管理</h1>
          </div>
          <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-[var(--glass-text-secondary)]">
            <X size={20} />
          </button>
        </div>

        <nav className="p-4 space-y-2 overflow-y-auto flex-1 custom-scrollbar">
          <SidebarItem id="overview" icon={Gauge} label="仪表盘" activeTab={activeTab} setActiveTab={setActiveTab} setIsMobileMenuOpen={setIsMobileMenuOpen} />
          <SidebarItem id="queue-management" icon={Clock} label="排单中心" activeTab={activeTab} setActiveTab={setActiveTab} setIsMobileMenuOpen={setIsMobileMenuOpen} />
          <SidebarItem id="fish-activity" icon={Activity} label="鱼儿活动" activeTab={activeTab} setActiveTab={setActiveTab} setIsMobileMenuOpen={setIsMobileMenuOpen} />
          
          <SidebarItem 
            id="users" 
            icon={UsersIcon} 
            label="用户管理" 
            hasSubmenu={true}
            badge={agentApplications.length > 0 ? agentApplications.length : null}
            submenuItems={[
                { id: 'users-list', label: '用户列表', icon: UsersIcon },
                { id: 'agents', label: '代理商管理', icon: Briefcase },
                { id: 'agent-applications', label: '代理申请', icon: Shield }
            ]}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
          />

          <SidebarItem 
            id="orders" 
            icon={ShoppingBag} 
            label="订单管理" 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            setIsMobileMenuOpen={setIsMobileMenuOpen}
            badge={ordersDb.filter(o => o.status === 'review').length || null}
          />
          <SidebarItem id="withdrawals" icon={Wallet} label="资金提现" badge={withdrawals.filter(w => w.status === 'pending').length || null} activeTab={activeTab} setActiveTab={setActiveTab} setIsMobileMenuOpen={setIsMobileMenuOpen} />
          

          <SidebarItem 
            id="merchandise"  
            icon={Package} 
            label="商品配置" 
            hasSubmenu={true}
            submenuItems={[
                { id: 'categories', label: '商品类目', icon: Layers },
                { id: 'products', label: '商品规格', icon: Tags },
                { id: 'tags', label: '商品标签', icon: Zap }
            ]}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
          />


          <SidebarItem 
            id="frontend" 
            icon={ImageIcon} 
            label="前端配置" 
            hasSubmenu={true}
            submenuItems={[
                                { id: 'frontend-banner', label: 'Banner 配置' },
                                { id: 'frontend-feed', label: '实时动态' },
                                { id: 'frontend-tutorials', label: '教程管理' },

                                { id: 'frontend-footer', label: '页脚配置' }
                            ]}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            setIsMobileMenuOpen={setIsMobileMenuOpen}
          />
          <SidebarItem 
            id="config" 
            icon={Settings} 
            label="系统配置" 
            hasSubmenu={true}
            submenuItems={[
                { id: 'system-settings', label: '系统设置', icon: Settings },
                { id: 'payment', label: '支付配置', icon: DollarSign },
                { id: 'admin-logs', label: '操作日志', icon: ClipboardList }
            ]}
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            setIsMobileMenuOpen={setIsMobileMenuOpen} 
          />
        </nav>

        <div className="flex-shrink-0 w-full p-4 border-t border-[var(--glass-border-outer)] glass border-x-0 border-b-0 rounded-none space-y-3">
          {/* Admin Profile Card */}
          {admin && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-[var(--glass-border-outer)]/30 border border-[var(--glass-border-outer)]">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0 overflow-hidden border border-blue-300/50">
                {admin.avatar ? (
                  <img src={getAvatarUrl(admin.avatar, admin.username)} alt={admin.username} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-white font-bold text-sm">{admin.username.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--glass-text-primary)] truncate">{admin.username}</p>
                <p className="text-xs text-[var(--glass-text-tertiary)]">管理员</p>
              </div>
            </div>
          )}
          <button onClick={handleLogout} className="group w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all duration-300 border border-red-500/10 hover:border-red-500/30">
            <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-medium">退出登录</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 min-h-screen bg-transparent relative overflow-x-hidden">
        
        {/* Desktop Notification Bell */}
        <div className="hidden md:flex justify-end pt-6 pr-8 pb-2 z-30 relative gap-3">
            <button 
                id="notification-bell"
                onClick={() => setShowNotificationCenter(!showNotificationCenter)}
                className="relative p-2.5 rounded-full glass-btn text-[var(--glass-text-secondary)] hover:text-blue-500 hover:bg-[var(--glass-border-outer)] transition-colors group shadow-sm"
            >
                <Bell size={20} className="group-hover:scale-110 transition-transform" />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                )}
            </button>
        </div>

        {/* Notification Center Dropdown */}
        {showNotificationCenter && (
            <>
                <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setShowNotificationCenter(false)}></div>
                <div className="absolute top-16 right-4 w-[calc(100%-32px)] md:top-20 md:right-8 md:w-80 glass-panel z-50 overflow-hidden animate-fade-in-up origin-top-right shadow-[var(--glass-shadow-lg)] ring-1 ring-black/5">
                    <div className="p-4 border-b border-[var(--glass-border-outer)] flex justify-between items-center bg-[var(--glass-border-outer)]/30">
                        <h3 className="font-bold text-[var(--glass-text-primary)] text-sm flex items-center gap-2">
                            <Bell size={14} className="text-[var(--glass-accent)]"/> 通知中心
                        </h3>
                        <div className="flex gap-3">
                            <button onClick={toggleMute} className={`text-xs flex items-center gap-1 transition-colors ${isMuted ? 'text-red-500 hover:text-red-400' : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]'}`} title={isMuted ? "取消静音" : "静音通知"}>
                                {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                            </button>
                            <button onClick={markAllAsRead} className="text-xs text-[var(--glass-text-secondary)] hover:text-[var(--glass-accent)] flex items-center gap-1 transition-colors" title="全部已读">
                                <CheckCheck size={14} />
                            </button>
                            <button onClick={clearNotifications} className="text-xs text-[var(--glass-text-secondary)] hover:text-red-500 flex items-center gap-1 transition-colors" title="清空">
                                <Trash2 size={14} />
                            </button>
                        </div>
                    </div>
                    
                    <div className="max-h-[400px] overflow-y-auto custom-scrollbar bg-[var(--glass-bg)]/20">
                        {historyNotifications.length === 0 ? (
                            <div className="p-12 text-center text-[var(--glass-text-tertiary)] text-sm flex flex-col items-center">
                                <BellOff size={32} className="mb-3 opacity-20" />
                                <p>暂无通知消息</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-[var(--glass-border-outer)]">
                                {historyNotifications.map(n => (
                                    <div key={n.id} className={`p-4 hover:bg-[var(--glass-border-outer)] transition-colors ${!n.read ? 'bg-[var(--glass-accent)]/5' : ''}`}>
                                        <div className="flex gap-3">
                                            <div className="mt-1 shrink-0">
                                                {n.type === 'visit' && <Zap className="text-yellow-500" size={16} />}
                                                {n.type === 'click' && <CheckCircle className="text-blue-500" size={16} />}
                                                {n.type === 'info' && <AlertCircle className="text-blue-500" size={16} />}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start mb-1">
                                                    <p className={`text-sm font-medium truncate ${!n.read ? 'text-[var(--glass-text-primary)]' : 'text-[var(--glass-text-secondary)]'}`}>{n.title}</p>
                                                    <span className="text-xs text-[var(--glass-text-tertiary)] whitespace-nowrap ml-2 font-mono">
                                                        {new Date(n.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[var(--glass-text-secondary)] break-words leading-relaxed line-clamp-2">{n.message}</p>
                                            </div>
                                            {!n.read && <div className="w-1.5 h-1.5 rounded-full bg-[var(--glass-accent)] mt-2 shrink-0 animate-pulse"></div>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </>
        )}

        {/* Mobile Header */}
        <div className="md:hidden sticky top-0 z-40 glass border-x-0 border-t-0 border-b border-[var(--glass-border-outer)] rounded-none p-4 flex justify-between items-center">
          <button onClick={() => setIsMobileMenuOpen(true)} className="text-[var(--glass-text-primary)]">
            <Menu size={24} />
          </button>
          <span className="font-bold text-[var(--glass-text-primary)]">后台管理</span>
          <button onClick={() => setShowNotificationCenter(!showNotificationCenter)} className="text-[var(--glass-text-primary)] relative p-2">
             <Bell size={20} />
             {unreadCount > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-[var(--glass-bg-color)] animate-pulse"></span>}
          </button>
        </div>

        <div className="p-2 md:px-[50px] w-full space-y-4 md:space-y-6">
          
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <OverviewTab 
                stats={stats} 
                ordersDb={ordersDb} 
                usersDb={usersDb} 
                products={products} 
                categories={categories}
                setActiveTab={setActiveTab} 
            />
          )}

          {/* QUEUE MANAGEMENT TAB */}
          {activeTab === 'queue-management' && (
            <QueueManagementTab 
                products={products}
                categories={categories}
            />
          )}

          {/* WITHDRAWAL MANAGEMENT TAB */}
          {activeTab === 'withdrawals' && (
            <div className="space-y-6 animate-fade-in">
              <h2 className="text-3xl font-bold text-[var(--glass-text-primary)] flex items-center gap-3">
                <Wallet className="text-blue-400" /> 资金提现管理
              </h2>
              <WithdrawalManagementTab />
            </div>
          )}

          {/* FISH ACTIVITY TAB */}
          {activeTab === 'fish-activity' && (
            <FishActivityTab role="admin" />
          )}

          {/* ADMIN LOGS TAB */}
          {activeTab === 'admin-logs' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-[var(--glass-text-primary)] flex items-center gap-3">
                    <ClipboardList className="text-blue-400" /> 操作日志
                  </h2>
                  <p className="text-[var(--glass-text-secondary)] mt-1">管理员后台操作记录审计</p>
                </div>
                
                <div className="flex items-center gap-3 relative z-50">
                    <div className="flex items-center gap-2 glass-panel px-3 py-1 rounded-xl border border-[var(--glass-border-outer)] h-9">
                        <span className="text-xs text-[var(--glass-text-secondary)] font-medium whitespace-nowrap">自动清理:</span>
                        <div className="w-24">
                            <CustomSelect 
                                value={logsRetentionDays}
                                onChange={(e) => setLogsRetentionDays(Number(e.target.value))}
                                options={[
                                    { value: 7, label: '7天' },
                                    { value: 30, label: '30天' },
                                    { value: 90, label: '3个月' },
                                    { value: 365, label: '1年' }
                                ]}
                                size="compact"
                                className="border-none bg-transparent shadow-none hover:border-transparent !p-0"
                            />
                        </div>
                    </div>
                    
                    <button 
                        onClick={handleClearLogs}
                        className="flex items-center gap-1.5 px-3 h-9 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-lg transition-colors text-sm font-bold shadow-sm"
                    >
                        <Trash2 size={16} /> 一键清空
                    </button>
                </div>
              </div>

              <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-visible flex flex-col min-h-[500px]">
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] font-bold sticky top-0 z-10 backdrop-blur-md">
                      <tr>
                        <th className="p-4 w-[180px]">时间</th>
                        <th className="p-4 w-[150px]">管理员</th>
                        <th className="p-4 w-[120px]">操作类型</th>
                        <th className="p-4 w-[150px]">目标对象</th>
                        <th className="p-4">详情</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--glass-border-outer)]">
                      {adminLogs.slice((currentLogsPage - 1) * logsPageSize, currentLogsPage * logsPageSize).map(log => (
                        <tr key={log.id} className="hover:bg-[var(--glass-border-outer)] transition-colors group">
                          <td className="p-4 text-[var(--glass-text-secondary)] font-mono text-sm font-medium">
                            {formatDate(log.timestamp)}
                          </td>
                          <td className="p-4 text-[var(--glass-text-primary)] font-medium">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center text-sm font-bold shadow-sm group-hover:bg-blue-500/20 transition-colors">
                                    {usersDb.find(u => u.username === log.admin)?.avatar ? (
                                        <img src={getAvatarUrl(usersDb.find(u => u.username === log.admin).avatar, log.admin)} alt={log.admin} className="w-full h-full rounded-full object-cover" />
                                    ) : (
                                        <img 
                                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${log.admin}&backgroundColor=b6e3f4,c0aede,d1d4f9`} 
                                            alt={log.admin} 
                                            className="w-full h-full rounded-full object-cover" 
                                        />
                                    )}
                                </div>
                                <span className="text-sm font-semibold">{log.admin}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-md text-xs font-bold border uppercase tracking-wider ${
                                log.actionType === 'create' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                log.actionType === 'update' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                                log.actionType === 'delete' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                'bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] border-[var(--glass-border-outer)]'
                            }`}>
                                {log.actionType === 'create' ? '创建' : 
                                 log.actionType === 'update' ? '更新' : 
                                 log.actionType === 'delete' ? '删除' : 
                                 log.actionType || '未知'}
                            </span>
                          </td>
                          <td className="p-4 text-[var(--glass-text-secondary)] font-medium text-sm">
                            {log.target === 'USER' ? '用户' :
                             log.target === 'ORDER' ? '订单' :
                             log.target === 'CONFIG' ? '配置' :
                             log.target === 'AGENT' ? '代理' :
                             log.target || '-'}
                          </td>
                          <td className="p-4 text-[var(--glass-text-secondary)] text-sm leading-relaxed max-w-md truncate" title={log.details}>
                            {log.details}
                          </td>
                        </tr>
                      ))}
                      {adminLogs.length === 0 && (
                        <tr>
                            <td colSpan="5" className="p-20 text-center">
                                <div className="flex flex-col items-center justify-center opacity-40">
                                    <ClipboardList size={48} className="mb-4 text-[var(--glass-text-tertiary)]" />
                                    <p className="text-[var(--glass-text-secondary)]">暂无操作记录</p>
                                </div>
                            </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="flex flex-col sm:flex-row justify-end items-center gap-8 mt-6 px-4 pr-24 pb-4 relative z-50">
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-[var(--glass-text-secondary)] whitespace-nowrap">每页显示</span>
                        <div className="w-20">
                            <CustomSelect 
                                value={logsPageSize}
                                onChange={(e) => {
                                    setLogsPageSize(Number(e.target.value));
                                    setCurrentLogsPage(1);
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
                            value={currentLogsPage}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') {
                                    setCurrentLogsPage('');
                                    return;
                                }
                                const num = Number(val);
                                if (!isNaN(num)) {
                                    const maxPage = Math.ceil(adminLogs.length / logsPageSize) || 1;
                                    if (num > maxPage) {
                                        setCurrentLogsPage(maxPage);
                                    } else {
                                        setCurrentLogsPage(num);
                                    }
                                }
                            }}
                            onBlur={() => {
                                if (currentLogsPage === '' || currentLogsPage === 0) {
                                    setCurrentLogsPage(1);
                                }
                            }}
                            className="h-9 w-9 text-center bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg font-bold text-[var(--glass-text-primary)] shadow-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all select-all cursor-text"
                        />
                        <span>页，共 {Math.ceil(adminLogs.length / logsPageSize) || 1} 页</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => setCurrentLogsPage(1)}
                            disabled={currentLogsPage === 1}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="首页"
                        >
                            <ChevronsLeft size={16} />
                        </button>
                        <button 
                            onClick={() => setCurrentLogsPage(p => Math.max(1, p - 1))}
                            disabled={currentLogsPage === 1}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="上一页"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        
                        <button 
                            onClick={() => setCurrentLogsPage(p => Math.min(Math.ceil(adminLogs.length / logsPageSize), p + 1))}
                            disabled={currentLogsPage === Math.ceil(adminLogs.length / logsPageSize) || adminLogs.length === 0}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="下一页"
                        >
                            <ChevronRight size={16} />
                        </button>
                        <button 
                            onClick={() => setCurrentLogsPage(Math.ceil(adminLogs.length / logsPageSize) || 1)}
                            disabled={currentLogsPage === Math.ceil(adminLogs.length / logsPageSize) || adminLogs.length === 0}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="末页"
                        >
                            <ChevronsRight size={16} />
                        </button>
                    </div>
                </div>
              </div>
            </div>
          )}

          {/* USERS TAB */}
          {activeTab === 'users-list' && (
            <UsersTab 
                usersDb={usersDb} 
                setUsersDb={setUsersDb} 
                setViewingUser={setViewingUser} 
                setEditingUser={setEditingUser} 
            />
          )}

          {/* AGENTS TAB */}
          {activeTab === 'agents' && (
            <AgentsTab 
                usersDb={usersDb} 
                setUsersDb={setUsersDb} 
                ordersDb={ordersDb}
            />
          )}

          {/* AGENT APPLICATIONS TAB */}
          {activeTab === 'agent-applications' && (
            <AgentApplicationsTab 
                agentApplications={agentApplications} 
                setAgentApplications={setAgentApplications} 
                usersDb={usersDb} 
                setEditingUser={setEditingUser} 
            />
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <OrdersTab 
                ordersDb={ordersDb} 
                setOrdersDb={setOrdersDb} 
                usersDb={usersDb} 
                setUsersDb={setUsersDb} 
                logAdminAction={logAdminAction} 
                products={products}
                categories={categories}
            />
          )}

          {/* CATEGORIES TAB */}
          {activeTab === 'categories' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">商品类目</h2>
                    <p className="text-[var(--glass-text-secondary)] mt-1">管理商品分类和展示顺序</p>
                </div>
                <button
                  onClick={() => {
                    setEditingCategory(null);
                    setNewCategory({ name: '', sortOrder: 1, tag: '', rating: 4.9, reviewCount: '1000+', soldCount: '10w+', icon: '', productDetails: '', productNotes: '' });
                    setShowAddCategory(true);
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl font-bold flex items-center space-x-2 transition-all shadow-lg shadow-blue-500/20"
                >
                  <Plus size={18} /> <span>添加类目</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {(Array.isArray(categories) ? categories : []).sort((a,b) => a.sortOrder - b.sortOrder).map(cat => (
                  <div key={cat.id} className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6 relative overflow-hidden group hover:border-blue-500/30 transition-all duration-300 hover:shadow-[var(--glass-shadow-lg)] hover:-translate-y-1">
                    <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2 z-10">
                        <button onClick={async () => {
                            const carouselImages = await loadCategoryCarousels(cat.id);
                            setEditingCategory({...cat, images: carouselImages.length > 0 ? carouselImages : (Array.isArray(cat.images) ? cat.images : [])});
                        }} className="p-2 glass border border-[var(--glass-border-outer)] text-blue-500 hover:bg-blue-500 hover:text-white rounded-lg transition-colors backdrop-blur-sm" title="编辑">
                            <Edit size={16} />
                        </button>
                        <button onClick={() => { if(window.confirm('确定删除该类目吗？关联的商品将变为无类目。')) deleteCategory(cat.id); }} className="p-2 glass border border-[var(--glass-border-outer)] text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors backdrop-blur-sm" title="删除">
                            <Trash2 size={16} />
                        </button>
                    </div>

                    <div className="flex items-start gap-4">
                        <div className="w-16 h-16 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] flex items-center justify-center overflow-hidden shrink-0 shadow-inner group-hover:scale-105 transition-transform duration-300">
                             {cat.icon ? (
                                <img src={cat.icon} alt={cat.name} className="w-full h-full object-cover" />
                             ) : (
                                <span className="text-3xl">📦</span>
                             )}
                        </div>
                        <div className="flex-1 min-w-0 pt-1">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="text-white font-mono text-sm font-bold bg-blue-500 px-2 py-0.5 rounded shadow-lg shadow-blue-500/20">#{cat.sortOrder}</span>
                                {cat.tag && (
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold bg-gradient-to-r ${
                                        tags.find(t => t.name === cat.tag)?.color || 'from-gray-500 to-gray-600'
                                    } text-white shadow-sm`}>
                                        {cat.tag}
                                    </span>
                                )}
                            </div>
                            <h3 className="text-xl font-bold text-[var(--glass-text-primary)] truncate mb-1" title={cat.name}>{cat.name}</h3>
                            <p className="text-[var(--glass-text-secondary)] text-sm flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
                                <span className="font-medium text-[var(--glass-text-primary)]">{(Array.isArray(products) ? products : []).filter(p => p.categoryId === cat.id).length}</span> 个商品
                            </p>
                        </div>
                    </div>
                    
                    {/* Background decoration */}
                    <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-gradient-to-br from-blue-500/10 to-transparent rounded-full blur-2xl pointer-events-none group-hover:from-blue-500/20 transition-all duration-500"></div>
                  </div>
                ))}
              </div>

              {categories.length === 0 && (
                  <div className="text-center py-20 glass-panel border border-[var(--glass-border-outer)] rounded-2xl border-dashed">
                      <div className="text-6xl mb-4 opacity-20 animate-pulse">📂</div>
                      <p className="text-[var(--glass-text-secondary)] text-lg">暂无类目，请点击上方按钮添加</p>
                  </div>
              )}
            </div>
          )}

          {/* TAGS TAB */}
          {activeTab === 'tags' && (
             <div className="space-y-6 animate-fade-in">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">商品标签</h2>
                        <p className="text-[var(--glass-text-secondary)] mt-1">自定义标签，可用于商品类目或商品规格的角标展示</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Add Tag Form */}
                    <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6 h-fit">
                        <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-4">添加新标签</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm text-[var(--glass-text-secondary)] mb-1">标签名称</label>
                                <input 
                                    value={newTagName}
                                    onChange={(e) => setNewTagName(e.target.value)}
                                    className="glass-input p-3"
                                    placeholder="例如: 热门"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-[var(--glass-text-secondary)] mb-1">颜色主题</label>
                                <CustomSelect 
                                    value={newTagColor}
                                    onChange={(e) => setNewTagColor(e.target.value)}
                                    options={[
                                        { value: "from-pink-500 to-rose-500", label: "粉红 / 玫瑰 (热门)" },
                                        { value: "from-purple-500 to-indigo-500", label: "紫色 / 靛蓝 (推荐)" },
                                        { value: "from-orange-500 to-red-500", label: "橙色 / 红色 (特惠)" },
                                        { value: "from-blue-500 to-blue-500", label: "蓝色 / 青色 (限时)" },
                                        { value: "from-green-500 to-emerald-500", label: "绿色 / 祖母绿 (新品)" },
                                        { value: "from-yellow-400 to-orange-500", label: "黄色 / 橙色 (尊享)" },
                                        { value: "from-gray-500 to-gray-700", label: "灰色 (普通)" }
                                    ]}
                                    placeholder="选择颜色主题"
                                />
                            </div>
                            <button 
                                onClick={() => {
                                    if (newTagName) {
                                        addTag(newTagName, newTagColor);
                                        setNewTagName('');
                                        setNewTagColor('from-pink-500 to-rose-500');
                                    } else {
                                        toast.warning('请输入标签名称');
                                    }
                                }}
                                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-colors shadow-lg shadow-blue-500/20"
                            >
                                添加标签
                            </button>
                        </div>
                    </div>

                    {/* Tags List */}
                    <div className="md:col-span-2 glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6 h-fit">
                        <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-4">已添加标签</h3>
                        
                        {Array.isArray(tags) && tags.length > 0 ? (
                            <div className="flex flex-wrap gap-3">
                                {tags.map(tag => (
                                    <div 
                                        key={tag.id} 
                                        className={`group flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full text-sm font-bold text-white bg-gradient-to-r ${tag.color} shadow-lg transition-all hover:scale-105 hover:shadow-xl cursor-default`}
                                    >
                                        <span>{tag.name}</span>
                                        <button 
                                            onClick={async (e) => { 
                                                e.stopPropagation();
                                                if(await showConfirm(`确定删除标签 "${tag.name}" 吗?`, '删除标签', 'warning')) deleteTag(tag.id); 
                                            }}
                                            className="p-0.5 rounded-full bg-black/10 hover:bg-black/30 text-white/70 hover:text-white transition-colors"
                                            title="删除标签"
                                        >
                                            <X size={12} strokeWidth={3} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="w-full text-center py-8 text-[var(--glass-text-tertiary)] border border-dashed border-[var(--glass-border-outer)] rounded-xl bg-[var(--glass-border-outer)]">
                                暂无标签，请在左侧添加
                            </div>
                        )}
                    </div>
                </div>
             </div>
          )}

          {/* PRODUCTS TAB */}
          {activeTab === 'products' && (
            <div className="space-y-8 animate-fade-in">
              <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">商品规格</h2>
                    <p className="text-[var(--glass-text-secondary)] mt-1">管理所有商品的具体规格和价格</p>
                </div>
                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setNewProduct({
                      name: '', originalPrice: '', usdtPrice: '', amount: '',
                      currency: '抖币', platform: 'douyin', tag: '', description: '', iconUrl: '', images: []
                    });
                    setShowAddProduct(true);
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl font-bold flex items-center space-x-2 transition-all shadow-lg shadow-blue-500/20"
                >
                  <Plus size={18} /> <span>添加商品规格</span>
                </button>
              </div>

              {/* Grouped by Category */}
              {(Array.isArray(categories) ? categories : []).sort((a,b) => a.sortOrder - b.sortOrder).map(category => {
                  const categoryProducts = products.filter(p => p.categoryId === category.id);
                  if (categoryProducts.length === 0) return null;

                  return (
                      <div key={category.id} className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-hidden mb-6">
                          <div className="p-4 border-b border-[var(--glass-border-outer)] bg-[var(--glass-border-outer)] flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-[var(--glass-bg)] flex items-center justify-center text-lg overflow-hidden">
                                  {(category.icon && (category.icon.startsWith('http') || category.icon.startsWith('/') || category.icon.startsWith('data:'))) ? (
                                      <img src={category.icon} alt="" className="w-full h-full object-cover" />
                                  ) : category.icon ? (
                                      <span className="text-xl">{category.icon}</span>
                                  ) : (
                                      '📦'
                                  )}
                              </div>
                              <h3 className="text-lg font-bold text-[var(--glass-text-primary)]">{category.name}</h3>
                              <span className="text-xs text-[var(--glass-text-secondary)] bg-[var(--glass-bg)] px-2 py-1 rounded-full">{categoryProducts.length} 个规格</span>
                          </div>
                          <div className="overflow-x-auto">
                              <table className="w-full text-left text-sm">
                                  <thead className="bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)]">
                                      <tr>
                                          <th className="p-4 w-20">ID</th>
                                          <th className="p-4">规格名称</th>
                                          <th className="p-4">充值数量</th>
                                          <th className="p-4">价格 (USDT)</th>
                                          <th className="p-4">原价 (USDT)</th>
                                          <th className="p-4">标签</th>
                                          <th className="p-4 text-center">首页展示</th>
                                          <th className="p-4 text-center">状态</th>
                                          <th className="p-4 text-right">操作</th>
                                      </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[var(--glass-border-outer)]">
                                      {categoryProducts.map(product => (
                                          <tr key={product.id} className="hover:bg-[var(--glass-border-outer)] transition-colors">
                                              <td className="p-4">
                                                  <span className="font-mono font-bold text-blue-500 bg-[var(--glass-bg)] px-2 py-1 rounded text-xs border border-[var(--glass-border-outer)] shadow-sm">
                                                      #{product.id}
                                                  </span>
                                              </td>
                                              <td className="p-4 font-medium text-[var(--glass-text-primary)]">
                                                  <div className="flex items-center gap-2">
                                                      {product.iconUrl && <img src={product.iconUrl} className="w-6 h-6 rounded object-cover" alt=""/>}
                                                      {product.name}
                                                  </div>
                                              </td>
                                              <td className="p-4 text-[var(--glass-text-secondary)]">{product.amount} {product.currency}</td>
                                              <td className="p-4 font-bold text-blue-500">{product.usdtPrice}</td>
                                              <td className="p-4 text-[var(--glass-text-tertiary)] line-through">{product.originalPrice}</td>
                                              <td className="p-4">
                                                  {product.tag ? (
                                                      <span className="bg-purple-500/20 text-purple-400 px-2 py-1 rounded text-xs border border-purple-500/30">
                                                          {product.tag}
                                                      </span>
                                                  ) : '-'}
                                              </td>
                                              <td className="p-4 text-center">
                                                  {product.isDisplayPrice ? (
                                                      <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-green-500/20 text-green-400 border border-green-500/30" title="当前展示">
                                                          <CheckCircle size={16} />
                                                      </div>
                                                  ) : (
                                                      <span className="text-[var(--glass-text-tertiary)]">-</span>
                                                  )}
                                              </td>
                                              <td className="p-4 text-center">
                                                  <button 
                                                      onClick={() => updateProduct(product.id, { isVisible: product.isVisible === false ? true : false })}
                                                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${product.isVisible !== false ? 'bg-green-500' : 'bg-gray-500'}`}
                                                  >
                                                      <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${product.isVisible !== false ? 'translate-x-5' : 'translate-x-1'}`} />
                                                  </button>
                                                  <div className="text-[10px] mt-1 text-[var(--glass-text-secondary)]">
                                                      {product.isVisible !== false ? '上架' : '下架'}
                                                  </div>
                                              </td>
                                              <td className="p-4 text-right">
                                                  <div className="flex justify-end gap-2">
                                                      <button 
                                                          onClick={() => { setEditingProduct(product); setShowAddProduct(true); }} 
                                                          className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors"
                                                          title="编辑"
                                                      >
                                                          <Edit size={16}/>
                                                      </button>
                                                      <button 
                                                          onClick={() => { if(window.confirm('确定删除该商品吗？')) deleteProduct(product.id); }} 
                                                          className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                                          title="删除"
                                                      >
                                                          <Trash2 size={16}/>
                                                      </button>
                                                  </div>
                                              </td>
                                          </tr>
                                      ))}
                                  </tbody>
                              </table>
                          </div>
                      </div>
                  );
              })}

              {/* Uncategorized Products */}
              {(Array.isArray(products) ? products : []).filter(p => !p.categoryId || !(Array.isArray(categories) ? categories : []).find(c => c.id === p.categoryId)).length > 0 && (
                  <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-hidden mb-6">
                      <div className="p-4 border-b border-[var(--glass-border-outer)] bg-[var(--glass-border-outer)] flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[var(--glass-bg)] flex items-center justify-center text-[var(--glass-text-secondary)]">
                              <HelpCircle size={20} />
                          </div>
                          <h3 className="text-lg font-bold text-[var(--glass-text-primary)]">未分类 / 其他</h3>
                      </div>
                      <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                              <thead className="bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)]">
                                  <tr>
                                      <th className="p-4 w-20">ID</th>
                                      <th className="p-4">规格名称</th>
                                      <th className="p-4">平台</th>
                                      <th className="p-4">充值数量</th>
                                      <th className="p-4">价格 (USDT)</th>
                                      <th className="p-4 text-center">状态</th>
                                      <th className="p-4 text-right">操作</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--glass-border-outer)]">
                                  {(Array.isArray(products) ? products : []).filter(p => !p.categoryId || !(Array.isArray(categories) ? categories : []).find(c => c.id === p.categoryId)).map(product => (
                                      <tr key={product.id} className="hover:bg-[var(--glass-border-outer)] transition-colors">
                                          <td className="p-4">
                                              <span className="font-mono font-bold text-blue-500 bg-[var(--glass-bg)] px-2 py-1 rounded text-xs border border-[var(--glass-border-outer)] shadow-sm">
                                                  #{product.id}
                                              </span>
                                          </td>
                                          <td className="p-4 font-medium text-[var(--glass-text-primary)]">{product.name}</td>
                                          <td className="p-4 text-[var(--glass-text-secondary)]">{product.platform}</td>
                                          <td className="p-4 text-[var(--glass-text-secondary)]">{product.amount} {product.currency}</td>
                                          <td className="p-4 font-bold text-blue-500">{product.usdtPrice}</td>
                                          <td className="p-4 text-center">
                                              <button 
                                                  onClick={() => updateProduct(product.id, { isVisible: product.isVisible === false ? true : false })}
                                                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${product.isVisible !== false ? 'bg-green-500' : 'bg-gray-500'}`}
                                              >
                                                  <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${product.isVisible !== false ? 'translate-x-5' : 'translate-x-1'}`} />
                                              </button>
                                              <div className="text-[10px] mt-1 text-[var(--glass-text-secondary)]">
                                                  {product.isVisible !== false ? '上架' : '下架'}
                                              </div>
                                          </td>
                                          <td className="p-4 text-right">
                                              <div className="flex justify-end gap-2">
                                                  <button 
                                                      onClick={() => { setEditingProduct(product); setShowAddProduct(true); }} 
                                                      className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors"
                                                  >
                                                      <Edit size={16}/>
                                                  </button>
                                                  <button 
                                                      onClick={() => deleteProduct(product.id)} 
                                                      className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                                  >
                                                      <Trash2 size={16}/>
                                                  </button>
                                              </div>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </div>
              )}
            </div>
          )}

          {/* PAYMENT & SYSTEM SETTINGS TABS */}
          {(activeTab === 'payment' || activeTab === 'system-settings') && (
             <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
                <div>
                    <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">{activeTab === 'payment' ? '支付配置' : '系统设置'}</h2>
                    <p className="text-[var(--glass-text-secondary)] mt-1">{activeTab === 'payment' ? '配置支付方式和费率' : '系统基础参数设置'}</p>
                </div>
                <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6 space-y-6">
                   {activeTab === 'payment' ? (
                      <div className="space-y-6">
                        {/* 1. Payment Mode */}
                        <div className="bg-[var(--glass-bg)]/50 p-4 rounded-xl border border-[var(--glass-border-outer)]">
                            <h3 className="text-[var(--glass-text-primary)] font-bold mb-4 flex items-center gap-2">
                                <Settings size={18} className="text-blue-400" /> 支付模式
                            </h3>
                            <div className="flex flex-wrap gap-4">
                                {[
                                    { id: 'round_robin', label: '轮询模式', desc: '按时间间隔自动切换' },
                                    { id: 'random', label: '随机模式', desc: '随机展示收款地址' },
                                    { id: 'manual', label: '手动模式', desc: '用户自主选择地址' }
                                ].map(mode => (
                                    <label key={mode.id} className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all flex-1 min-w-[200px] ${usdtConfig.paymentMode === mode.id ? 'bg-blue-500/10 border-blue-500/50' : 'bg-[var(--glass-bg)] border-[var(--glass-border-outer)] hover:border-[var(--glass-border-inner)]'}`}>
                                        <input 
                                            type="radio" 
                                            name="paymentMode" 
                                            checked={usdtConfig.paymentMode === mode.id}
                                            onChange={() => {
                                                updateUsdtConfig({ paymentMode: mode.id });
                                                logAdminAction('update', 'config', `切换支付模式: ${mode.label}`);
                                            }}
                                            className="w-4 h-4 text-blue-500 bg-transparent border-gray-500 focus:ring-blue-500"
                                        />
                                        <div>
                                            <div className={`font-bold ${usdtConfig.paymentMode === mode.id ? 'text-blue-400' : 'text-[var(--glass-text-primary)]'}`}>{mode.label}</div>
                                            <div className="text-xs text-[var(--glass-text-secondary)]">{mode.desc}</div>
                                        </div>
                                    </label>
                                ))}
                            </div>

                            {usdtConfig.paymentMode === 'round_robin' && (
                                <div className="mt-4 flex items-center gap-3 animate-fade-in">
                                    <label className="text-sm text-[var(--glass-text-secondary)]">轮询间隔 (分钟):</label>
                                    <input 
                                         type="number" 
                                         min="1"
                                         value={usdtConfig.rotationInterval || 10}
                                         onChange={(e) => updateUsdtConfig({ rotationInterval: parseInt(e.target.value) || 10 })}
                                         className="w-24 glass-input text-center"
                                     />
                                    <span className="text-xs text-[var(--glass-text-secondary)]">每隔指定时间自动切换下一个地址</span>
                                </div>
                            )}
                        </div>

                        {/* 2. Wallet Management */}
                        <div className="bg-[var(--glass-bg)]/50 p-4 rounded-xl border border-[var(--glass-border-outer)]">
                            <h3 className="text-[var(--glass-text-primary)] font-bold mb-4 flex items-center gap-2">
                                <Wallet size={18} className="text-purple-400" /> 收款钱包管理
                            </h3>
                            
                            <div className="space-y-3 mb-4">
                                {usdtConfig.wallets && usdtConfig.wallets.map((wallet, idx) => (
                                    <div key={wallet.id} className="flex items-center gap-3 bg-[var(--glass-bg)]/30 p-3 rounded-lg border border-[var(--glass-border-outer)] group hover:border-[var(--glass-border-inner)] transition-colors">
                                        <div className="w-8 h-8 rounded-full bg-[var(--glass-bg)] flex items-center justify-center text-xs font-mono text-[var(--glass-text-secondary)] border border-[var(--glass-border-outer)]">
                                            {idx + 1}
                                        </div>
                                        <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-3 gap-2 items-center">
                                            <div className="text-sm text-[var(--glass-text-primary)] font-medium truncate" title={wallet.label}>{wallet.label || '无备注'}</div>
                                            <div className="text-xs text-[var(--glass-text-secondary)] font-mono truncate md:col-span-2" title={wallet.address}>
                                                <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 mr-2">{wallet.network}</span>
                                                {wallet.address}
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => handleDeleteWallet(wallet.id)}
                                            className="p-2 text-[var(--glass-text-secondary)] hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                                            title="删除"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="pt-4 mt-2 border-t border-[var(--glass-border-outer)]">
                                <h4 className="text-sm font-medium text-[var(--glass-text-secondary)] mb-3 flex items-center gap-2">
                                    <Plus size={14} /> 添加新收款地址
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                                    <div className="md:col-span-3">
                                        <input 
                                            placeholder="备注 (例如: 主钱包)" 
                                            value={newWallet.label}
                                            onChange={(e) => setNewWallet({...newWallet, label: e.target.value})}
                                            className="w-full glass-input text-sm"
                                        />
                                    </div>
                                    <div className="md:col-span-7">
                                        <input 
                                            placeholder="钱包地址 (TRC20)" 
                                            value={newWallet.address}
                                            onChange={(e) => setNewWallet({...newWallet, address: e.target.value})}
                                            className="w-full glass-input font-mono text-sm"
                                        />
                                    </div>
                                    <div className="md:col-span-2">
                                        <button 
                                            onClick={handleAddWallet}
                                            className="w-full h-full min-h-[46px] bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 active:scale-95"
                                        >
                                            添加
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3. Basic Settings */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                             <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm">汇率 (1 USDT = ?)</label>
                             <input 
                               type="number"
                               value={usdtConfig.exchangeRate} 
                               onChange={(e) => updateUsdtConfig({ exchangeRate: e.target.value })}
                               className="glass-input"
                             />
                          </div>
                          <div>
                             <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm">最低充值金额 (USDT)</label>
                             <input 
                               type="number"
                               value={usdtConfig.minRecharge || 10} 
                               onChange={(e) => updateUsdtConfig({ minRecharge: e.target.value })}
                               className="glass-input"
                             />
                          </div>
                          <div>
                             <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm">最低提现金额 (USDT)</label>
                             <input 
                               type="number"
                               value={usdtConfig.minWithdrawal || 100} 
                               onChange={(e) => updateUsdtConfig({ minWithdrawal: e.target.value })}
                               className="glass-input"
                             />
                          </div>
                        </div>
                        <div>
                           <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm">支付说明</label>
                           <textarea 
                             value={usdtConfig.instructions} 
                             onChange={(e) => updateUsdtConfig({ instructions: e.target.value })}
                             className="glass-input"
                             rows="3"
                           />
                        </div>
                      </div>
                   ) : (
                      <div className="space-y-6">
                        {/* 1. 基础与安全设置 */}
                        <div className="glass-panel p-6 rounded-2xl border border-[var(--glass-border-outer)]">
                           <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-6 flex items-center gap-2">
                               <Globe className="text-blue-400" size={20} /> 基础与安全设置
                           </h3>
                           
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                               <div>
                                   <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm font-medium">网站标题 (Site Title)</label>
                                   <input 
                                       value={basicConfig?.siteTitle || ''} 
                                       onChange={(e) => updateBasicConfig({ siteTitle: e.target.value })}
                                       className="glass-input w-full"
                                       placeholder="StarLink Pay"
                                   />
                               </div>
                               <div>
                                   <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm font-medium">网站图标 (Favicon)</label>
                                   <div className="flex items-center gap-3">
                                       <div className="w-10 h-10 rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] flex items-center justify-center overflow-hidden shrink-0">
                                           {basicConfig?.favicon ? (
                                               <img src={basicConfig.favicon} alt="Favicon" className="w-6 h-6 object-contain" />
                                           ) : (
                                               <span className="text-xs text-[var(--glass-text-tertiary)]">ICO</span>
                                           )}
                                       </div>
                                       <div className="flex-1 relative">
                                           <input 
                                               type="file" 
                                               accept=".ico,.png,.jpg" 
                                               onChange={handleFaviconUpload}
                                               className="absolute inset-0 opacity-0 cursor-pointer z-10 w-full h-full"
                                           />
                                           <button className="glass-button w-full text-xs py-2.5">点击上传图标</button>
                                       </div>
                                   </div>
                               </div>
                               <div className="col-span-1 md:col-span-2">
                                   <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm font-medium">站点地址 (Site URL)</label>
                                   <input 
                                       value={basicConfig?.siteUrl || ''} 
                                       onChange={(e) => updateBasicConfig({ siteUrl: e.target.value })}
                                       className="glass-input w-full font-mono text-sm"
                                       placeholder="https://example.com"
                                   />
                                   <p className="text-xs text-[var(--glass-text-tertiary)] mt-1.5">用于生成邀请链接。留空则自动使用当前访问域名。</p>
                               </div>
                               
                               <div className="col-span-1 md:col-span-2 pt-4 border-t border-[var(--glass-border-outer)]">
                                   <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm font-medium">后台访问路径 (Security)</label>
                                   <div className="flex gap-3">
                                     <div className="relative flex-1">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--glass-text-tertiary)] text-sm">/</span>
                                        <input 
                                          value={newAdminPath} 
                                          onChange={(e) => setNewAdminPath(e.target.value)}
                                          className="glass-input w-full pl-6"
                                          placeholder="admin"
                                        />
                                     </div>
                                     <button onClick={async () => {
                                         if (newAdminPath !== adminPath) {
                                             // Validation: Only allow alphanumeric and underscore/hyphen
                                             if (!/^[a-zA-Z0-9_-]+$/.test(newAdminPath)) {
                                                 toast.error("路径只能包含字母、数字、下划线和连字符");
                                                 return;
                                             }

                                             const confirmed = await showConfirm(
                                                 `确定要修改后台路径为 /${newAdminPath} 吗？\n\n修改后：\n1. 当前页面将失效，请立即使用新路径访问。\n2. 前台所有管理入口将自动更新。\n3. 旧路径将无法访问后台。`,
                                                 '修改后台路径'
                                             );

                                             if (confirmed) {
                                                 try {
                                                     // 1. 使用专用接口，确保数据正确保存
                                                     const res = await fetch('/api/admin/update-path', {
                                                         method: 'POST',
                                                         headers: { 'Content-Type': 'application/json' },
                                                         body: JSON.stringify({ path: newAdminPath })
                                                     });
                                                     
                                                     const result = await res.json();
                                                     if (!res.ok || !result.success) throw new Error(result.error || "Save failed");

                                                     // 2. 更新本地状态 (Update local context)
                                                     updateAdminPath(newAdminPath);
                                                     
                                                     // 3. Force Refresh from Server to ensure consistency
                                                     if (refreshAdminPath) {
                                                         await refreshAdminPath();
                                                     }

                                                     toast.success("修改成功，正在跳转...");
                                                     
                                                     // 4. 延迟跳转，给数据库写入时间
                                                     setTimeout(() => {
                                                         handleLogout();
                                                         window.location.href = '/'; 
                                                     }, 2000);
                                                 } catch (error) {
                                                     console.error("Failed to update admin path:", error);
                                                     toast.error("修改失败，请重试: " + error.message);
                                                 }
                                             }
                                         }
                                     }} className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 px-6 rounded-xl font-bold transition-all text-sm whitespace-nowrap">
                                         修改路径
                                     </button>
                                   </div>
                                   <div className="flex justify-between items-center mt-1.5">
                                       <p className="text-xs text-[var(--glass-text-tertiary)] flex items-center gap-1">
                                           <Lock size={12} /> 修改后访问地址将变为: domain.com/{newAdminPath}
                                       </p>
                                       <p className="text-xs text-blue-400 font-mono">
                                           当前生效路径: /{adminPath}
                                       </p>
                                   </div>
                               </div>
                           </div>
                        </div>

                        {/* 2. 用户与返利设置 */}
                        <div className="glass-panel p-6 rounded-2xl border border-[var(--glass-border-outer)]">
                           <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-6 flex items-center gap-2">
                               <UsersIcon className="text-purple-400" size={20} /> 用户与返利设置
                           </h3>

                           <div className="space-y-6">
                               <div className="flex items-center justify-between p-4 bg-[var(--glass-bg)]/30 rounded-xl border border-[var(--glass-border-outer)]">
                                   <div>
                                       <label className="block text-[var(--glass-text-primary)] font-bold text-sm mb-1">强制邀请码</label>
                                       <p className="text-xs text-[var(--glass-text-tertiary)]">开启后，新用户注册时必须填写有效的邀请码才能通过。</p>
                                   </div>
                                   <div className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer ${registerConfig?.invitationCodeRequired ? 'bg-blue-600' : 'bg-gray-600/30'}`}
                                        onClick={() => updateRegisterConfig({ invitationCodeRequired: !registerConfig?.invitationCodeRequired })}
                                   >
                                     <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform shadow-sm ${registerConfig?.invitationCodeRequired ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                   </div>
                               </div>

                               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                   <div>
                                       <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm font-medium">返利模式 (Rebate Mode)</label>
                                       <CustomSelect 
                                           value={referralConfig?.mode || 'recurring'}
                                           onChange={(e) => updateReferralConfig({ mode: e.target.value })}
                                           options={[
                                               { value: 'recurring', label: '循环返利 (每次充值都返)' },
                                               { value: 'first_time', label: '首次返利 (仅首充返利)' }
                                           ]}
                                       />
                                   </div>
                                   <div>
                                       <label className="block text-[var(--glass-text-secondary)] mb-2 text-sm font-medium">返利比例 (Percentage)</label>
                                       <div className="relative">
                                           <input 
                                               type="number"
                                               min="0"
                                               max="100"
                                               value={referralConfig?.percentage || 0}
                                               onChange={(e) => updateReferralConfig({ percentage: parseFloat(e.target.value) })}
                                               className="glass-input w-full pr-10"
                                           />
                                           <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--glass-text-secondary)] font-bold">%</span>
                                       </div>
                                   </div>
                               </div>
                               
                               <div className="p-4 bg-blue-500/5 rounded-xl border border-blue-500/10">
                                   <p className="text-xs text-blue-400 font-bold mb-2 flex items-center gap-1"><Info size={12} /> 规则预览：</p>
                                   <ul className="text-xs text-[var(--glass-text-secondary)] space-y-1 list-disc pl-4 opacity-80">
                                       <li>每邀请一位好友注册，享受<span className="text-[var(--glass-text-primary)] font-bold">{referralConfig?.mode === 'first_time' ? '首充' : '循环'}返利</span>的 <span className="text-[var(--glass-text-primary)] font-bold">{referralConfig?.percentage}%</span>。</li>
                                       <li>例如：好友充值 100 USDT，您将获得 <span className="text-[var(--glass-text-primary)] font-bold">{(100 * (referralConfig?.percentage || 0) / 100).toFixed(2)} USDT</span> 的返利佣金。</li>
                                   </ul>
                               </div>
                           </div>
                        </div>

                        {/* 3. 客服配置 */}
                        <div className="glass-panel p-6 rounded-2xl border border-[var(--glass-border-outer)]">
                           <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-6 flex items-center gap-2">
                               <MessageSquare className="text-green-400" size={20} /> 客服配置
                           </h3>
                           
                           <div className="space-y-3">
                               {contactConfig?.contacts?.map((contact, index) => (
                                   <div key={contact.id || index} className="flex items-center gap-3 bg-[var(--glass-bg)]/30 p-3 rounded-xl border border-[var(--glass-border-outer)] group hover:border-[var(--glass-border-inner)] transition-colors">
                                       <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center text-green-500 border border-green-500/20">
                                           <span className="font-bold text-xs">CS{index + 1}</span>
                                       </div>
                                       <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
                                           <input 
                                               value={contact.name}
                                               onChange={(e) => {
                                                   const newContacts = [...(contactConfig.contacts || [])];
                                                   newContacts[index] = { ...contact, name: e.target.value };
                                                   updateContactConfig({ contacts: newContacts });
                                               }}
                                               className="glass-input text-sm h-10"
                                               placeholder="客服名称"
                                           />
                                           <input 
                                               value={contact.link}
                                               onChange={(e) => {
                                                   const newContacts = [...(contactConfig.contacts || [])];
                                                   newContacts[index] = { ...contact, link: e.target.value };
                                                   const updates = { contacts: newContacts };
                                                   if (index === 0) updates.telegram = e.target.value;
                                                   updateContactConfig(updates);
                                               }}
                                               className="glass-input text-sm font-mono h-10"
                                               placeholder="Telegram 链接 (https://t.me/...)"
                                           />
                                       </div>
                                       <button 
                                           onClick={() => {
                                               const newContacts = contactConfig.contacts.filter((_, i) => i !== index);
                                               updateContactConfig({ contacts: newContacts });
                                           }}
                                           className="p-2.5 text-[var(--glass-text-tertiary)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                                           title="删除此客服"
                                       >
                                           <Trash2 size={18} />
                                       </button>
                                   </div>
                               ))}

                               <button 
                                   onClick={() => {
                                       const newId = (contactConfig.contacts?.length > 0 ? Math.max(...contactConfig.contacts.map(c => c.id || 0)) : 0) + 1;
                                       const newContact = { id: newId, name: `客服${newId}`, link: '' };
                                       const newContacts = [...(contactConfig.contacts || []), newContact];
                                       updateContactConfig({ contacts: newContacts });
                                   }}
                                   className="w-full py-3 rounded-xl border border-dashed border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:border-blue-500 hover:text-blue-500 hover:bg-blue-500/5 transition-all flex items-center justify-center gap-2 text-sm font-bold mt-2"
                               >
                                   <Plus size={16} /> 添加客服联系方式
                               </button>
                           </div>
                        </div>
                      </div>
                   )}
                </div>
             </div>
          )}

          {/* TUTORIALS TAB */}
          {activeTab === 'frontend-tutorials' && (
            <TutorialsTab />
          )}



          {/* FRONTEND CONFIG TABS */}
          {activeTab.startsWith('frontend-') && activeTab !== 'frontend-tutorials' && (
             <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
                <div>
                    <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">
                        {activeTab === 'frontend-banner' && 'Banner 配置'}
                        {activeTab === 'frontend-footer' && '页脚配置'}
                        {activeTab === 'frontend-feed' && '实时动态'}
                    </h2>
                    <p className="text-[var(--glass-text-secondary)] mt-1">
                        {activeTab === 'frontend-banner' && '自定义首页顶部的 Banner 内容和活动卡片'}
                        {activeTab === 'frontend-footer' && '自定义页面底部的品牌和版权信息'}
                        {activeTab === 'frontend-feed' && '配置首页实时充值弹幕的参数'}
                    </p>
                </div>

                {/* Banner Config */}
                {activeTab === 'frontend-banner' && (
                <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6">
                   <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-4">Banner 内容设置</h3>
                   <div className="space-y-4">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">主标题 1</label>
                          <input
                            value={bannerConfig.title1}
                            onChange={(e) => updateBannerConfig({ title1: e.target.value })}
                            className="glass-input"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">主标题 2</label>
                          <input
                            value={bannerConfig.title2}
                            onChange={(e) => updateBannerConfig({ title2: e.target.value })}
                            className="glass-input"
                          />
                        </div>
                     </div>
                     <div>
                        <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">描述文本</label>
                        <textarea
                          value={bannerConfig.description}
                          onChange={(e) => updateBannerConfig({ description: e.target.value })}
                          className="glass-input"
                          rows="2"
                        />
                     </div>
                     <div>
                        <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">顶部标签 (Tag)</label>
                        <input
                          value={bannerConfig.tag}
                          onChange={(e) => updateBannerConfig({ tag: e.target.value })}
                          className="glass-input"
                        />
                     </div>

                     <div className="pt-4 border-t border-[var(--glass-border-outer)]">
                        <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-3">活动卡片配置</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                           <input
                              value={bannerConfig.cardTitle}
                              onChange={(e) => updateBannerConfig({ cardTitle: e.target.value })}
                              className="glass-input"
                              placeholder="卡片标题"
                           />
                           <input
                              value={bannerConfig.cardDate}
                              onChange={(e) => updateBannerConfig({ cardDate: e.target.value })}
                              className="glass-input"
                              placeholder="活动日期"
                           />
                           <input
                              value={bannerConfig.cardTag}
                              onChange={(e) => updateBannerConfig({ cardTag: e.target.value })}
                              className="glass-input"
                              placeholder="卡片标签"
                           />
                        </div>
                     </div>
                   </div>
                </div>
                )}

                {/* Feed Config */}
                {activeTab === 'frontend-feed' && (
                <div className="space-y-6">
                  {/* Basic Settings */}
                  <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-4">基本设置</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-[var(--glass-text-primary)]">启用实时动态</p>
                          <p className="text-xs text-[var(--glass-text-secondary)]">在首页显示实时充值弹幕动态</p>
                        </div>
                        <button
                          onClick={() => updateFeedConfig({ enabled: !feedConfig.enabled })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${feedConfig.enabled ? 'bg-blue-500' : 'bg-gray-400'}`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${feedConfig.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">最小间隔 (毫秒)</label>
                          <input
                            type="number"
                            value={feedConfig.minDelay ?? 800}
                            onChange={(e) => updateFeedConfig({ minDelay: parseInt(e.target.value) || 800 })}
                            className="glass-input"
                            min="100"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">最大间隔 (毫秒)</label>
                          <input
                            type="number"
                            value={feedConfig.maxDelay ?? 2500}
                            onChange={(e) => updateFeedConfig({ maxDelay: parseInt(e.target.value) || 2500 })}
                            className="glass-input"
                            min="100"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Nickname Management */}
                  <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-[var(--glass-text-primary)]">昵称管理</h3>
                      <button onClick={loadFeedNicknames} className="text-xs text-blue-400 hover:text-blue-300">刷新</button>
                    </div>
                    <div className="text-xs text-[var(--glass-text-secondary)] mb-3">共 {feedNicknames.length} 个昵称</div>

                    {/* Add nickname */}
                    <div className="flex gap-2 mb-4">
                      <input
                        value={newFeedNickname}
                        onChange={(e) => setNewFeedNickname(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addFeedNickname()}
                        className="glass-input flex-1"
                        placeholder="输入新昵称..."
                      />
                      <button
                        onClick={addFeedNickname}
                        className="glass-btn px-4 py-2 text-sm font-medium flex items-center gap-1"
                      >
                        <Plus size={14} /> 添加
                      </button>
                    </div>

                    {/* Search */}
                    <input
                      value={feedNicknameSearch}
                      onChange={(e) => setFeedNicknameSearch(e.target.value)}
                      className="glass-input mb-3"
                      placeholder="搜索昵称..."
                    />

                    {/* Nickname list */}
                    {feedLoading ? (
                      <div className="text-center py-6 text-[var(--glass-text-secondary)] text-sm">加载中...</div>
                    ) : (
                      <div className="max-h-80 overflow-y-auto custom-scrollbar space-y-2">
                        {feedNicknames
                          .filter(n => !feedNicknameSearch || n.name.includes(feedNicknameSearch))
                          .map(nick => (
                            <div key={nick.id} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--glass-bg-inner)] border border-[var(--glass-border-inner)]">
                              {editingFeedNickname?.id === nick.id ? (
                                <>
                                  <input
                                    value={editingFeedNickname.name}
                                    onChange={(e) => setEditingFeedNickname({ ...editingFeedNickname, name: e.target.value })}
                                    onKeyDown={(e) => e.key === 'Enter' && updateFeedNickname()}
                                    className="glass-input flex-1 py-1 text-sm"
                                    autoFocus
                                  />
                                  <button onClick={updateFeedNickname} className="text-green-400 hover:text-green-300 p-1"><CheckCircle size={14} /></button>
                                  <button onClick={() => setEditingFeedNickname(null)} className="text-gray-400 hover:text-gray-300 p-1"><X size={14} /></button>
                                </>
                              ) : (
                                <>
                                  <span className="flex-1 text-sm text-[var(--glass-text-primary)]">{nick.name}</span>
                                  <button onClick={() => setEditingFeedNickname(nick)} className="text-blue-400 hover:text-blue-300 p-1"><Edit size={14} /></button>
                                  <button onClick={() => deleteFeedNickname(nick.id)} className="text-red-400 hover:text-red-300 p-1"><Trash2 size={14} /></button>
                                </>
                              )}
                            </div>
                          ))}
                        {feedNicknames.filter(n => !feedNicknameSearch || n.name.includes(feedNicknameSearch)).length === 0 && (
                          <div className="text-center py-6 text-[var(--glass-text-secondary)] text-sm">
                            {feedNicknameSearch ? '没有匹配的昵称' : '暂无昵称，请添加'}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                )}

                {/* Footer Config */}
                {activeTab === 'frontend-footer' && (
                 <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-6">
                   <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-4">页脚内容设置</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        value={footerConfig.brandName1}
                        onChange={(e) => updateFooterConfig({ brandName1: e.target.value })}
                        className="glass-input"
                        placeholder="品牌名部分 1"
                      />
                      <input
                        value={footerConfig.brandName2}
                        onChange={(e) => updateFooterConfig({ brandName2: e.target.value })}
                        className="glass-input"
                        placeholder="品牌名部分 2"
                      />
                      <textarea
                        value={footerConfig.description}
                        onChange={(e) => updateFooterConfig({ description: e.target.value })}
                        className="md:col-span-2 glass-input"
                        placeholder="页脚描述"
                        rows="2"
                      />
                      <input
                        value={footerConfig.copyright}
                        onChange={(e) => updateFooterConfig({ copyright: e.target.value })}
                        className="md:col-span-2 glass-input"
                        placeholder="版权信息"
                      />
                   </div>
                </div>
                )}
             </div>
          )}

        </div>
      </main>

      {/* User Details Modal */}
      {viewingUser && (
          <UserDetailsModal 
              user={viewingUser} 
              onClose={() => setViewingUser(null)} 
              usersDb={usersDb}
              onEdit={(user) => {
                  setEditingUser(user);
              }}
              onDelete={handleDeleteUser}
          />
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <EditUserModal 
          user={editingUser} 
          usersDb={usersDb}
          onClose={() => setEditingUser(null)} 
          onSave={handleUpdateUser}
          onDelete={handleDeleteUser}
        />
      )}

      {/* Add/Edit Category Modal */}
      {(showAddCategory || editingCategory) && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) { setShowAddCategory(false); setEditingCategory(null); } }}>
            <div className="glass rounded-2xl p-6 w-full max-w-4xl border border-[var(--glass-border-outer)] animate-fade-in-up shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar" onClick={(e) => e.stopPropagation()}>
               <div className="flex justify-between items-center mb-6 border-b border-[var(--glass-border-outer)] pb-4">
                   <h3 className="text-xl font-bold text-[var(--glass-text-primary)]">{editingCategory ? '编辑类目' : '添加类目'}</h3>
                   <button onClick={() => {setShowAddCategory(false); setEditingCategory(null);}} className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] p-1 rounded-full hover:bg-[var(--glass-border-outer)] transition-colors">
                       <X size={20} />
                   </button>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Column: Basic Info & Images */}
                  <div className="space-y-6">
                      <div className="glass-panel p-4 rounded-xl">
                          <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                              <span className="w-1 h-4 bg-blue-500 rounded-full"></span>
                              基础信息
                          </h4>
                          <div className="space-y-4">
                              <div>
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5">类目名称</label>
                                <input 
                                  value={editingCategory ? editingCategory.name : newCategory.name}
                                  onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, name: e.target.value}) : setNewCategory({...newCategory, name: e.target.value})}
                                  className="glass-input w-full"
                                  placeholder="例如: 抖音 (Douyin)"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5">描述</label>
                                <input 
                                  value={editingCategory ? editingCategory.description : newCategory.description}
                                  onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, description: e.target.value}) : setNewCategory({...newCategory, description: e.target.value})}
                                  className="glass-input w-full"
                                  placeholder="例如: 中国版抖音，非TikTok Global"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5">商品标签</label>
                                    <CustomSelect
                                      value={editingCategory ? editingCategory.tag : newCategory.tag}
                                      onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, tag: e.target.value}) : setNewCategory({...newCategory, tag: e.target.value})}
                                      options={[
                                          { value: "", label: "-- 无标签 --" },
                                          ...(Array.isArray(tags) && tags.length > 0 ? tags.map(t => ({ value: t.name, label: t.name })) : [])
                                      ]}
                                      placeholder="选择标签"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5">排序 (越小越前)</label>
                                    <input 
                                      type="number"
                                      value={editingCategory ? editingCategory.sortOrder : newCategory.sortOrder}
                                      onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, sortOrder: e.target.value}) : setNewCategory({...newCategory, sortOrder: e.target.value})}
                                      className="glass-input w-full"
                                    />
                                  </div>
                              </div>
                          </div>
                      </div>

                      <div className="glass-panel p-4 rounded-xl">
                          <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                              <span className="w-1 h-4 bg-purple-500 rounded-full"></span>
                              数据展示 (虚拟)
                          </h4>
                          <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5">评分</label>
                                <input 
                                  type="number"
                                  step="0.1"
                                  max="5.0"
                                  value={editingCategory ? editingCategory.rating : newCategory.rating}
                                  onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, rating: parseFloat(e.target.value)}) : setNewCategory({...newCategory, rating: parseFloat(e.target.value)})}
                                  className="glass-input w-full"
                                  placeholder="4.9"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5">已售数</label>
                                <input 
                                  value={editingCategory ? editingCategory.soldCount : newCategory.soldCount}
                                  onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, soldCount: e.target.value}) : setNewCategory({...newCategory, soldCount: e.target.value})}
                                  className="glass-input w-full"
                                  placeholder="10w+"
                                />
                              </div>
                          </div>
                      </div>

                      <div className="glass-panel p-4 rounded-xl">
                          <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                              <span className="w-1 h-4 bg-green-500 rounded-full"></span>
                              图片设置
                          </h4>
                          <div className="space-y-4">
                              <div>
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-2">类目图标 (建议 1:1)</label>
                                <div className="flex items-start gap-4">
                                    <div className={`relative w-20 h-20 flex-shrink-0 rounded-xl border-2 border-dashed flex flex-col items-center justify-center transition-all overflow-hidden cursor-pointer hover:border-blue-500/50 hover:bg-blue-500/5 ${
                                        (editingCategory ? editingCategory.icon : newCategory.icon) ? 'border-blue-500/50 bg-blue-500/5' : 'border-[var(--glass-border-outer)]'
                                    }`}>
                                        {/* Image Upload Logic (Simplified for brevity but fully functional) */}
                                        {(editingCategory ? editingCategory.icon : newCategory.icon) ? (
                                            <div className="relative w-full h-full group/icon">
                                                <img src={editingCategory ? editingCategory.icon : newCategory.icon} alt="" className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover/icon:opacity-100 transition-opacity" onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleRemoveImage(!!editingCategory);
                                                }}>
                                                    <Trash2 size={16} className="text-white" />
                                                </div>
                                            </div>
                                        ) : (
                                            <ImageIcon size={24} className="text-[var(--glass-text-tertiary)]" />
                                        )}
                                        <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, !!editingCategory)} className="absolute inset-0 opacity-0 cursor-pointer" />
                                    </div>
                                    <div className="text-xs text-[var(--glass-text-tertiary)] leading-relaxed">
                                        支持 JPG, PNG, WebP 等格式。<br/>系统会自动优化显示效果。
                                    </div>
                                </div>
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-2">轮播图 (建议 9:16)</label>
                                <div className="flex flex-wrap gap-2">
                                    {((editingCategory ? editingCategory.images : newCategory.images) || []).map((img, idx) => (
                                        <div key={idx} className="relative w-14 h-20 group rounded-lg overflow-hidden border border-[var(--glass-border-outer)]">
                                            <img src={img} alt="" className="w-full h-full object-cover" />
                                            <button onClick={(e) => { e.preventDefault(); handleRemoveCategoryCarouselImage(idx, !!editingCategory); }} className="absolute top-0.5 right-0.5 p-0.5 bg-red-500/80 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><X size={10} /></button>
                                        </div>
                                    ))}
                                    <div className="relative w-14 h-20 rounded-lg border-2 border-dashed border-[var(--glass-border-outer)] hover:border-blue-500/50 hover:bg-blue-500/5 flex flex-col items-center justify-center transition-all cursor-pointer">
                                        <Plus size={16} className="text-[var(--glass-text-secondary)]" />
                                        <input type="file" accept="image/*" onChange={(e) => handleCategoryCarouselUpload(e, !!editingCategory)} className="absolute inset-0 opacity-0 cursor-pointer" />
                                    </div>
                                </div>
                              </div>
                          </div>
                      </div>
                  </div>

                  {/* Right Column: Details & Notices */}
                  <div className="space-y-6 flex flex-col h-full">
                      <div className="glass-panel p-4 rounded-xl flex-1 flex flex-col">
                          <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                              <span className="w-1 h-4 bg-orange-500 rounded-full"></span>
                              详情配置 (HTML)
                          </h4>
                          <div className="space-y-4 flex-1 flex flex-col">
                              <div className="flex-1 flex flex-col">
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5 flex justify-between">
                                    <span>商品详情</span>
                                    <span className="text-[10px] text-[var(--glass-text-tertiary)]">支持 &lt;h3&gt;, &lt;p&gt;, &lt;ul&gt; 等标签</span>
                                </label>
                                <textarea 
                                  value={editingCategory ? editingCategory.productDetails : newCategory.productDetails}
                                  onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, productDetails: e.target.value}) : setNewCategory({...newCategory, productDetails: e.target.value})}
                                  className="glass-input font-mono text-xs flex-1 min-h-[150px] resize-none"
                                  placeholder="<h3 class='text-xl font-bold mb-4'>产品亮点</h3>..."
                                />
                              </div>

                              <div className="flex-1 flex flex-col">
                                <label className="block text-xs font-medium text-[var(--glass-text-secondary)] mb-1.5 flex justify-between">
                                    <span>注意事项</span>
                                    <span className="text-[10px] text-[var(--glass-text-tertiary)]">支持 &lt;li&gt;, &lt;span&gt; 等标签</span>
                                </label>
                                <textarea 
                                  value={editingCategory ? editingCategory.productNotes : newCategory.productNotes}
                                  onChange={(e) => editingCategory ? setEditingCategory({...editingCategory, productNotes: e.target.value}) : setNewCategory({...newCategory, productNotes: e.target.value})}
                                  className="glass-input font-mono text-xs flex-1 min-h-[120px] resize-none"
                                  placeholder="<ul class='list-disc list-inside'><li>注意...</li></ul>"
                                />
                              </div>
                          </div>
                      </div>
                  </div>
               </div>

               <div className="flex gap-3 pt-6 border-t border-[var(--glass-border-outer)] mt-6">
                 <button onClick={() => {setShowAddCategory(false); setEditingCategory(null);}} className="px-6 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] transition-colors">取消</button>
                 <button onClick={handleSaveCategory} className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:brightness-110 shadow-lg shadow-blue-500/20 transition-all">
                    {editingCategory ? '保存修改' : '确认创建'}
                 </button>
               </div>
            </div>
         </div>
      )}

      {/* Add/Edit Product Modal - Fully Expanded */}
      {(showAddProduct || editingProduct) && (
         <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) { setShowAddProduct(false); setEditingProduct(null); } }}>
            <div className="glass rounded-2xl p-6 w-full max-w-2xl border border-[var(--glass-border-outer)] max-h-[90vh] overflow-y-auto animate-fade-in-up custom-scrollbar shadow-2xl" onClick={(e) => e.stopPropagation()}>
               <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold text-[var(--glass-text-primary)]">{editingProduct ? '编辑商品' : '添加商品'}</h3>
                  <button onClick={() => {setShowAddProduct(false); setEditingProduct(null);}} className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]"><X size={20}/></button>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">商品名称</label>
                    <input 
                      placeholder="例如: 抖音 (Douyin)" 
                      value={editingProduct ? editingProduct.name : newProduct.name}
                      onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, name: e.target.value}) : setNewProduct({...newProduct, name: e.target.value})}
                      className="glass-input"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">所属类目 (Category)</label>
                    <CustomSelect
                      value={(editingProduct ? editingProduct.categoryId : newProduct.categoryId) ?? ""}
                      onChange={(e) => {
                          const val = e.target.value ? parseInt(e.target.value) : null;
                          editingProduct ? setEditingProduct({...editingProduct, categoryId: val}) : setNewProduct({...newProduct, categoryId: val});
                      }}
                      options={[
                          { value: "", label: "-- 无类目 --" },
                          ...(Array.isArray(categories) ? categories.sort((a,b) => a.sortOrder - b.sortOrder).map(c => ({ value: c.id, label: c.name })) : [])
                      ]}
                      placeholder="选择类目"
                    />
                  </div>



                  <div>
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">标签 (Tag)</label>
                    <CustomSelect
                      value={editingProduct ? editingProduct.tag : newProduct.tag}
                      onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, tag: e.target.value}) : setNewProduct({...newProduct, tag: e.target.value})}
                      options={[
                          { value: "", label: "-- 无标签 --" },
                          ...(Array.isArray(tags) && tags.length > 0 ? tags.map(t => ({ value: t.name, label: t.name })) : [])
                      ]}
                      placeholder="选择标签"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">原价 (USDT/显示用)</label>
                    <input 
                      type="number"
                      placeholder="298.00" 
                      value={editingProduct ? editingProduct.originalPrice : newProduct.originalPrice}
                      onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, originalPrice: e.target.value}) : setNewProduct({...newProduct, originalPrice: e.target.value})}
                      className="glass-input"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">USDT 价格</label>
                    <input 
                      type="number"
                      placeholder="100.00" 
                      value={editingProduct ? editingProduct.usdtPrice : newProduct.usdtPrice}
                      onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, usdtPrice: e.target.value}) : setNewProduct({...newProduct, usdtPrice: e.target.value})}
                      className="w-full glass-input font-bold text-blue-500"
                    />
                  </div>

                  <div className="md:col-span-2 flex items-center gap-2 bg-[var(--glass-bg)]/50 p-3 rounded-xl border border-[var(--glass-border-outer)]">
                      <input 
                        type="checkbox"
                        id="isDisplayPrice"
                        checked={editingProduct ? editingProduct.isDisplayPrice : newProduct.isDisplayPrice}
                        onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, isDisplayPrice: e.target.checked}) : setNewProduct({...newProduct, isDisplayPrice: e.target.checked})}
                        className="w-5 h-5 rounded border-[var(--glass-border-outer)] bg-[var(--glass-bg)] text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="isDisplayPrice" className="text-sm text-[var(--glass-text-secondary)] cursor-pointer select-none">
                          设为首页展示价格 <span className="text-[var(--glass-text-tertiary)] text-xs">(勾选后，首页对应类目卡片将展示此商品的价格)</span>
                      </label>
                  </div>

                  <div className="md:col-span-2 flex items-center gap-2 bg-[var(--glass-bg)]/50 p-3 rounded-xl border border-[var(--glass-border-outer)]">
                      <input 
                        type="checkbox"
                        id="isVisible"
                        checked={editingProduct ? (editingProduct.isVisible !== false) : (newProduct.isVisible !== false)}
                        onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, isVisible: e.target.checked}) : setNewProduct({...newProduct, isVisible: e.target.checked})}
                        className="w-5 h-5 rounded border-[var(--glass-border-outer)] bg-[var(--glass-bg)] text-green-600 focus:ring-green-500"
                      />
                      <label htmlFor="isVisible" className="text-sm text-[var(--glass-text-secondary)] cursor-pointer select-none">
                          上架销售 <span className="text-[var(--glass-text-tertiary)] text-xs">(取消勾选后，商品将下架隐藏，前端自动重新排版)</span>
                      </label>
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">充值数量</label>
                    <input 
                      type="number"
                      placeholder="例如: 1000" 
                      value={editingProduct ? editingProduct.amount : newProduct.amount}
                      onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, amount: e.target.value}) : setNewProduct({...newProduct, amount: e.target.value})}
                      className="glass-input"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-1">单位 (Currency)</label>
                    <input 
                      placeholder="例如: 抖币" 
                      value={editingProduct ? editingProduct.currency : newProduct.currency}
                      onChange={(e) => editingProduct ? setEditingProduct({...editingProduct, currency: e.target.value}) : setNewProduct({...newProduct, currency: e.target.value})}
                      className="glass-input"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs text-[var(--glass-text-secondary)] mb-2">商品图片</label>
                    <div className="space-y-3">
                      {/* Image Upload Area */}
                      <div className="relative border-2 border-dashed border-[var(--glass-border-outer)] rounded-xl p-6 text-center hover:border-blue-500/50 transition-colors cursor-pointer group">
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={(e) => handleProductImageUpload(e, !!editingProduct)}
                          className="absolute inset-0 opacity-0 cursor-pointer"
                          disabled={isUploading}
                        />
                        <div className="flex flex-col items-center gap-2">
                          <ImageIcon size={24} className="text-[var(--glass-text-tertiary)] group-hover:text-blue-500 transition-colors" />
                          <p className="text-xs text-[var(--glass-text-secondary)]">
                            {isUploading ? '上传中...' : '点击或拖拽上传图片'}
                          </p>
                        </div>
                      </div>

                      {/* Image Preview */}
                      {(editingProduct?.images && editingProduct.images.length > 0) || (newProduct?.images && newProduct.images.length > 0) ? (
                        <div className="grid grid-cols-3 gap-2">
                          {(editingProduct?.images || newProduct?.images || []).map((img, idx) => (
                            <div key={idx} className="relative group">
                              <img src={img} alt={`Product ${idx}`} className="w-full h-24 object-cover rounded-lg border border-[var(--glass-border-outer)]" />
                              <button
                                type="button"
                                onClick={() => handleRemoveProductImage(idx, !!editingProduct)}
                                className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--glass-text-tertiary)] text-center py-2">暂无图片</p>
                      )}
                    </div>
                  </div>


               </div>

               <div className="flex gap-3 pt-6 border-t border-[var(--glass-border-outer)] mt-6">
                  <button onClick={() => {setShowAddProduct(false); setEditingProduct(null);}} className="flex-1 py-3 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)]">取消</button>
                  <button 
                    onClick={handleSaveProduct} 
                    className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-500/20"
                  >
                     {editingProduct ? '保存修改' : '确认添加'}
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* Image Preview Modal */}


      {/* Notifications Toast */}
      <div className="fixed top-24 right-4 z-[100] flex flex-col gap-4 pointer-events-none">
          {notifications.map(n => (
              <div key={n.id} className="flex items-start w-[360px] p-4 text-[var(--glass-text-primary)] glass shadow-xl border border-[var(--glass-border-outer)] rounded-lg animate-fade-in-right backdrop-blur-md relative gap-3 pointer-events-auto">
                  <div className="inline-flex items-center justify-center flex-shrink-0 w-10 h-10 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)]">
                      {n.icon || <Info size={20} className="text-blue-400"/>}
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                      <h4 className="text-sm font-bold mb-0.5">{n.title}</h4>
                      <div className="text-xs text-[var(--glass-text-secondary)] leading-relaxed break-words font-medium">{n.message}</div>
                  </div>
                  <button onClick={() => setNotifications(prev => prev.filter(x => x.id !== n.id))} className="absolute top-3 right-3 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors p-1 rounded-md hover:bg-[var(--glass-border-outer)]">
                      <X size={16} />
                  </button>
              </div>
          ))}
      </div>

      {/* Create User Modal */}


      <AdminChat currentUser={user} mode="floating" />

    </div>
  );
};

export default AdminDashboard;