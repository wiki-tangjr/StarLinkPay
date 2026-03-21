import React, { useState, useEffect } from 'react';
import { useQueueTime } from '../hooks/useQueueTime';
import { useQueue } from '../context/QueueContext';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { useFeed } from '../context/FeedContext';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { 
  User, ShoppingBag, Shield, LogOut, Save, Camera, 
  Clock, CheckCircle2, XCircle, ChevronRight, Key, LayoutGrid, Crown, CreditCard,
  Copy, Check, Info, Zap, HelpCircle, ChevronDown, CheckCircle, Heart, List, Edit,
  Share2, MessageSquare, Briefcase, Activity, Lock, Loader2,
  ChevronLeft, ChevronsLeft, ChevronsRight, Package, AlertCircle, Wallet, Gem
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PageContainer from '../components/PageContainer';
import VipBadge from '../components/VipBadge';
import ReferralSystem from '../components/dashboard/ReferralSystem';
import AgentApplication from '../components/dashboard/AgentApplication';
import PaymentConfirmModal from '../components/dashboard/PaymentConfirmModal';
import CancelOrderModal from '../components/dashboard/CancelOrderModal';
import CustomSelect from './admin/components/CustomSelect';
import '../styles/ios-theme.css';
import { getAvatarUrl } from '../utils/adminUtils';

const OrderCountdown = ({ createdAt, onExpire }) => {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const created = new Date(createdAt).getTime();
      const now = Date.now();
      
      // Safety check: If created within last 10 minutes, do not expire
      // This prevents immediate expiration due to clock skew or parsing issues
      if (now - created < 10 * 60 * 1000) {
          return 24 * 60 * 60 * 1000 - (now - created);
      }

      const expiresAt = created + 24 * 60 * 60 * 1000; // 24 hours
      const diff = expiresAt - now;

      if (diff <= 0) {
        return 0;
      }
      return diff;
    };

    const initialTime = calculateTimeLeft();
    setTimeLeft(initialTime);

    if (initialTime <= 0) {
        onExpire();
        return;
    }

    const timer = setInterval(() => {
      const diff = calculateTimeLeft();
      setTimeLeft(diff);
      if (diff <= 0) {
          clearInterval(timer);
          onExpire();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [createdAt]); // Intentionally omitting onExpire to prevent re-registration loops

  if (timeLeft <= 0) return null;

  const hours = Math.floor((timeLeft / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((timeLeft / 1000 / 60) % 60);
  const seconds = Math.floor((timeLeft / 1000) % 60);

  return (
    <span className="text-[10px] text-[var(--ios-warning)] font-mono mt-1 block flex items-center gap-1">
       <Clock size={10} />
       {hours.toString().padStart(2, '0')}:{minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')} 后失效
    </span>
  );
};

const QueueTimeDisplay = ({ pos, simConfig, isRecharging, active }) => {
    const { formattedTime } = useQueueTime(pos, simConfig);
    
    if (isRecharging) {
        return <span className="text-green-500 font-sans text-xl tracking-wide">请耐心等待</span>;
    }
    if (!active) {
        return '暂停中';
    }
    if (pos <= 0) {
        return <span className="text-[var(--ios-accent)]">即将到账</span>;
    }

    return `约 ${formattedTime}`;
};

const UserDashboard = () => {
  const { user, logout, updateProfile, changePassword, getUserOrders, createOrder, getDiscount, updateOrder, refreshUser } = useAuth();
  const { products, categories, usdtConfig, feedConfig } = useConfig();
  const { state: queueState, getEffectiveConfig } = useQueue();
  const { addRealTransaction } = useFeed();
  const { cart, removeFromCart, updateQuantity, getCartTotal, clearCart } = useCart();

  // Debug: Log user object
  useEffect(() => {
    if (user) {
      console.log('[UserDashboard] User object:', {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        avatarExists: !!user.avatar,
        avatarType: typeof user.avatar,
        avatarLength: user.avatar ? user.avatar.length : 0,
        createdAt: user.createdAt
      });
    }
  }, [user]);
  
  // Helper to get cookie
  const getCookie = (name) => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) return parts.pop().split(';').shift();
      return null;
  };

  const safeParseItems = (items) => {
      if (!items) return [];
      if (Array.isArray(items)) return items;
      if (typeof items === 'string') {
          try {
              return JSON.parse(items);
          } catch (e) {
              return [];
          }
      }
      return [];
  };

  const [manualWalletId, setManualWalletId] = useState(null);

  // Get active wallet address (fallback to legacy address if wallets array is empty)
  const displayWallet = React.useMemo(() => {
      // 1. Manual Mode
      if (usdtConfig.paymentMode === 'manual' && usdtConfig.wallets && usdtConfig.wallets.length > 0) {
          if (manualWalletId) {
              const found = usdtConfig.wallets.find(w => w.id === manualWalletId);
              if (found) return found;
          }
          // Default to first if not selected
          return usdtConfig.wallets[0];
      }

      // 2. Default/RoundRobin Mode
      if (usdtConfig.wallets && usdtConfig.wallets.length > 0) {
          return usdtConfig.wallets[0];
      }
      return { address: usdtConfig.address, network: usdtConfig.network || 'TRC20' };
  }, [usdtConfig, manualWalletId]);

  const displayAddress = displayWallet.address || '';
  const displayNetwork = displayWallet.network || 'TRC20';

  const effectiveConfig = getEffectiveConfig(user?.id);
  const { toast, showAlert } = useUI();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useState(new URLSearchParams(location.search));
  const [username, setUsername] = useState('');
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [viewingItems, setViewingItems] = useState(null);

  // Sync activeTab with URL params
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab) {
        // Map URL tab to internal state
        if (['overview', 'orders', 'recharge', 'vip', 'agent', 'queue'].includes(tab)) {
            setActiveTab(tab);
        }
    } else if (location.state?.tab) {
        setActiveTab(location.state.tab);
    }
  }, [location.search, location.state]);
  
  // Favorites State
  const [favorites, setFavorites] = useState([]);
  
  // Cart Pagination State
  const [cartPage, setCartPage] = useState(1);
  const [cartPageSize, setCartPageSize] = useState(4);
  const [isCartPageSizeOpen, setIsCartPageSizeOpen] = useState(false);
  
  const totalCartPages = Math.ceil(cart.length / cartPageSize) || 1;
  const paginatedCart = cart.slice((cartPage - 1) * cartPageSize, cartPage * cartPageSize);

  useEffect(() => {
    if (cartPage > totalCartPages && totalCartPages > 0) {
      setCartPage(totalCartPages);
    }
  }, [cart.length, totalCartPages, cartPage]);

  // Cart Checkout State
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  
  // IP Info State
  const [ipInfo, setIpInfo] = useState({ ip: '检测中...', location: '获取中...' });
  
  // Real-time Exchange Rate State
  const [realTimeExchangeRate, setRealTimeExchangeRate] = useState(null);

  // Cleanup invalid 'processing' orders that are NOT in the queue
  // [REMOVED] Legacy localStorage cleanup logic is no longer valid as we moved to Backend DB.

  useEffect(() => {
    const fetchRate = async () => {
      try {
        // Try CoinGecko first
        const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=cny');
        const data = await res.json();
        if (data.tether && data.tether.cny) {
          setRealTimeExchangeRate(data.tether.cny);
          return;
        }
      } catch (e) {
        console.warn('CoinGecko fetch failed, trying fallback...', e);
      }

      // Fallback: Open Exchange Rates (Approximate via USD)
      try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        const data = await res.json();
        if (data && data.rates && data.rates.CNY) {
            // USDT is slightly different from USD, usually +0.2% to +0.5% premium in C2C market, but here we just use USD rate as base
            // Or we can add a small premium manually if needed, but "Current Rate" usually implies spot rate
            setRealTimeExchangeRate(data.rates.CNY.toFixed(2));
        }
      } catch (e) {
         console.error('All exchange rate fetches failed', e);
         // Last resort fallback if everything fails
         setRealTimeExchangeRate('7.25'); 
      }
    };
    
    fetchRate();
    // Refresh every 1 hour
    const interval = setInterval(fetchRate, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
      // Fetch User IP
      const fetchIpInfo = async () => {
          try {
              const res = await fetch('https://ipapi.co/json/');
              if (!res.ok) throw new Error('IP Fetch Failed');
              const data = await res.json();
              setIpInfo({
                  ip: data.ip,
                  location: `${data.country_name} ${data.city}`
              });
          } catch (e) {
              // Fallback to user session fake IP if fetch fails
              setIpInfo({
                  ip: user?.lastLoginIp || '未知 IP',
                  location: '未知位置'
              });
          }
      };
      fetchIpInfo();
  }, [user]);

  useEffect(() => {
      if (user && categories) {
          const storedFavorites = JSON.parse(localStorage.getItem(`user_favorites_${user.id}`) || '[]');
          const favCategories = categories.filter(c => storedFavorites.includes(c.id));
          setFavorites(favCategories);
      }
  }, [user, categories, activeTab]);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);
  
  // Missing states restored
  const [isUploading, setIsUploading] = useState(false);
  const [viewingImage, setViewingImage] = useState(null);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [cancelType, setCancelType] = useState('single');

  const handleWithdrawSubmit = async (e) => {
      e.preventDefault();
      const amount = parseFloat(withdrawAmount);
      
      if (isNaN(amount) || amount <= 0) {
          toast.error('请输入有效的提现金额');
          return;
      }
      
      if (amount > (parseFloat(user.balance) || 0)) {
          toast.error('余额不足');
          return;
      }

      if (amount < (usdtConfig?.minWithdrawal || 100)) {
          toast.error(`最低提现金额为 ${usdtConfig?.minWithdrawal || 100} USDT`);
          return;
      }

      if (!withdrawAddress.trim()) {
          toast.error('请输入 TRC20-USDT 提现地址');
          return;
      }
      
      // Basic TRC20 address validation (starts with T, length 34)
      if (!withdrawAddress.startsWith('T') || withdrawAddress.length !== 34) {
          if (!window.confirm('检测到提现地址可能格式不正确（通常以T开头，长度34位），确认要继续吗？')) {
              return;
          }
      }

      setIsSubmittingWithdraw(true);

      try {
          // 1. Create Withdrawal Record
          const withdrawals = JSON.parse(localStorage.getItem('site_withdrawals_db') || '[]');
          const newWithdrawal = {
              id: Date.now(),
              userId: user.id,
              username: user.username,
              amount: amount,
              status: 'pending',
              method: 'USDT',
              address: withdrawAddress,
              type: 'user', // Distinguish from agent
              createdAt: new Date().toISOString()
          };
          withdrawals.unshift(newWithdrawal);
          localStorage.setItem('site_withdrawals_db', JSON.stringify(withdrawals));

          // 2. Update User Balance (Deduct Balance, Add to Frozen)
          // We need to read fresh DB to avoid conflicts
          const usersDb = JSON.parse(localStorage.getItem('site_users_db') || '[]');
          const userIndex = usersDb.findIndex(u => u.id === user.id);
          
          if (userIndex !== -1) {
              const currentUser = usersDb[userIndex];
              currentUser.balance = parseFloat((currentUser.balance - amount).toFixed(2));
              
              // Safe add to frozen
              const currentFrozen = parseFloat(currentUser.frozenBalance || 0);
              currentUser.frozenBalance = parseFloat((currentFrozen + amount).toFixed(2));
              
              usersDb[userIndex] = currentUser;
              localStorage.setItem('site_users_db', JSON.stringify(usersDb));
              
              // Update Session
              await updateProfile({ 
                  balance: currentUser.balance,
                  frozenBalance: currentUser.frozenBalance
              });
          }

          toast.success('提现申请已提交，请等待管理员审核');
          setIsWithdrawModalOpen(false);
          setWithdrawAmount('');
          setWithdrawAddress('');
          
          // Force reload to update UI
          window.dispatchEvent(new Event('storage'));

      } catch (error) {
          console.error("Withdrawal error", error);
          toast.error('提现申请失败: ' + error.message);
      } finally {
          setIsSubmittingWithdraw(false);
      }
  };

  const handleScreenshotUpload = async (e, orderId) => {
      const file = e.target.files[0];
      if (!file) return;

      // Validate file type
      if (!file.type.startsWith('image/')) {
          toast.error('请上传图片文件');
          return;
      }

      // Validate file size (e.g. 5MB)
      if (file.size > 5 * 1024 * 1024) {
          toast.error('图片大小不能超过 5MB');
          return;
      }

      setIsUploading(true);
      
      try {
          // 1. Upload Image to Server
          const formData = new FormData();
          formData.append('type', 'payment_screenshots'); // Append type FIRST for multer
          formData.append('image', file);

          const uploadRes = await fetch('/api/upload', {
              method: 'POST',
              headers: {
                  'Authorization': `Bearer ${getCookie('site_auth_token')}`
              },
              body: formData
          });

          if (!uploadRes.ok) {
              const errorData = await uploadRes.json();
              throw new Error(errorData.error || '上传失败');
          }

          const uploadData = await uploadRes.json();
          const imageUrl = uploadData.url;

          if (!imageUrl) throw new Error('未获取到图片地址');

          // 2. Update Order with Image URL
          await updateOrder(orderId, { 
              paymentScreenshot: imageUrl, 
              status: 'review' 
          });
          
          const refreshedOrders = await getUserOrders();
          setOrders(refreshedOrders);
          toast.success('支付截图上传成功，请等待审核');
          
      } catch (error) {
          console.error("Image upload failed", error);
          toast.error(error.message || "图片上传失败，请重试");
      } finally {
          setIsUploading(false);
          // Clear input value to allow re-selecting same file if needed
          e.target.value = '';
      }
  };

  const handleOrderExpired = async (orderId) => {
      const order = orders.find(o => o.id === orderId);
      if (!order || order.status !== 'pending') return;

      // Double check time
      const created = new Date(order.createdAt).getTime();
      const now = Date.now();
      const diff = (created + 24 * 60 * 60 * 1000) - now;
      
      if (diff <= 0) {
          try {
              await updateOrder(orderId, { status: 'failed', rejectionReason: '超时未支付，系统自动取消' });
              const refreshedOrders = await getUserOrders();
              setOrders(refreshedOrders);
          } catch (e) {
              console.error("Expire order failed", e);
          }
      }
  };

  const handleCancelOrder = (orderId) => {
      const order = orders.find(o => o.id === orderId);
      if (order) {
          if (order.status !== 'processing') {
              if (order.paymentScreenshot) {
                  toast.error('已上传凭证的订单无法取消');
                  return;
              }
              if (order.status !== 'pending') {
                  toast.error('当前订单状态无法取消');
                  return;
              }
          }
      }
      setOrderToCancel(orderId);
      setCancelType('single');
      setIsCancelModalOpen(true);
  };

  const confirmCancelOrder = async () => {
      if (cancelType === 'all') {
          // Cancel all processing orders
          const processingOrders = orders.filter(o => o.status === 'processing');
          if (processingOrders.length === 0) {
               setIsCancelModalOpen(false);
               return;
          }
          
          try {
              // Parallel update (or server endpoint for batch)
              await Promise.all(processingOrders.map(o => 
                  updateOrder(o.id, { status: 'cancelled', rejectionReason: '用户一键清空排单' })
              ));
              const refreshedOrders = await getUserOrders();
              setOrders(refreshedOrders);
              toast.success('已清空所有排单');
          } catch (e) {
              toast.error('批量取消失败');
          }
      } else {
          if (!orderToCancel) return;
          const order = orders.find(o => o.id === orderToCancel);
          if (order) {
              try {
                  const newStatus = order.status === 'processing' ? 'cancelled' : 'failed';
                  await updateOrder(orderToCancel, { status: newStatus, rejectionReason: '用户主动取消' });
                  const refreshedOrders = await getUserOrders();
                  setOrders(refreshedOrders);
                  toast.success('订单已取消');
              } catch (e) {
                  toast.error('取消订单失败');
              }
          }
      }
      setIsCancelModalOpen(false);
      setOrderToCancel(null);
      setCancelType('single');
  };

  
  // Password State
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });
  
  // Orders State
  const [orders, setOrders] = useState([]);

  // Load orders on mount and listen for updates
  useEffect(() => {
      const loadOrders = async () => {
          const data = await getUserOrders();
          setOrders(data);
      };
      
      loadOrders();

      const handleStorageChange = (e) => {
          // If e is null (manual dispatch) or key is site_orders_db
          if (!e || !e.key || e.key === 'site_orders_db') {
              loadOrders();
          }
      };

      window.addEventListener('storage', handleStorageChange);
      // Listen for custom event if needed, but storage event manual dispatch works
      
      return () => window.removeEventListener('storage', handleStorageChange);
  }, [user]); // Re-run when user loads



  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isPageSizeOpen, setIsPageSizeOpen] = useState(false);

  // Queue Pagination State
  const [queueCurrentPage, setQueueCurrentPage] = useState(1);
  const [queuePageSize, setQueuePageSize] = useState(2);
  const [isQueuePageSizeOpen, setIsQueuePageSizeOpen] = useState(false);

  // Reset pagination when orders change or filter changes (if any)
  useEffect(() => {
    setCurrentPage(1);
    setQueueCurrentPage(1);
  }, [orders.length]);
  
  // Queue System Logic
  const getQueuePosition = (orderId) => {
      // Use state from Context (Synced)
      if (!queueState || !queueState.users) return { pos: 1, total: 1, passed: 0 };
      
      const userEntry = queueState.users.find(u => {
          if (u.orderId) return String(u.orderId) === String(orderId);
          if (String(u.id).startsWith('order_')) return String(u.id) === `order_${orderId}`;
          return false;
      });
      
      if (userEntry) {
          return { 
              pos: userEntry.position, 
              pos_display: userEntry.displayPosition, 
              total: queueState.users.length, 
              passed: userEntry.passedCount || 0 
          };
      }
      // If not found in queue yet (sync latency), return null to indicate loading/pending
      return null;
  };

  const handleClearQueue = () => {
      const processingOrders = orders.filter(o => o.status === 'processing' || o.status === 'recharging');
      if (processingOrders.length === 0) {
          toast.info('当前没有排单可清空');
          return;
      }
      setCancelType('all');
      setIsCancelModalOpen(true);
  };

  // Recharge State
  const [selectedProduct, setSelectedProduct] = useState(location.state?.product || null);
  const [amount, setAmount] = useState(location.state?.product?.usdtPrice || '');
  const [customAmount, setCustomAmount] = useState(new URLSearchParams(location.search).get('amount') || '');
  const [accountId, setAccountId] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeAccordion, setActiveAccordion] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('pending'); // pending, submitting, success
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentDesign, setPaymentDesign] = useState('A');
  
  // VIP Info
  const userVipLevel = user?.vipLevel || 'normal';
  const discount = (user && getDiscount) ? getDiscount(userVipLevel, user?.customDiscount) : 1;
  const discountLabel = user?.customDiscount ? `专属 ${Math.round(user.customDiscount * 100) / 10}折` : (userVipLevel === 'svip' ? '8折' : userVipLevel === 'vip' ? '9折' : '');
  
  // Calculate expiry date
  const getExpiryDate = () => {
      if (userVipLevel === 'normal') return null;
      if (user.vipExpiry) return new Date(user.vipExpiry);
      
      // Fallback: Try to find latest qualifying order (User request: based on Order Date)
      if (orders && orders.length > 0) {
           const sortedOrders = orders
            .filter(o => o.status === 'success')
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
           let qualifyingOrder = sortedOrders.find(o => {
                const price = parseFloat(o.price || o.amount || 0);
                if (userVipLevel === 'svip' && (price >= 1000 || (o.productName && o.productName.includes('SVIP')))) return true;
                if (userVipLevel === 'vip' && (price >= 500 || (o.productName && o.productName.includes('VIP')))) return true;
                return false;
            });
            
           // If no specific high-value order found, use the latest successful order (cumulative case)
           if (!qualifyingOrder && sortedOrders.length > 0) {
               qualifyingOrder = sortedOrders[0];
           }

           if (qualifyingOrder) {
               const orderDate = new Date(qualifyingOrder.createdAt);
               const expiry = new Date(orderDate);
               expiry.setFullYear(expiry.getFullYear() + 1);
               return expiry;
           }
      }
      
      return null;
  };
  
  const expiryDate = getExpiryDate();
  const daysRemaining = expiryDate ? Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24)) : 0;
  
  // Calculate consumption total (same logic as VipPage)
  const consumptionTotal = orders
    .filter(order => order.status === 'success')
    .filter(order => {
      // Exclude balance recharge
      if (String(order.productId).startsWith('recharge-')) return false;
      
      // Exclude VIP/SVIP packages
      const product = products.find(p => String(p.id) === String(order.productId));
      if (product && (product.platform === 'vip' || product.platform === 'svip')) return false;
      
      // Fallback check by name
      if (order.productName && (order.productName.includes('VIP会员') || order.productName.includes('SVIP') || order.productName.includes('权益包'))) return false;

      return true;
    })
    .reduce((sum, order) => sum + (parseFloat(order.price) || 0), 0);

  // Calculate current frozen amount (Pending/Processing orders)
  const currentFrozen = orders
    .filter(order => ['processing', 'pending', 'recharging'].includes(order.status))
    // Exclude balance recharge orders (as they add money, not consume)
    .filter(order => !(String(order.productId || '').startsWith('recharge-') || (order.productName && order.productName.includes('余额充值'))))
    .reduce((sum, order) => sum + (parseFloat(order.price || order.amount) || 0), 0);
  
  // Total Frozen = Manual Frozen (from User obj) + Order Frozen
  const totalFrozen = (parseFloat(user?.frozenBalance) || 0) + currentFrozen;

  // Calculate progress to next level
  const currentTotal = consumptionTotal;
  let nextLevelTarget = 0;
  let progressPercent = 0;
  let nextLevelName = '';
  
  if (userVipLevel === 'normal') {
      nextLevelTarget = 2000;
      nextLevelName = 'VIP';
      progressPercent = Math.min((currentTotal / nextLevelTarget) * 100, 100);
  } else if (userVipLevel === 'vip') {
      nextLevelTarget = 5000;
      nextLevelName = 'SVIP';
      progressPercent = Math.min((currentTotal / nextLevelTarget) * 100, 100);
  } else {
      progressPercent = 100;
  }
  
  // Preset recharge amounts
  const presetAmounts = [100, 300, 500, 1000, 2000, 5000];

  useEffect(() => {
    // Check if system is active before allowing access (optional, or just show warning)
    if (!queueState.config.active) {
        // We can choose to redirect or just show a toast
        // toast.warning('充值系统正在维护升级中，暂停接单');
    }

    if (!user) {
      navigate('/login');
      return;
    }
    setUsername(user.username);
    getUserOrders().then(data => setOrders(data));
    
    // Handle navigation with state (e.g. selecting a product from home)
    if (location.state?.product) {
        setActiveTab('recharge');
        setSelectedProduct(location.state.product);
        setAmount(location.state.product.usdtPrice);
        // Clear state to prevent re-triggering on refresh (optional, but good practice)
        window.history.replaceState({}, document.title);
    } else if (location.state?.tab) {
        setActiveTab(location.state.tab);
    }
  }, [user, navigate, getUserOrders, location.state]);

  const handleBuyCartItem = (item) => {
      navigate('/payment', { 
          state: { 
              product: item, 
              quantity: item.quantity, 
              category: categories.find(c => c.name === item.categoryName) // Try to find category object
          } 
      });
  };

  // Navigation helper to scroll to products
    const handleGoShopping = () => {
        navigate('/');
        // Wait for navigation then scroll
        setTimeout(() => {
            const productsSection = document.getElementById('products');
            if (productsSection) {
                productsSection.scrollIntoView({ behavior: 'smooth' });
            }
        }, 100);
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };

  const handleUpdateProfile = async () => {
    try {
      await updateProfile({ username });
      setIsEditingProfile(false);
      toast.success('个人信息更新成功');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      toast.warning('两次输入的新密码不一致');
      return;
    }
    try {
      await changePassword(passwords.current, passwords.new);
      setPasswords({ current: '', new: '', confirm: '' });
      await showAlert('密码修改成功，请重新登录', '提示', 'success');
      handleLogout();
    } catch (error) {
      toast.error(error.message);
    }
  };
  
  // Recharge Handlers
  const handleAmountSelect = (val) => {
      setAmount(val);
      setCustomAmount('');
      setSelectedProduct(null); // Clear product selection if choosing direct amount
  };

  const handleCustomAmountChange = (e) => {
      const val = e.target.value;
      setCustomAmount(val);
      setAmount(val);
      setSelectedProduct(null);
  };

  const finalAmount = parseFloat(amount || 0);
  const minRecharge = parseFloat(usdtConfig.minRecharge) || 100;
  // Discount only applies to products, not direct recharge
  // Use floor to truncate to 2 decimal places to match user request "only keep 2 decimal places"
  // but usually for price display we use toFixed(2).
  // If "not changing database" means backend stores full precision, frontend just truncates.
  const discountedAmount = selectedProduct 
      ? (finalAmount * discount).toFixed(2) 
      : finalAmount.toFixed(2);
  const isValidAmount = finalAmount >= minRecharge;

  const handleCopy = () => {
    navigator.clipboard.writeText(displayAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const toggleAccordion = (index) => {
    setActiveAccordion(activeAccordion === index ? null : index);
  };

  const handlePaymentClick = () => {
    if (paymentStatus !== 'pending') return;
    
    if (!isValidAmount) {
        setError(`最低充值金额为 ${minRecharge} USDT`);
        return;
    }

    if (selectedProduct && !accountId.trim()) {
      setError(`请输入${selectedProduct.name.split(' ')[0]} 账号 ID`);
      return;
    }

    setIsPaymentModalOpen(true);
  };

  const handleRealPaymentSubmit = async () => {
    setPaymentStatus('submitting');
    
    // Simulate submission delay to ensure spinner shows
    await new Promise(resolve => setTimeout(resolve, 800));

    try {
        const orderProductName = selectedProduct ? selectedProduct.name : '在线充值余额';
        const isMembership = selectedProduct && (selectedProduct.name.includes('VIP') || selectedProduct.name.includes('会员'));
        const isRecharge = !selectedProduct;

        const newOrder = await createOrder({
            productId: selectedProduct ? selectedProduct.id : 'recharge-balance', // Backend handles 'recharge-' if null or we pass items
            productName: orderProductName,
            amount: `${discountedAmount}`, // Backend expects number or string, but typically number. Let's send float.
            price: discountedAmount,
            status: 'pending', // Initial status is pending
            accountId: accountId, // Pass account ID
            accountType: selectedProduct ? selectedProduct.name.split(' ')[0] : '抖音', // Approximate account type
            // Pass items for backend structure
            items: selectedProduct ? [{
                id: selectedProduct.id,
                name: selectedProduct.name,
                price: discountedAmount,
                quantity: 1,
                displayImage: selectedProduct.icon
            }] : [{
                // Virtual item for balance recharge
                name: '在线充值余额',
                price: discountedAmount,
                quantity: 1,
                // Replace favicon.ico with a better looking coin/wallet icon
                displayImage: 'https://cdn-icons-png.flaticon.com/512/9496/9496843.png' // 3D Coin/Money Icon
            }]
        });
        const orderId = newOrder.id;

        // Join Queue Logic (Client side queue simulation or remove if backend handles it)
        // Queue logic removed (was local-only)

        setPaymentStatus('success'); 
        
        // Refresh orders
        const refreshedOrders = await getUserOrders();
        setOrders(refreshedOrders);

        // If bought membership, refresh user profile immediately to show new status
        if (isMembership) {
            await refreshUser();
        }
        // Do NOT auto close, let user see success screen in modal
    } catch (e) {
        console.error("Payment submit error", e);
        // Alert the user immediately if inside modal context
        alert("创建订单失败: " + e.message);
        setError("创建订单失败: " + e.message);
        setPaymentStatus('pending'); // Reset status so user can retry
    }
  };

  const handlePaymentModalClose = () => {
    setIsPaymentModalOpen(false);
    if (paymentStatus === 'success') {
        const returnUrl = new URLSearchParams(location.search).get('returnUrl');
        if (returnUrl) {
            navigate(returnUrl);
            return;
        }
        setPaymentStatus('pending');
        setActiveTab('orders'); // Switch to orders tab
    }
  };
  
  const tutorials = [
    {
      title: "如何购买 USDT？",
      content: (
        <div className="space-y-2 text-sm text-[var(--ios-text-secondary)]">
          <p>1. 注册并下载 欧易(OKX) 或 币安(Binance) App。</p>
          <p>2. 完成实名认证 (KYC)。</p>
          <p>3. 在首页点击“快捷买币”或“C2C交易”。</p>
          <p>4. 选择购买 USDT，输入金额，通过支付宝/微信/银行卡付款。</p>
          <p>5. 购买成功后，资金会在您的“资金账户”中。</p>
        </div>
      )
    },
    {
      title: "如何进行充值转账？",
      content: (
        <div className="space-y-2 text-sm text-[var(--ios-text-secondary)]">
          <p>1. 在交易所 App 中点击“资产” → “提币”。</p>
          <p>2. 选择 USDT，链名称选择 <span className="text-[var(--ios-danger)] font-bold">{displayNetwork}</span>。</p>
          <p>3. 复制本页面的充值地址粘贴到提币地址栏。</p>
          <p>4. 输入对应的充值金额（注意交易所可能会扣除 1 USDT 手续费）。</p>
          <p>5. 确认提币，等待网络确认（通常 1-3 分钟）。</p>
        </div>
      )
    },
    {
      title: "充值后多久到账？",
      content: "USDT 转账网络确认后，系统会自动检测。通常在 3-5 分钟内完成充值。如果超过 30 分钟未到账，请联系在线客服。"
    }
  ];

  if (!user) return null;

  return (
    <PageContainer className="bg-[var(--ios-bg-gradient)] text-[var(--ios-text-primary)] font-sans flex flex-col min-h-screen transition-colors duration-300">
      <Navbar />
      
      <div className="flex-1 container mx-auto px-4 py-8 mt-20">
        
        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Sidebar */}
          <aside className="w-full lg:w-72 space-y-6">
            {/* User Card */}
            <div className="ios-glass-card p-6 text-center relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-[var(--ios-accent)]/20 to-blue-600/20"></div>
              <div className="relative z-10 mt-8">
                <div className="w-24 h-24 mx-auto rounded-full p-1 bg-[var(--ios-card-bg)] relative mb-4">
                  <img
                    src={getAvatarUrl(user.avatar, user.username)}
                    alt={user.username}
                    className="w-full h-full rounded-full object-cover border-2 border-[var(--ios-accent)]/50 group-hover:border-[var(--ios-accent)] transition-colors"
                  />
                </div>
                <h2 className="text-xl font-bold text-[var(--ios-text-primary)] mb-1">{user.username}</h2>
                <div className="flex items-center justify-center space-x-2 mb-4">
                  <VipBadge level={user.vipLevel} />
                  <span 
                    className="text-xs text-[var(--ios-text-secondary)] bg-white/20 px-2 py-0.5 rounded cursor-pointer hover:bg-white/30 hover:text-[var(--ios-text-primary)] transition-colors"
                    onClick={() => {
                        navigator.clipboard.writeText(user.referralCode);
                        toast.success('邀请码已复制');
                    }}
                    title="点击复制邀请码"
                  >
                    邀请码: {user.referralCode}
                  </span>
                </div>
                
                <div className="space-y-3">
                   <div className="flex justify-between items-center text-sm text-[var(--ios-text-secondary)] py-2 border-t border-[var(--ios-card-border)]">
                      <span>注册时间</span>
                      <span className="font-mono text-sm text-[var(--ios-text-primary)]">
                        {(() => {
                          const d = new Date(user.createdAt);
                          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                        })()}
                      </span>
                   </div>
                   <div className="flex justify-between items-center text-sm text-[var(--ios-text-secondary)] py-2 border-t border-[var(--ios-card-border)]">
                      <span>IP 归属地</span>
                      <div className="text-right">
                          <p className="text-sm text-[var(--ios-text-primary)]">{ipInfo.location}</p>
                          <p className="font-mono text-xs text-[var(--ios-text-secondary)]">{ipInfo.ip}</p>
                      </div>
                   </div>
                   <button 
                      onClick={() => setIsEditingProfile(true)}
                      className="glass-btn w-full px-3 py-2 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 text-sm justify-center"
                   >
                      <User size={16} />
                      <span className="font-medium">编辑资料</span>
                   </button>
                </div>
              </div>
            </div>

            {/* Navigation */}
            <nav className="ios-glass-card overflow-hidden grid grid-cols-3 sm:grid-cols-4 lg:flex lg:flex-col lg:space-y-0 gap-[1px] lg:gap-0 p-0">
              <button
                onClick={() => setActiveTab('overview')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'overview' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <User size={20} className={activeTab === 'overview' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">账户概览</span>
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'overview' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>
              
              <button
                onClick={() => setActiveTab('orders')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'orders' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <ShoppingBag size={20} className={activeTab === 'orders' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">我的订单</span>
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'orders' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>

              <button
                onClick={() => setActiveTab('queue')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'queue' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <List size={20} className={activeTab === 'queue' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">排单中心</span>
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'queue' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>

              <button
                onClick={() => setActiveTab('favorites')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'favorites' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <Heart size={20} className={activeTab === 'favorites' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">我的收藏</span>
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'favorites' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>

              <button
                onClick={() => setActiveTab('cart')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'cart' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0 relative">
                  <ShoppingBag size={20} className={activeTab === 'cart' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">我的购物车</span>
                  {cart.length > 0 && (
                      <span className="absolute -top-1 -right-2 lg:static lg:ml-auto bg-[var(--ios-danger)] text-white text-[10px] lg:text-xs px-1.5 py-0.5 rounded-full">{cart.length}</span>
                  )}
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'cart' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>

              <button
                onClick={() => setActiveTab('recharge')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'recharge' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <CreditCard size={20} className={activeTab === 'recharge' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">在线充值</span>
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'recharge' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>
              
              <button
                onClick={() => setActiveTab('referral')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'referral' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <Share2 size={20} className={activeTab === 'referral' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">邀请返利</span>
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'referral' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>

              <button
                onClick={() => setActiveTab('agent')}
                className={`w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 ${
                  activeTab === 'agent' 
                    ? 'bg-white/50 text-[var(--ios-accent)] border-[var(--ios-accent)]' 
                    : 'border-transparent text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/30'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <Briefcase size={20} className={activeTab === 'agent' ? 'text-[var(--ios-accent)]' : ''} />
                  <span className="font-medium text-xs lg:text-base">申请代理</span>
                </div>
                <ChevronRight size={16} className={`hidden lg:block transition-transform ${activeTab === 'agent' ? 'rotate-90 text-[var(--ios-accent)]' : 'opacity-0'}`} />
              </button>
              
              <button
                onClick={() => navigate('/vip')}
                className="w-full flex flex-col lg:flex-row items-center justify-center lg:justify-between p-3 lg:p-4 transition-all lg:border-l-4 lg:border-transparent text-[var(--ios-warning)] hover:text-[var(--ios-warning)]/80 hover:bg-[var(--ios-warning)]/10 group"
              >
                <div className="flex flex-col lg:flex-row items-center lg:space-x-3 gap-1 lg:gap-0">
                  <Crown size={20} className="text-[var(--ios-warning)] group-hover:text-[var(--ios-warning)]/80 transition-colors" />
                  <span className="font-medium text-xs lg:text-base group-hover:text-[var(--ios-warning)]/80 transition-colors">会员中心</span>
                </div>
                <ChevronRight size={16} className="hidden lg:block transition-transform opacity-50 group-hover:text-[var(--ios-warning)] group-hover:opacity-100 group-hover:translate-x-1" />
              </button>

              <div className="hidden lg:block h-px bg-[var(--ios-card-border)] mx-4 my-2"></div>

              <button
                onClick={handleLogout}
                className="w-full flex flex-col lg:flex-row items-center justify-center lg:justify-start lg:space-x-3 p-3 lg:p-4 text-[var(--ios-danger)] hover:bg-[var(--ios-danger)]/10 hover:text-[var(--ios-danger)]/80 transition-colors lg:border-l-4 lg:border-transparent"
              >
                <LogOut size={20} />
                <span className="font-medium text-xs lg:text-base lg:mt-0 mt-1">退出登录</span>
              </button>
            </nav>
          </aside>

          {/* Content Area */}
          <main className="flex-1 ios-glass-card p-6 lg:p-8 shadow-lg min-h-[500px]">
            
            {activeTab === 'overview' && (
              <div className="space-y-6 animate-fade-in">
                {/* 顶部标题区 */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                   <div>
                      <h2 className="text-2xl font-bold text-[var(--ios-text-primary)]">账户概览</h2>
                      <p className="text-[var(--ios-text-secondary)] text-sm mt-1">欢迎回来，管理您的个人资产与安全设置</p>
                   </div>
                   <div className="hidden sm:block text-right">
                      <p className="text-xs text-[var(--ios-text-secondary)]">当前时间</p>
                      <p className="text-sm text-[var(--ios-text-secondary)] font-mono">{new Date().toLocaleDateString()}</p>
                   </div>
                </div>

                {/* 核心数据卡片区 */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                   
                   {/* 左侧：资产信息 (占1列) */}
                   <div className="ios-glass-card p-6 relative overflow-hidden flex flex-col justify-between group hover:border-[var(--ios-accent)]/30 transition-colors">
                      <div className="grid grid-cols-2 gap-4">
                         {/* 账户余额 */}
                         <div className="bg-[var(--ios-accent)]/5 rounded-2xl p-4 border border-[var(--ios-accent)]/10 hover:bg-[var(--ios-accent)]/10 transition-colors">
                            <div className="flex items-center gap-2 mb-2">
                               <div className="p-1.5 bg-[var(--ios-accent)]/20 rounded-lg text-[var(--ios-accent)]">
                                  <ShoppingBag size={16} />
                               </div>
                               <span className="text-[var(--ios-text-secondary)] text-xs font-medium">账户余额</span>
                            </div>
                            <div className="flex items-baseline gap-1">
                               <span className="text-2xl font-bold text-[var(--ios-text-primary)] tracking-tight">{(parseFloat(user.balance) || 0).toFixed(2)}</span>
                               <span className="text-xs text-[var(--ios-text-secondary)] font-medium ml-1">USDT</span>
                            </div>
                         </div>

                         {/* 当前冻结 */}
                         <div className="bg-gray-500/5 rounded-2xl p-4 border border-gray-500/10 hover:bg-gray-500/10 transition-colors">
                            <div className="flex items-center gap-2 mb-2">
                               <div className="p-1.5 bg-gray-500/20 rounded-lg text-gray-400">
                                  <Lock size={16} />
                               </div>
                               <span className="text-[var(--ios-text-secondary)] text-xs font-medium">当前冻结</span>
                            </div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-bold text-[var(--ios-text-primary)] tracking-tight">{(totalFrozen || 0).toFixed(2)}</span>
                              <span className="text-xs text-[var(--ios-text-secondary)] font-medium ml-1">USDT</span>
                           </div>
                         </div>

                         {/* 累计消费 */}
                         <div className="bg-[var(--ios-warning)]/5 rounded-2xl p-4 border border-[var(--ios-warning)]/10 hover:bg-[var(--ios-warning)]/10 transition-colors">
                            <div className="flex items-center gap-2 mb-2">
                               <div className="p-1.5 bg-[var(--ios-warning)]/20 rounded-lg text-[var(--ios-warning)]">
                                  <ShoppingBag size={16} />
                               </div>
                               <span className="text-[var(--ios-text-secondary)] text-xs font-medium">累计消费</span>
                            </div>
                            <div className="flex items-baseline gap-1">
                               <span className="text-2xl font-bold text-[var(--ios-text-primary)] tracking-tight">{consumptionTotal.toFixed(2)}</span>
                               <span className="text-xs text-[var(--ios-text-secondary)] font-medium ml-1">USDT</span>
                            </div>
                         </div>

                         {/* 累计充值 */}
                         <div className="bg-purple-500/5 rounded-2xl p-4 border border-purple-500/10 hover:bg-purple-500/10 transition-colors">
                            <div className="flex items-center gap-2 mb-2">
                               <div className="p-1.5 bg-purple-500/20 rounded-lg text-purple-500">
                                  <LayoutGrid size={16} />
                               </div>
                               <span className="text-[var(--ios-text-secondary)] text-xs font-medium">累计充值</span>
                            </div>
                            <div className="flex items-baseline gap-1">
                               <span className="text-2xl font-bold text-[var(--ios-text-primary)] tracking-tight">{(parseFloat(user.totalRecharge) || 0).toFixed(2)}</span>
                               <span className="text-xs text-[var(--ios-text-secondary)] font-medium ml-1">USDT</span>
                            </div>
                         </div>
                      </div>
                      
                      <div className="mt-6 grid grid-cols-2 gap-3">
                         <button 
                            onClick={() => navigate('/recharge')}
                            className="ios-btn ios-btn-primary w-full flex items-center justify-center space-x-2 shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0"
                         >
                            <Zap size={18} />
                            <span className="font-medium">立即充值</span>
                         </button>
                         <button 
                            onClick={() => setIsWithdrawModalOpen(true)}
                            className="ios-btn bg-white text-[var(--ios-text-primary)] border border-[var(--ios-card-border)] hover:bg-gray-50 w-full flex items-center justify-center space-x-2 shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0"
                         >
                            <Wallet size={18} />
                            <span className="font-medium">申请提现</span>
                         </button>
                      </div>
                   </div>

                   {/* Withdrawal Modal */}
                   {isWithdrawModalOpen && (
                        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setIsWithdrawModalOpen(false); }}>
                            <div className="bg-white border border-gray-100 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                                    <h3 className="text-xl font-bold text-[var(--ios-text-primary)] flex items-center gap-2">
                                        <Wallet size={24} className="text-[var(--ios-accent)]" />
                                        申请提现
                                    </h3>
                                    <button 
                                        onClick={() => setIsWithdrawModalOpen(false)}
                                        className="p-1.5 rounded-lg hover:bg-[var(--ios-card-border)] text-[var(--ios-text-secondary)] transition-colors"
                                    >
                                        <XCircle size={24} />
                                    </button>
                                </div>
                                
                                <form onSubmit={handleWithdrawSubmit} className="space-y-6">
                                    <div className="bg-[var(--ios-warning)]/10 border border-[var(--ios-warning)]/20 rounded-xl p-4 flex gap-3 items-start">
                                        <AlertCircle size={20} className="text-[var(--ios-warning)] shrink-0 mt-0.5" />
                                        <p className="text-sm text-[var(--ios-warning)] leading-relaxed">
                                            请务必正确填写您的 <strong>TRC20-USDT</strong> 钱包地址。
                                            <br/>
                                            如因地址填写错误导致资金丢失，平台概不负责。
                                        </p>
                                    </div>

                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <label className="block text-sm font-bold text-[var(--ios-text-primary)]">提现金额 (USDT)</label>
                                            <span className="text-xs text-red-500 font-bold bg-red-500/10 px-2 py-1 rounded-lg border border-red-500/20 flex items-center gap-1">
                                                <AlertCircle size={12} />
                                                最低提现: 300 USDT
                                            </span>
                                        </div>
                                        <div className="relative">
                                            <input 
                                                type="number" 
                                                value={withdrawAmount}
                                                onChange={(e) => setWithdrawAmount(e.target.value)}
                                                placeholder={`当前余额: ${(parseFloat(user.balance) || 0).toFixed(2)}`}
                                                min={usdtConfig?.minWithdrawal || 100}
                                                step="0.01"
                                                className="ios-input !pl-4 !pr-24 font-mono text-lg h-12"
                                                required
                                            />
                                            <button 
                                                type="button"
                                                onClick={() => setWithdrawAmount((user.balance || 0).toString())}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--ios-accent)] bg-[var(--ios-accent)]/10 px-3 py-1.5 rounded-lg hover:bg-[var(--ios-accent)]/20 transition-colors"
                                            >
                                                全部提现
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-[var(--ios-text-primary)] mb-2">
                                            TRC20 提现地址
                                            <span className="text-xs font-normal text-[var(--ios-text-secondary)] ml-2 opacity-80">
                                                (请务必确认网络为 TRC20)
                                            </span>
                                        </label>
                                        <input 
                                            type="text" 
                                            value={withdrawAddress}
                                            onChange={(e) => setWithdrawAddress(e.target.value)}
                                            placeholder="请粘贴您的 USDT-TRC20 钱包地址"
                                            className="ios-input font-mono text-base h-12"
                                            required
                                        />
                                    </div>

                                    <div className="pt-2">
                                        <button 
                                            type="submit" 
                                            disabled={isSubmittingWithdraw || (parseFloat(user.balance) || 0) <= 0}
                                            className="ios-btn ios-btn-primary w-full py-3 shadow-lg flex items-center justify-center gap-2"
                                        >
                                            {isSubmittingWithdraw ? (
                                                <>
                                                    <Loader2 size={18} className="animate-spin" />
                                                    提交中...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle size={18} />
                                                    确认提现
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                   )}

                   {/* 右侧：VIP 状态 (占1列) */}
                   <div className={`ios-glass-card p-6 relative overflow-hidden flex flex-col justify-between group transition-all duration-300 shadow-md hover:shadow-xl
                      ${user.vipLevel === 'svip' 
                         ? 'bg-gradient-to-br from-purple-900/30 to-indigo-900/30 border-purple-500/40 hover:border-purple-500/60' 
                         : user.vipLevel === 'vip' 
                           ? 'bg-gradient-to-br from-amber-900/30 to-orange-900/30 border-amber-500/40 hover:border-amber-500/60'
                           : 'hover:border-[var(--ios-card-border)]'
                      }
                   `}>
                      <div className="absolute top-0 right-0 p-24 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>

                      <div>
                         <div className="flex items-center justify-between mb-4">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg
                              ${user.vipLevel === 'svip' ? 'bg-purple-600 text-white shadow-purple-500/40' : user.vipLevel === 'vip' ? 'bg-amber-500 text-white shadow-amber-500/40' : 'bg-gray-800 text-gray-400'}
                           `}>
                              {user.vipLevel === 'svip' ? (
                                 <Gem size={24} className="fill-white" />
                              ) : user.vipLevel === 'vip' ? (
                                 <Crown size={24} className="fill-white" />
                              ) : (
                                 <LayoutGrid size={24} />
                              )}
                           </div>
                           <VipBadge level={user.vipLevel} />
                        </div>
                         
                         <h3 className={`text-lg font-bold mb-2 ${user.vipLevel === 'svip' ? 'text-purple-600' : user.vipLevel === 'vip' ? 'text-amber-600' : 'text-[var(--ios-text-primary)]'}`}>
                           {user.vipLevel === 'svip' ? '尊享 SVIP 特权' : user.vipLevel === 'vip' ? '尊享 VIP 特权' : '升级解锁特权'}
                         </h3>
                         
                         {(user.vipLevel === 'vip' || user.vipLevel === 'svip') ? (
                            <div className="mb-4">
                                <div className="flex flex-col items-start mb-2">
                                    <span className="text-xs text-[var(--ios-text-secondary)] mb-1">会员有效期剩余</span>
                                    <div className="flex items-baseline gap-1">
                                        <span className={`text-3xl font-mono font-bold ${daysRemaining < 30 ? 'text-[var(--ios-danger)]' : 'text-[var(--ios-text-primary)]'}`}>
                                            {daysRemaining}
                                        </span>
                                        <span className="text-sm font-medium text-[var(--ios-text-secondary)]">天</span>
                                    </div>
                                </div>
                                <div className="w-full h-2 bg-black/20 rounded-full overflow-hidden shadow-inner border border-white/5">
                                    <div 
                                        className={`h-full rounded-full ${user.vipLevel === 'svip' ? 'bg-gradient-to-r from-purple-500 to-indigo-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'}`} 
                                        style={{ width: `${Math.min((daysRemaining / 365) * 100, 100)}%` }}
                                    ></div>
                                </div>
                                <p className="text-xs font-medium text-[var(--ios-text-secondary)] mt-2 text-right opacity-80">到期时间: {expiryDate?.toLocaleDateString()}</p>
                            </div>
                         ) : (
                            <div className="mb-4">
                                <div className="flex justify-between items-end mb-1">
                                    <span className="text-xs text-[var(--ios-text-secondary)]">距离 {nextLevelName} 还差</span>
                                    <span className="text-sm font-mono font-bold text-[var(--ios-accent)]">
                                        {Math.max(nextLevelTarget - currentTotal, 0)} USDT
                                    </span>
                                </div>
                                <div className="w-full h-1.5 bg-gray-700/50 rounded-full overflow-hidden shadow-inner">
                                    <div 
                                        className="h-full bg-gradient-to-r from-[var(--ios-accent)] to-blue-500 rounded-full transition-all duration-1000" 
                                        style={{ width: `${progressPercent}%` }}
                                    ></div>
                                </div>
                            </div>
                         )}

                         <p className="text-sm text-[var(--ios-text-secondary)] leading-relaxed min-h-[40px]">
                           {user.vipLevel === 'svip' 
                              ? '您已是尊贵的 SVIP 至尊会员，享受全场商品 8 折优惠、极速秒到账特权、7x24小时专属客服服务，以及不定期大群内USDT红包福利。' 
                              : user.vipLevel === 'vip'
                                ? '您已是尊贵的 VIP 会员，享受全场 9 折优惠，优先处理订单。继续消费升级 SVIP，解锁更多顶级权益。'
                                : '消费满额自动升级，最高享 8 折优惠。解锁极速到账通道及专属客服服务，开启您的尊贵特权体验。'
                           }
                        </p>
                      </div>

                      <button 
                         onClick={() => navigate('/vip')}
                         className="ios-btn ios-btn-primary mt-4 w-full justify-center shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0"
                      >
                         <span>查看权益详情</span>
                         <ChevronRight size={14} className="transition-transform group-hover/btn:translate-x-1"/>
                      </button>
                   </div>
                </div>

                {/* 安全设置板块 - 重新排版 */}
                <div className="ios-glass-card overflow-hidden hover:border-[var(--ios-card-border)] transition-colors">
                   <div className="p-6 border-b border-[var(--ios-card-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/[0.02]">
                      <div className="flex items-center gap-4">
                         <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500/10 to-orange-500/10 border border-red-500/10 flex items-center justify-center shrink-0">
                            <Shield size={24} className="text-[var(--ios-danger)]" />
                         </div>
                         <div>
                            <h3 className="text-lg font-bold text-[var(--ios-text-primary)]">安全中心</h3>
                            <p className="text-sm text-[var(--ios-text-secondary)] mt-1">建议定期修改密码以保护账户安全</p>
                         </div>
                      </div>
                      <div className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--ios-success)]/10 border border-[var(--ios-success)]/20 text-[var(--ios-success)] text-sm font-bold">
                         <CheckCircle size={16} />
                         账户状态正常
                      </div>
                   </div>
                   
                   <div className="p-6 lg:p-8">
                      <form onSubmit={handleChangePassword} className="max-w-4xl">
                         <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            {/* 左侧说明区 */}
                            <div className="lg:col-span-4 space-y-4">
                               <div className="p-4 rounded-xl bg-[var(--ios-accent)]/5 border border-[var(--ios-accent)]/10">
                                  <h4 className="text-[var(--ios-accent)] font-bold text-lg mb-3 flex items-center gap-2">
                                     <Info size={20} /> 密码安全提示
                                  </h4>
                                  <ul className="text-sm text-[var(--ios-text-secondary)] space-y-3 list-disc pl-4 leading-relaxed">
                                     <li>密码长度至少8位。</li>
                                     <li>必须包含数字和字母。</li>
                                     <li>建议使用特殊符号增加强度。</li>
                                     <li>定期更换密码可有效降低被盗风险。</li>
                                   </ul>
                               </div>
                            </div>

                            {/* 右侧表单区 */}
                            <div className="lg:col-span-8 space-y-6">
                               {/* 当前密码 */}
                               <div>
                                  <label className="block text-sm font-medium text-[var(--ios-text-secondary)] mb-2">当前密码</label>
                                  <div className="relative group">
                                     <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-[var(--ios-accent)] transition-colors">
                                        <Key size={18} />
                                     </div>
                                     <input
                                        type="password"
                                        value={passwords.current}
                                        onChange={(e) => setPasswords({...passwords, current: e.target.value})}
                                        className="ios-input !pl-14"
                                        placeholder="验证您的当前密码"
                                        required
                                     />
                                  </div>
                               </div>
                               
                               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  {/* 新密码 */}
                                  <div>
                                     <label className="block text-sm font-medium text-[var(--ios-text-secondary)] mb-2">新密码</label>
                                     <div className="relative group">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-[var(--ios-accent)] transition-colors">
                                           <Key size={18} />
                                        </div>
                                        <input
                                        type="password"
                                        value={passwords.new}
                                        onChange={(e) => setPasswords({...passwords, new: e.target.value})}
                                        className="ios-input !pl-14"
                                        placeholder="设置新的登录密码"
                                        required
                                     />
                                     </div>
                                  </div>

                                  {/* 确认新密码 */}
                                  <div>
                                     <label className="block text-sm font-medium text-[var(--ios-text-secondary)] mb-2">确认新密码</label>
                                     <div className="relative group">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-[var(--ios-accent)] transition-colors">
                                           <Key size={18} />
                                        </div>
                                        <input
                                        type="password"
                                        value={passwords.confirm}
                                        onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
                                        className="ios-input !pl-14"
                                        placeholder="再次输入以确认"
                                        required
                                     />
                                     </div>
                                  </div>
                               </div>

                               <div className="flex items-center justify-end pt-4">
                                  <button
                                     type="submit"
                                     className="ios-btn ios-btn-primary px-8 py-3 rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 active:scale-95 flex items-center gap-2"
                                  >
                                     <CheckCircle size={18} />
                                     更新密码
                                  </button>
                               </div>
                            </div>
                         </div>
                      </form>
                   </div>
                </div>
                {/* Items Detail Modal for User (Queue Tab) */}
                {viewingItems && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewingItems(null); }}>
                        <div className="ios-glass-card rounded-2xl p-6 w-full max-w-lg shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-between mb-4 pb-4 border-b border-[var(--ios-card-border)]">
                                <h3 className="text-xl font-bold text-[var(--ios-text-primary)] flex items-center gap-2">
                                    <Package size={20} className="text-[var(--ios-accent)]" />
                                    订单商品详情
                                </h3>
                                <button 
                                    onClick={() => setViewingItems(null)}
                                    className="p-1.5 rounded-lg hover:bg-[var(--ios-card-border)] text-[var(--ios-text-secondary)] transition-colors"
                                >
                                    <XCircle size={20} />
                                </button>
                            </div>
                            
                            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                                <div className="flex items-center justify-between text-sm text-[var(--ios-text-secondary)] mb-2 px-2">
                                    <span>商品名称</span>
                                    <span>数量</span>
                                </div>
                                {safeParseItems(viewingItems.items).map((item, idx) => (
                                    <div key={idx} className="bg-white/5 rounded-xl p-3 border border-[var(--ios-card-border)] flex items-center justify-between hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-[var(--ios-accent)]/10 flex items-center justify-center text-xl shadow-sm">
                                                📦
                                            </div>
                                            <div>
                                                <div className="font-bold text-[var(--ios-text-primary)] text-sm">{item.name}</div>
                                                {item.price && (
                                                    <div className="text-xs text-[var(--ios-text-secondary)]">{parseFloat(item.price).toFixed(2)} USDT</div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="font-mono font-bold text-[var(--ios-text-primary)] bg-[var(--ios-card-border)] px-3 py-1 rounded-lg text-sm">
                                            x{item.quantity}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 pt-4 border-t border-[var(--ios-card-border)] flex justify-between items-center text-sm">
                                <span className="text-[var(--ios-text-secondary)]">共 {safeParseItems(viewingItems.items).length} 种商品</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-[var(--ios-text-secondary)]">总计:</span>
                                    <span className="font-bold text-[var(--ios-accent)] text-lg">{parseFloat(viewingItems.amount).toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] mb-2">我的订单</h2>
                  <p className="text-[var(--ios-text-secondary)] text-sm">查看您的历史充值记录</p>
                </div>

                <div className="ios-glass-card overflow-hidden shadow-xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--ios-card-border)] bg-white/[0.05] text-[var(--ios-text-secondary)] text-xs font-medium uppercase tracking-wider">
                          <th className="p-3 pl-4">订单号</th>
                          <th className="p-3">商品信息</th>
                          <th className="p-3">金额</th>
                          <th className="p-3">状态</th>
                          <th className="p-3">支付凭证</th>
                          <th className="p-3">完成截图</th>
                          <th className="p-3 text-right pr-4">时间</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ios-card-border)] text-sm">
                        {orders.length > 0 ? orders.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(order => (
                          <tr key={order.id} className="group hover:bg-white/[0.02] transition-colors duration-200">
                            <td className="p-3 pl-4">
                                <button 
                                        onClick={() => {
                                            navigator.clipboard.writeText(order.id);
                                            toast.success('订单号已复制');
                                        }}
                                        className="font-mono text-[var(--ios-accent)] font-bold text-sm bg-[var(--ios-accent)]/10 hover:bg-[var(--ios-accent)]/20 border border-[var(--ios-accent)]/20 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2 group/id shadow-sm"
                                        title="点击复制完整订单号"
                                    >
                                        <span>#{order.id}</span>
                                        <Copy size={12} className="opacity-70 group-hover/id:opacity-100 transition-opacity" />
                                    </button>
                            </td>
                            <td className="p-3">
                                <div className="font-medium text-[var(--ios-text-primary)] group-hover:text-[var(--ios-text-primary)] transition-colors">{order.productName || '未知商品'}</div>
                                {order.items && order.items.length > 0 && !order.productName?.includes('在线充值余额') && (
                                    <div className="mt-1.5">
                                        <button 
                                            onClick={() => setViewingItems(order)}
                                            className="text-xs font-bold text-[var(--ios-accent)] hover:text-[var(--ios-accent)]/80 bg-[var(--ios-accent)]/10 hover:bg-[var(--ios-accent)]/20 px-2 py-1 rounded-lg transition-colors flex items-center gap-1 w-fit"
                                        >
                                            <Package size={12} />
                                            查看商品详情
                                        </button>
                                    </div>
                                )}
                            </td>
                            <td className="p-3">
                                <span className="font-bold text-[var(--ios-accent)] text-base">{parseFloat(order.amount).toFixed(2)}</span>
                            </td>
                            <td className="p-3">
                              <div className="flex flex-col items-start gap-1">
                                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shadow-sm ${
                                    order.status === 'success' ? 'bg-[var(--ios-success)]/10 text-[var(--ios-success)] border-[var(--ios-success)]/20 shadow-[var(--ios-success)]/5' : 
                                    order.status === 'processing' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20 shadow-blue-500/5' :
                                    order.status === 'recharging' ? 'bg-green-500/10 text-green-500 border-green-500/20 shadow-green-500/5' :
                                    order.status === 'review' ? 'bg-purple-500/10 text-purple-500 border-purple-500/20 shadow-purple-500/5' :
                                    order.status === 'pending' ? 'bg-[var(--ios-warning)]/10 text-[var(--ios-warning)] border-[var(--ios-warning)]/20 shadow-[var(--ios-warning)]/5' :
                                    'bg-[var(--ios-danger)]/10 text-[var(--ios-danger)] border-[var(--ios-danger)]/20 shadow-[var(--ios-danger)]/5'
                                  }`}>
                                    {order.status === 'success' && <CheckCircle2 size={13} />}
                                    {order.status === 'processing' && <Loader2 size={13} className="animate-spin" />}
                                    {order.status === 'recharging' && <Loader2 size={13} className="animate-spin" />}
                                    {order.status === 'review' && <Shield size={13} />}
                                    {order.status === 'pending' && <Clock size={13} className="animate-pulse" />}
                                    {order.status === 'failed' && <XCircle size={13} />}
                                    {order.status === 'success' ? '已完成' : order.status === 'processing' ? '排队中' : order.status === 'recharging' ? '充值中' : order.status === 'review' ? '待审核' : order.status === 'pending' ? '待审核' : '已取消'}
                                  </span>
                                  {order.status === 'pending' && !order.paymentScreenshot && (
                                      <OrderCountdown createdAt={order.createdAt} onExpire={() => handleOrderExpired(order.id)} />
                                  )}
                                  {order.status === 'failed' && order.rejectionReason && (
                                      <span className="text-sm text-[var(--ios-danger)] pl-1 max-w-[200px] truncate" title={order.rejectionReason}>
                                          原因: {order.rejectionReason}
                                      </span>
                                  )}
                              </div>
                            </td>
                            <td className="p-3">
                                <div className="flex flex-col gap-2 min-w-[140px]">
                                    {/* View Screenshot if exists */}
                                    {order.paymentScreenshot && (
                                        <button 
                                            onClick={() => setViewingImage(order.paymentScreenshot)}
                                            className="glass-btn px-3 py-1.5 rounded-lg hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-1.5 text-xs font-medium w-full bg-blue-500/10 text-blue-500 border-blue-500/20"
                                        >
                                            <Camera size={14} /> 
                                            查看已上传凭证
                                        </button>
                                    )}

                                    {/* Upload Button - Always show if status allows */}
                                    {(order.status === 'pending' || order.status === 'review') ? (
                                        <div className="flex flex-col gap-2">
                                            <label className={`glass-btn px-4 py-2 rounded-xl hover:shadow-[0_0_15px_rgba(var(--glass-accent),0.3)] transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer ${order.paymentScreenshot ? 'bg-white/5 border-white/10 text-[var(--ios-text-secondary)]' : 'bg-[var(--ios-accent)]/10 border border-[var(--ios-accent)]/20 text-[var(--ios-accent)]'}`}>
                                                <input 
                                                    type="file" 
                                                    accept="image/*" 
                                                    className="hidden" 
                                                    onChange={(e) => handleScreenshotUpload(e, order.id)}
                                                />
                                                <Camera size={16} /> 
                                                {order.paymentScreenshot ? '重新上传支付截图' : '上传支付截图'}
                                            </label>
                                            {!order.paymentScreenshot && (
                                                <button 
                                                    onClick={() => handleCancelOrder(order.id)}
                                                    className="w-full py-1.5 rounded-lg border border-[var(--ios-danger)]/20 text-[var(--ios-danger)] hover:bg-[var(--ios-danger)]/10 text-xs transition-colors flex items-center justify-center gap-1 opacity-80 hover:opacity-100"
                                                >
                                                    <XCircle size={12} />
                                                    取消订单
                                                </button>
                                            )}
                                        </div>
                                    ) : (
                                         !order.paymentScreenshot && <span className="text-gray-600 text-xs pl-2">-</span>
                                    )}
                                </div>
                            </td>
                            <td className="p-3">
                                {order.completionScreenshot ? (
                                    <button 
                                        onClick={() => setViewingImage(order.completionScreenshot)}
                                        className="glass-btn px-3 py-1.5 rounded-lg hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 text-xs font-medium text-green-600 bg-green-500/10 border-green-500/20"
                                    >
                                        <CheckCircle2 size={14} /> 
                                        查看完成图
                                    </button>
                                ) : (
                                    <span className="text-gray-400 text-xs">-</span>
                                )}
                            </td>
                            <td className="p-3 text-right pr-4">
                                <div className="text-[var(--ios-text-primary)] text-base font-bold font-mono">
                                    {new Date(order.createdAt).toLocaleDateString()}
                                </div>
                                <div className="text-[var(--ios-text-secondary)] text-sm font-mono mt-1">
                                    {new Date(order.createdAt).toLocaleTimeString()}
                                </div>
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan="7" className="py-16 text-center">
                              <div className="flex flex-col items-center justify-center text-[var(--ios-text-secondary)]">
                                <ShoppingBag size={48} className="mb-4 opacity-20" />
                                <p className="mb-4">暂无订单记录</p>
                                <button 
                                    onClick={() => setActiveTab('recharge')} 
                                    className="glass-btn px-6 py-2.5 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 font-medium"
                                >
                                    <Zap size={18} />
                                    <span>去充值一笔</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Pagination Controls */}
                  <div className="flex flex-col sm:flex-row justify-end items-center gap-8 mt-6 px-4 pr-4 pb-4 relative z-50">
                      <div className="flex items-center gap-3">
                          <span className="text-sm text-[var(--ios-text-secondary)] whitespace-nowrap">每页显示</span>
                          <div className="w-20">
                              <div className="relative w-full">
                                  {isPageSizeOpen && (
                                      <div 
                                          className="fixed inset-0 z-40" 
                                          onClick={() => setIsPageSizeOpen(false)}
                                      ></div>
                                  )}
                                  
                                  <button
                                      onClick={() => setIsPageSizeOpen(!isPageSizeOpen)}
                                      className={`w-full flex items-center justify-between bg-white/5 border border-white/10 px-3 py-0.5 text-sm rounded-xl h-9 text-[var(--ios-text-primary)] shadow-sm focus:outline-none transition-all cursor-pointer relative z-50 ${isPageSizeOpen ? 'border-[var(--ios-accent)] ring-1 ring-[var(--ios-accent)]/50' : 'hover:border-white/20'}`}
                                  >
                                      <span className="font-medium">{pageSize}</span>
                                      <ChevronDown 
                                          size={14} 
                                          className={`text-[var(--ios-text-secondary)] transition-transform duration-200 ${isPageSizeOpen ? 'rotate-180' : ''}`} 
                                      />
                                  </button>
                                  
                                  {isPageSizeOpen && (
                                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-24 mb-2 bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden z-50 animate-scale-in origin-bottom p-1.5 border border-gray-100">
                                          {[10].map(size => (
                                              <button
                                                  key={size}
                                                  onClick={() => {
                                                      setPageSize(size);
                                                      setCurrentPage(1);
                                                      setIsPageSizeOpen(false);
                                                  }}
                                                  className={`w-full py-2.5 text-sm transition-all rounded-xl font-medium mb-1 last:mb-0 flex items-center px-4
                                                      ${pageSize === size 
                                                          ? 'bg-blue-50 text-blue-600 justify-between' 
                                                          : 'text-gray-600 hover:bg-gray-50 justify-start'
                                                      }`}
                                              >
                                                  {size}
                                                  {pageSize === size && <Check size={14} className="text-blue-600" />}
                                              </button>
                                          ))}
                                      </div>
                                  )}
                              </div>
                          </div>
                      </div>

                      <div className="flex items-center gap-2 text-sm text-[var(--ios-text-secondary)]">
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
                                      const maxPage = Math.ceil(orders.length / pageSize) || 1;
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
                              className="h-9 w-9 text-center bg-white/5 border border-white/10 rounded-lg font-bold text-[var(--ios-text-primary)] shadow-sm focus:outline-none focus:border-[var(--ios-accent)] focus:ring-1 focus:ring-[var(--ios-accent)]/20 transition-all select-all cursor-text"
                          />
                          <span>页，共 {Math.ceil(orders.length / pageSize) || 1} 页</span>
                      </div>

                      <div className="flex items-center gap-2">
                          <button 
                              onClick={() => setCurrentPage(1)}
                              disabled={currentPage === 1}
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                              title="首页"
                          >
                              <ChevronsLeft size={16} />
                          </button>
                          <button 
                              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                              disabled={currentPage === 1}
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                              title="上一页"
                          >
                              <ChevronLeft size={16} />
                          </button>
                          
                          <button 
                              onClick={() => setCurrentPage(p => Math.min((Math.ceil(orders.length / pageSize) || 1), p + 1))}
                              disabled={currentPage === (Math.ceil(orders.length / pageSize) || 1)}
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                              title="下一页"
                          >
                              <ChevronRight size={16} />
                          </button>
                          <button 
                              onClick={() => setCurrentPage(Math.ceil(orders.length / pageSize) || 1)}
                              disabled={currentPage === (Math.ceil(orders.length / pageSize) || 1)}
                              className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                              title="末页"
                          >
                              <ChevronsRight size={16} />
                          </button>
                      </div>
                  </div>
                </div>

                {/* Items Detail Modal for User */}
                {viewingItems && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewingItems(null); }}>
                        <div className="ios-glass-card rounded-2xl p-6 w-full max-w-lg shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-between mb-4 pb-4 border-b border-[var(--ios-card-border)]">
                                <h3 className="text-xl font-bold text-[var(--ios-text-primary)] flex items-center gap-2">
                                    <Package size={20} className="text-[var(--ios-accent)]" />
                                    订单商品详情
                                </h3>
                                <button 
                                    onClick={() => setViewingItems(null)}
                                    className="p-1.5 rounded-lg hover:bg-[var(--ios-card-border)] text-[var(--ios-text-secondary)] transition-colors"
                                >
                                    <XCircle size={20} />
                                </button>
                            </div>
                            
                            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                                <div className="flex items-center justify-between text-sm text-[var(--ios-text-secondary)] mb-2 px-2">
                                    <span>商品名称</span>
                                    <span>数量</span>
                                </div>
                                {safeParseItems(viewingItems.items).map((item, idx) => (
                                    <div key={idx} className="bg-white/5 rounded-xl p-3 border border-[var(--ios-card-border)] flex items-center justify-between hover:bg-white/10 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-[var(--ios-accent)]/10 flex items-center justify-center text-xl shadow-sm">
                                                📦
                                            </div>
                                            <div>
                                                <div className="font-bold text-[var(--ios-text-primary)] text-sm">{item.name}</div>
                                                {item.price && (
                                                    <div className="text-xs text-[var(--ios-text-secondary)]">{item.price} USDT</div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="font-mono font-bold text-[var(--ios-text-primary)] bg-[var(--ios-card-border)] px-3 py-1 rounded-lg text-sm">
                                            x{item.quantity}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 pt-4 border-t border-[var(--ios-card-border)] flex justify-between items-center text-sm">
                                <span className="text-[var(--ios-text-secondary)]">共 {safeParseItems(viewingItems.items).length} 种商品</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-[var(--ios-text-secondary)]">总计:</span>
                                    <span className="font-bold text-[var(--ios-accent)] text-lg">{viewingItems.amount}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
              </div>
            )}

            {activeTab === 'queue' && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] mb-2">排单中心</h2>
                  <p className="text-[var(--ios-text-secondary)] text-sm">查看您的订单处理进度与预计等待时间</p>
                </div>
                
                {/* System Status Card in Queue Tab */}
                {!queueState.config.active ? (
                    <div className="ios-glass-card p-6 border-l-4 border-red-500 bg-red-500/5 flex items-start gap-5 shadow-lg shadow-red-500/10">
                        <div className="w-14 h-14 bg-red-500/20 rounded-2xl flex items-center justify-center shrink-0 animate-pulse">
                            <Shield size={28} className="text-red-500" />
                        </div>
                        <div className="flex-1 pt-1">
                            <h3 className="text-xl font-bold text-red-500 mb-2 flex items-center gap-3">
                                {queueState.config.maintenance?.title || '充值系统维护中'}
                                <span className="px-3 py-1 bg-red-500 text-white text-xs rounded-full font-medium">暂停接单</span>
                            </h3>
                            <p className="text-base text-red-400/90 leading-relaxed mb-4">
                                {queueState.config.maintenance?.message || '为提供更优质、稳定的充值服务，系统正在进行计划内的临时维护升级。在此期间，所有新订单将被暂停接收，已有订单处理可能会稍有延迟。'}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-red-400/70 bg-red-500/10 px-3 py-2 rounded-lg inline-flex mt-2 sm:mt-0">
                                <Clock size={14} />
                                <span>预计恢复时间：{queueState.config.maintenance?.estimatedTime || '待定通知'}</span>
                            </div>
                        </div>
                    </div>
                ) : (
                     <div className="ios-glass-card p-6 border-l-4 border-green-500 bg-green-500/5 flex items-start gap-5 shadow-lg shadow-green-500/10">
                        <div className="w-14 h-14 bg-green-500/10 rounded-2xl flex items-center justify-center shrink-0">
                            <Zap size={28} className="text-green-500" />
                        </div>
                        <div className="flex-1 pt-1">
                            <h3 className="text-xl font-bold text-green-600 mb-2 flex items-center gap-3">
                                {queueState.config.activeMessage?.title || '充值系统正常运行'}
                                <span className="px-3 py-1 bg-green-500 text-white text-xs rounded-full flex items-center gap-1.5 font-medium">
                                    <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span>
                                    {queueState.config.activeMessage?.subTitle || '通道畅通'}
                                </span>
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                <div className="bg-white/5 rounded-xl p-3 border border-green-500/10">
                                    <div className="text-sm font-bold text-green-600/80 mb-1">平均到账时间</div>
                                    <div className="text-lg font-bold text-green-600 font-mono">{queueState.config.activeMessage?.avgTime || '1-3'} <span className="text-xs">分钟</span></div>
                                </div>
                                <div className="bg-white/5 rounded-xl p-3 border border-green-500/10">
                                    <div className="text-sm font-bold text-green-600/80 mb-1">系统负载</div>
                                    <div className="text-lg font-bold text-green-600 font-mono">{queueState.config.activeMessage?.load || '正常'} <span className="text-xs">Load</span></div>
                                </div>
                                <div className="bg-white/5 rounded-xl p-3 border border-green-500/10">
                                    <div className="text-sm font-bold text-green-600/80 mb-1">成功率</div>
                                    <div className="text-lg font-bold text-green-600 font-mono">{queueState.config.activeMessage?.successRate || '99.9'}<span className="text-xs">%</span></div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="w-full">
                    {/* My Queue */}
                    <div className="ios-glass-card overflow-hidden flex flex-col h-full min-h-[400px]">
                        <div className="p-6 border-b border-[var(--ios-card-border)] flex justify-between items-center bg-white/[0.02]">
                            <h3 className="font-bold text-[var(--ios-text-primary)] flex items-center gap-2">
                                <User size={18} className="text-[var(--ios-accent)]"/>
                                我的排队进度
                            </h3>
                            <div className="flex items-center gap-3">
                            <span className="text-xs text-[var(--ios-text-secondary)] hidden sm:inline">仅显示已审核通过的订单</span>
                            {/* 添加清空按钮 */}
                            {orders.filter(o => o.status === 'processing' || o.status === 'recharging').length > 0 && (
                                <button 
                                    onClick={handleClearQueue}
                                    className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg text-xs font-bold transition-colors border border-red-500/20 flex items-center gap-1"
                                >
                                    <XCircle size={14} />
                                    一键清空
                                </button>
                            )}
                        </div>
                    </div>
                    <div className="p-6 flex-1">
                        {(() => {
                            // Filter out VIP/SVIP items from queue list if needed (as per user request: "VIP和SVIP的商品不会上排单中心里显示的")
                            // Check if product name contains VIP or SVIP
                            const processingOrders = orders.filter(o => 
                                (o.status === 'processing' || o.status === 'recharging')
                            );
                            
                            if (processingOrders.length > 0) {
                                const totalQueuePages = Math.ceil(processingOrders.length / queuePageSize) || 1;
                                const paginatedQueue = processingOrders.slice((queueCurrentPage - 1) * queuePageSize, queueCurrentPage * queuePageSize);
                                
                                return (
                                    <div className="space-y-6">
                                        {paginatedQueue.map((order, idx) => {
                                    
                                    const queueInfo = getQueuePosition(order.id, order.createdAt, user.vipLevel);
                                    
                                    // Check real-time status from QueueContext
                                    const queueEntry = queueState?.users?.find(u => String(u.orderId) === String(order.id));
                                    const isRecharging = (queueEntry?.status === 'recharging') || (order.status === 'recharging');
                                    
                                    const isVip = (user.vipLevel === 'vip' || user.vipLevel === 'svip');

                                    // Pre-calculate Display Position
                                    let displayPos = 0;
                                    if (queueInfo !== null) {
                                        displayPos = queueInfo.pos_display !== undefined ? queueInfo.pos_display : queueInfo.pos;
                                    } else {
                                        const range = effectiveConfig?.ranges?.[user?.vipLevel || 'normal'] || effectiveConfig?.ranges?.normal || { min: 100, max: 300 };
                                        const idNum = parseInt(String(order.id).replace(/\D/g, '') || '0');
                                        const min = parseInt(range.min);
                                        const max = parseInt(range.max);
                                        displayPos = (idNum % (max - min + 1)) + min;
                                    }
                                    
                                    // ... rest of render
                                    
                                    let displayIcon = '📦';
                                    
                                    // 1. Force Try to find Category Icon FIRST
                                    let foundCategory = null;
                                    
                                    // 1a. Try by product's categoryId (most reliable)
                                    const product = products.find(p => String(p.id) === String(order.productId));
                                    if (product && product.categoryId) {
                                        foundCategory = categories.find(c => String(c.id) === String(product.categoryId));
                                    }
                                    
                                    // 1b. Try by order's categoryName
                                    if (!foundCategory && order.categoryName) {
                                        foundCategory = categories.find(c => c.name === order.categoryName);
                                    }
                                    
                                    // 1c. Try by Name Matching
                                    if (!foundCategory && order.productName) {
                                        foundCategory = categories.find(c => order.productName.includes(c.name.split(' ')[0]));
                                        
                                        // 1d. Try by Keywords
                                        if (!foundCategory) {
                                            const name = order.productName;
                                            if (name.includes('抖币')) foundCategory = categories.find(c => c.name.includes('抖音'));
                                            else if (name.includes('快币')) foundCategory = categories.find(c => c.name.includes('快手'));
                                            else if (name.includes('金豆')) foundCategory = categories.find(c => c.name.includes('虎牙'));
                                            else if (name.includes('鱼翅')) foundCategory = categories.find(c => c.name.includes('斗鱼'));
                                            else if (name.includes('B币')) foundCategory = categories.find(c => c.name.includes('Bilibili') || c.name.includes('B站'));
                                            else if (name.includes('YY币')) foundCategory = categories.find(c => c.name.includes('YY'));
                                            else if (name.includes('C券')) foundCategory = categories.find(c => c.name.includes('CC'));
                                            else if (name.includes('K币')) foundCategory = categories.find(c => c.name.includes('腾讯'));
                                            else if (name.includes('钻石')) foundCategory = categories.find(c => c.name.includes('映客'));
                                            else if (name.includes('花椒豆')) foundCategory = categories.find(c => c.name.includes('花椒'));
                                        }
                                    }

                                    // Set displayIcon if category found
                                    if (foundCategory && foundCategory.icon) {
                                        displayIcon = foundCategory.icon;
                                    }

                                    // 2. ONLY overwrite with product specific icon if explicitly set and valid
                                    // AND it's NOT just a default or placeholder
                                    if (product && (product.icon || product.displayImage)) {
                                        const pIcon = product.icon || product.displayImage;
                                        // Only use product icon if it looks like a real custom image, not just a category fallback or empty
                                        if (pIcon && pIcon !== '📦' && pIcon.length > 5) {
                                            // Optional: You can decide here if you want to strictly enforce category icon 
                                            // by commenting out this assignment, but usually specific > generic.
                                            // If the user insists "use category icon", we can prioritize category above.
                                            // For now, let's assume valid product icon is still preferred, but we fixed the category fallback.
                                            // But wait, user said "商品规格又是属于商品类目的，那直接调用商品类目的图标就可以了"
                                            // So if category icon is found, maybe we should stick with it unless product icon is VERY specific?
                                            // Let's assume if category icon is found, use it. If not, use product icon.
                                            // Actually, usually product icon is better. But if product icon is broken...
                                            // Let's stick with: Category Icon is Base. Product Icon Overrides IF it exists.
                                            // But if current displayIcon is still default box, use product icon.
                                            
                                            // If we already found a category icon, do we overwrite?
                                            // User feedback implies they prefer category icon.
                                            // Let's only use product icon if we DIDNT find a category icon, OR if product icon is explicitly different/better.
                                            // For this specific request, I will prioritize Category Icon if found.
                                            if (!foundCategory) {
                                                 displayIcon = pIcon;
                                            }
                                        }
                                    }
                                    
                                    // 3. Special handling for VIP (These are virtual categories essentially)
                                    if (order.productName) {
                                        if (order.productName.includes('SVIP') || order.productName.includes('至尊')) {
                                            displayIcon = 'https://cdn-icons-png.flaticon.com/512/6941/6941697.png';
                                        } else if (order.productName.includes('VIP') && !order.productName.includes('SVIP')) {
                                            displayIcon = 'https://cdn-icons-png.flaticon.com/512/2583/2583344.png';
                                        }
                                    }
                                    
                                    return (
                                    <div key={order.id} className="relative overflow-hidden p-6 bg-white/5 rounded-2xl border border-[var(--ios-card-border)] group hover:border-[var(--ios-accent)]/30 transition-all">
                                            {/* Progress Bar Animation */}
                                            <div className={`absolute bottom-0 left-0 h-1 animate-progress w-full opacity-50 ${isRecharging ? 'bg-green-500' : 'bg-gradient-to-r from-[var(--ios-accent)] to-blue-500'}`}></div>
                                            
                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                                                {/* Left: Order Info */}
                                                <div className="flex items-start gap-4">
                                                    <div className="w-12 h-12 rounded-xl bg-[var(--ios-accent)]/10 flex items-center justify-center text-[var(--ios-accent)] font-bold shrink-0 border border-[var(--ios-accent)]/20 overflow-hidden p-1">
                                                        {displayIcon && (displayIcon.startsWith('http') || displayIcon.startsWith('data:image') || displayIcon.startsWith('/')) ? (
                                                            <img src={displayIcon.replace('http://localhost:3001', '')} alt={order.productName} className="w-full h-full object-contain" />
                                                        ) : (
                                                            <span className="text-2xl">{displayIcon}</span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-[var(--ios-text-primary)] text-lg">{order.productName}</h4>
                                                        {order.items && order.items.length > 0 && (
                                                            <div className="mt-1 mb-1">
                                                                <button 
                                                                    onClick={() => setViewingItems(order)}
                                                                    className="text-xs font-bold text-[var(--ios-accent)] hover:text-[var(--ios-accent)]/80 bg-[var(--ios-accent)]/10 hover:bg-[var(--ios-accent)]/20 px-2 py-1 rounded-lg transition-colors flex items-center gap-1 w-fit"
                                                                >
                                                                    <Package size={12} />
                                                                    查看商品详情
                                                                </button>
                                                            </div>
                                                        )}
                                                        <div className="flex items-center gap-3 text-sm text-[var(--ios-text-secondary)] mt-1">
                                                            <span className="font-mono">#{order.id}</span>
                                                            <span className="w-1 h-1 rounded-full bg-gray-600"></span>
                                                            <span className="text-[var(--ios-accent)]">{order.amount}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Center: Queue Number */}
                                                <div className={`flex flex-col items-center justify-center p-4 bg-black/5 rounded-xl border min-w-[200px] transition-colors ${!effectiveConfig.active ? 'border-red-500/30' : 'border-[var(--ios-card-border)]'}`}>
                                                    <span className="text-xs text-[var(--ios-text-secondary)] mb-1 uppercase tracking-wider">
                                                        {!effectiveConfig.active ? '当前排位 (已暂停)' : '当前排位'}
                                                    </span>
                                                    <div className={`text-4xl font-mono font-bold flex items-center justify-center min-h-[40px] transition-colors ${!effectiveConfig.active ? 'text-red-500' : 'text-[var(--ios-text-primary)]'}`}>
                                                        {isRecharging ? (
                                                            <span className={`text-3xl font-bold font-sans whitespace-nowrap text-green-500 flex items-center gap-2`}>
                                                                <Loader2 size={28} className="animate-spin" />
                                                                充值中
                                                            </span>
                                                        ) : (displayPos > 0) ? (
                                                            displayPos.toLocaleString()
                                                        ) : (
                                                            <span className={`text-lg animate-pulse font-bold whitespace-nowrap ${!effectiveConfig.active ? 'text-red-500' : 'text-[var(--ios-accent)]'}`}>
                                                                {!effectiveConfig.active ? '充值处理已暂停' : '即将完成'}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="mt-2 flex items-center gap-2 text-xs">
                                                        {!effectiveConfig.active ? (
                                                            <>
                                                                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                                                                <span className="text-red-500 font-bold">排位已冻结</span>
                                                            </>
                                                        ) : isRecharging ? (
                                                            <>
                                                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                                                <span className="text-green-500 font-bold">正在充值处理中</span>
                                                            </>
                                                        ) : (displayPos <= 0) ? (
                                                            <>
                                                                <span className="w-2 h-2 rounded-full bg-[var(--ios-accent)] animate-pulse"></span>
                                                                <span className="text-[var(--ios-accent)] font-bold">即将完成</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <span className="w-2 h-2 rounded-full bg-[var(--ios-warning)] animate-pulse"></span>
                                                                <span className="text-[var(--ios-warning)]">正在排队中...</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Right: Estimated Time & VIP CTA */}
                                                <div className="flex flex-col items-end gap-3 min-w-[240px]">
                                                    <div className="text-right">
                                                        <p className="text-xs text-[var(--ios-text-secondary)] mb-1">预计等待时间</p>
                                                        <p className={`text-xl font-bold font-mono transition-colors ${!effectiveConfig.active ? 'text-red-500' : 'text-[var(--ios-text-primary)]'}`}>
                                                            <QueueTimeDisplay 
                                                                pos={displayPos} 
                                                                simConfig={effectiveConfig?.simulation} 
                                                                isRecharging={isRecharging} 
                                                                active={effectiveConfig.active} 
                                                            />
                                                        </p>
                                                    </div>

                                                    {!isRecharging && !isVip && (
                                                        <div className={`w-full bg-gradient-to-r border rounded-lg p-3 flex items-center justify-between gap-3 transition-colors ${!effectiveConfig.active ? 'from-red-500/5 to-red-500/10 border-red-500/20' : 'from-amber-500/10 to-orange-500/10 border-amber-500/20'}`}>
                                                            <div className="flex-1">
                                                                <p className={`font-black tracking-tight ${!effectiveConfig.active ? 'text-red-500 text-sm' : 'text-amber-500 text-sm animate-pulse-slow'}`}>
                                                                    {!effectiveConfig.active ? '系统维护暂停' : '普通通道拥堵'}
                                                                </p>
                                                                <p className={`font-bold tracking-tight ${!effectiveConfig.active ? 'text-red-500/80 text-xs' : 'text-amber-600/90 text-xs'}`}>
                                                                    {!effectiveConfig.active ? '排位已暂时冻结' : `前方 ${Math.max(0, displayPos - 1).toLocaleString()} 人等待中`}
                                                                </p>
                                                            </div>
                                                            <button 
                                                                onClick={() => navigate('/vip')}
                                                                className="glass-btn px-4 py-2 rounded-full hover:shadow-[0_0_10px_rgba(245,158,11,0.4)] transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-xs font-bold"
                                                                style={{ borderColor: !effectiveConfig.active ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.5)', color: !effectiveConfig.active ? 'rgb(239, 68, 68)' : 'rgb(251, 191, 36)' }}
                                                            >
                                                                <Zap size={14} className={!effectiveConfig.active ? 'text-red-500' : 'fill-amber-400'} />
                                                                VIP插队
                                                            </button>
                                                        </div>
                                                    )}
                                                    
                                                    {isVip && !isRecharging && (
                                                        <div className={`w-full bg-gradient-to-r border rounded-lg p-3 flex items-center gap-3 transition-colors ${!effectiveConfig.active ? 'from-red-500/5 to-red-500/10 border-red-500/20' : 'from-purple-500/10 to-indigo-500/10 border-purple-500/20'}`}>
                                                            <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0">
                                                                <Crown size={16} className={`fill-current ${!effectiveConfig.active ? 'text-red-500' : 'text-purple-400'}`} />
                                                            </div>
                                                            <div className="text-xs">
                                                                <p className={`font-bold ${!effectiveConfig.active ? 'text-red-500' : 'text-purple-300'}`}>
                                                                    {!effectiveConfig.active ? 'VIP 通道维护中' : '尊贵 VIP 通道'}
                                                                </p>
                                                                <p className={`${!effectiveConfig.active ? 'text-red-500/70' : 'text-purple-400/70'}`}>
                                                                    {!effectiveConfig.active ? `已为您超越 ${(queueInfo?.passed || Math.max(0, 300 - displayPos)).toLocaleString()} 人 (已冻结)` : `已为您超越 ${(queueInfo?.passed || Math.max(0, 300 - displayPos)).toLocaleString()} 人`}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Cancel Button - Inside Right Column for proper stacking */}
                                                    {!isRecharging && (
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCancelOrder(order.id);
                                                            }}
                                                            className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-lg transition-colors flex items-center gap-1.5 mt-auto self-end text-xs font-bold"
                                                        >
                                                            <XCircle size={14} />
                                                            取消订单
                                                        </button>
                                                    )}
                                                </div>
                                                </div>
                                            </div>
                                        )})}

                                        {/* Pagination Controls */}
                                        <div className="flex flex-col sm:flex-row justify-end items-center gap-8 mt-6 px-4 pr-4 pb-4 relative z-50">
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm text-[var(--ios-text-secondary)] whitespace-nowrap">每页显示</span>
                                                <div className="w-20">
                                                    <div className="relative w-full">
                                                        {isQueuePageSizeOpen && (
                                                            <div 
                                                                className="fixed inset-0 z-40" 
                                                                onClick={() => setIsQueuePageSizeOpen(false)}
                                                            ></div>
                                                        )}
                                                        
                                                        <button
                                                            onClick={() => setIsQueuePageSizeOpen(!isQueuePageSizeOpen)}
                                                            className={`w-full flex items-center justify-between bg-white/5 border border-white/10 px-3 py-0.5 text-sm rounded-xl h-9 text-[var(--ios-text-primary)] shadow-sm focus:outline-none transition-all cursor-pointer relative z-50 ${isQueuePageSizeOpen ? 'border-[var(--ios-accent)] ring-1 ring-[var(--ios-accent)]/50' : 'hover:border-white/20'}`}
                                                        >
                                                            <span className="font-medium">{queuePageSize}</span>
                                                            <ChevronDown 
                                                                size={14} 
                                                                className={`text-[var(--ios-text-secondary)] transition-transform duration-200 ${isQueuePageSizeOpen ? 'rotate-180' : ''}`} 
                                                            />
                                                        </button>
                                                        
                                                        {isQueuePageSizeOpen && (
                                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-24 mb-2 bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden z-50 animate-scale-in origin-bottom p-1.5 border border-gray-100">
                                                                {[2].map(size => (
                                                                    <button
                                                                        key={size}
                                                                        onClick={() => {
                                                                            setQueuePageSize(size);
                                                                            setQueueCurrentPage(1);
                                                                            setIsQueuePageSizeOpen(false);
                                                                        }}
                                                                        className={`w-full py-2.5 text-sm transition-all rounded-xl font-medium mb-1 last:mb-0 flex items-center px-4
                                                                            ${queuePageSize === size 
                                                                                ? 'bg-blue-50 text-blue-600 justify-between' 
                                                                                : 'text-gray-600 hover:bg-gray-50 justify-start'
                                                                            }`}
                                                                    >
                                                                        {size}
                                                                        {queuePageSize === size && <Check size={14} className="text-blue-600" />}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 text-sm text-[var(--ios-text-secondary)]">
                                                <span>第</span>
                                                <input
                                                    type="text"
                                                    value={queueCurrentPage}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if (val === '') {
                                                            setQueueCurrentPage('');
                                                            return;
                                                        }
                                                        const num = Number(val);
                                                        if (!isNaN(num)) {
                                                            if (num > totalQueuePages) {
                                                                setQueueCurrentPage(totalQueuePages);
                                                            } else {
                                                                setQueueCurrentPage(num);
                                                            }
                                                        }
                                                    }}
                                                    onBlur={() => {
                                                        if (queueCurrentPage === '' || queueCurrentPage === 0) {
                                                            setQueueCurrentPage(1);
                                                        }
                                                    }}
                                                    className="h-9 w-9 text-center bg-white/5 border border-white/10 rounded-lg font-bold text-[var(--ios-text-primary)] shadow-sm focus:outline-none focus:border-[var(--ios-accent)] focus:ring-1 focus:ring-[var(--ios-accent)]/20 transition-all select-all cursor-text"
                                                />
                                                <span>页，共 {totalQueuePages} 页</span>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button 
                                                    onClick={() => setQueueCurrentPage(1)}
                                                    disabled={queueCurrentPage === 1}
                                                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                                    title="首页"
                                                >
                                                    <ChevronsLeft size={16} />
                                                </button>
                                                <button 
                                                    onClick={() => setQueueCurrentPage(p => Math.max(1, p - 1))}
                                                    disabled={queueCurrentPage === 1}
                                                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                                    title="上一页"
                                                >
                                                    <ChevronLeft size={16} />
                                                </button>
                                                
                                                <button 
                                                    onClick={() => setQueueCurrentPage(p => Math.min(totalQueuePages, p + 1))}
                                                    disabled={queueCurrentPage === totalQueuePages}
                                                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                                    title="下一页"
                                                >
                                                    <ChevronRight size={16} />
                                                </button>
                                                <button 
                                                    onClick={() => setQueueCurrentPage(totalQueuePages)}
                                                    disabled={queueCurrentPage === totalQueuePages}
                                                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                                    title="末页"
                                                >
                                                    <ChevronsRight size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            } else {
                                return (
                                    <div className="h-full flex flex-col items-center justify-center text-center py-20 text-[var(--ios-text-secondary)]">
                                        <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
                                            <CheckCircle size={40} className="opacity-30" />
                                        </div>
                                        <h3 className="text-lg font-bold text-[var(--ios-text-primary)] mb-2">当前没有正在排队的订单</h3>
                                        <p className="max-w-xs mx-auto mb-6">只有在您的订单支付截图通过审核后，才会在此处显示排队进度。</p>
                                        <button onClick={handleGoShopping} className="glass-btn px-6 py-2.5 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 font-medium">
                                            <ShoppingBag size={18} />
                                            <span>立即购物</span>
                                        </button>
                                    </div>
                                );
                            }
                        })()}
                        </div>
                    </div>
                </div>
              </div>
            )}

            {activeTab === 'cart' && (
              <div className="space-y-6 animate-fade-in">
                <div>
                  <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] mb-2">我的购物车</h2>
                  <p className="text-[var(--ios-text-secondary)] text-sm">管理并结算您的商品</p>
                </div>
                
                {cart.length > 0 ? (
                    <div className="space-y-4">
                        {paginatedCart.map(item => {
                            // Calculate VIP pricing for this item
                            const itemTotal = item.usdtPrice * item.quantity;
                            const isVip = (user.vipLevel === 'vip' || user.vipLevel === 'svip');
                            // VIP products (VIP/SVIP cards) usually don't get the general discount, 
                            // but here we assume general products. 
                            // If item.platform is 'vip'/'svip', discount should be 1.
                            const isMembershipItem = item.platform === 'vip' || item.platform === 'svip' || (item.categoryName && (item.categoryName.includes('VIP') || item.categoryName.includes('SVIP')));
                            
                            const itemDiscount = isMembershipItem ? 1 : discount;
                            const discountedTotal = itemTotal * itemDiscount;
                            const savedAmount = itemTotal - discountedTotal;

                            return (
                                <div key={item.id} className="ios-glass-card p-4 flex flex-col sm:flex-row items-center gap-4 hover:border-[var(--ios-accent)]/30 transition-colors">
                                    {/* Image */}
                                    <div className="w-16 h-16 rounded-lg bg-gray-800 overflow-hidden shrink-0 flex items-center justify-center p-1">
                                        {(() => {
                                            // 购物车图标显示逻辑：优先商品图标，其次类目图标
                                            let displayIcon = item.icon || item.categoryIcon;
                                            
                                            // 尝试通过名称匹配类目
                                            if (!displayIcon || displayIcon === '📦') {
                                                let matchingCategory = categories.find(c => item.name && item.name.includes(c.name.split(' ')[0]));
                                                
                                                // 关键词增强匹配
                                                if (!matchingCategory && item.name) {
                                                    const name = item.name;
                                                    if (name.includes('抖币')) matchingCategory = categories.find(c => c.name.includes('抖音'));
                                                    else if (name.includes('快币')) matchingCategory = categories.find(c => c.name.includes('快手'));
                                                    else if (name.includes('金豆')) matchingCategory = categories.find(c => c.name.includes('虎牙'));
                                                    else if (name.includes('鱼翅')) matchingCategory = categories.find(c => c.name.includes('斗鱼'));
                                                    else if (name.includes('B币')) matchingCategory = categories.find(c => c.name.includes('Bilibili') || c.name.includes('B站'));
                                                    else if (name.includes('YY币')) matchingCategory = categories.find(c => c.name.includes('YY'));
                                                    else if (name.includes('C券')) matchingCategory = categories.find(c => c.name.includes('CC'));
                                                    else if (name.includes('K币')) matchingCategory = categories.find(c => c.name.includes('腾讯'));
                                                    else if (name.includes('钻石')) matchingCategory = categories.find(c => c.name.includes('映客'));
                                                    else if (name.includes('花椒豆')) matchingCategory = categories.find(c => c.name.includes('花椒'));
                                                }

                                                if (matchingCategory && matchingCategory.icon) {
                                                    displayIcon = matchingCategory.icon;
                                                }
                                            }

                                            if (displayIcon && (displayIcon.startsWith('http') || displayIcon.startsWith('data:image') || displayIcon.startsWith('/'))) {
                                                return <img src={displayIcon.replace('http://localhost:3001', '')} alt={item.name} className="w-full h-full object-contain" />;
                                            } else {
                                                return <span className="text-2xl">{displayIcon || '📦'}</span>;
                                            }
                                        })()}
                                    </div>
                                    
                                    {/* Info */}
                                    <div className="flex-1 text-center sm:text-left">
                                        <h3 className="font-bold text-[var(--ios-text-primary)]">{item.name}</h3>
                                        <p className="text-xs text-[var(--ios-text-secondary)] mt-1">{item.categoryName}</p>
                                        <div className="mt-2 flex items-center justify-center sm:justify-start space-x-2 text-sm">
                                            <span className="text-[var(--ios-accent)] font-bold">{item.usdtPrice} USDT</span>
                                            <span className="text-[var(--ios-text-secondary)]">x</span>
                                            <span className="text-[var(--ios-text-primary)] font-medium">{item.quantity}</span>
                                        </div>
                                    </div>
                                    
                                    {/* Total & Actions */}
                                    <div className="flex flex-col items-center sm:items-end gap-3 w-full sm:w-auto">
                                        <div className="flex flex-col items-end">
                                            <div className="text-lg font-bold text-[var(--ios-text-primary)]">
                                                {discountedTotal.toFixed(2)} USDT
                                            </div>
                                            {isVip && savedAmount > 0 && (
                                                <div className="text-xs flex flex-col items-end">
                                                    <span className="text-gray-500 line-through">{itemTotal.toFixed(2)} USDT</span>
                                                    <span className="text-[var(--ios-success)] font-medium flex items-center mt-0.5">
                                                        <CheckCircle size={10} className="mr-1"/>
                                                        {user.vipLevel === 'svip' ? 'SVIP' : 'VIP'} 省 {savedAmount.toFixed(2)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2 w-full sm:w-auto">
                                            <button 
                                                onClick={() => removeFromCart(item.id)}
                                                className="p-2 text-gray-500 hover:text-[var(--ios-danger)] transition-colors"
                                                title="移除"
                                            >
                                                <XCircle size={20} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        
                        {/* Pagination Controls */}
                        {totalCartPages > 1 && (
                            <div className="flex flex-col sm:flex-row justify-end items-center gap-8 mt-6 px-4 pr-4 pb-4 relative z-50">
                                <div className="flex items-center gap-3">
                                    <span className="text-sm text-[var(--ios-text-secondary)] whitespace-nowrap">每页显示</span>
                                    <div className="w-20">
                                        <div className="relative w-full">
                                            {isCartPageSizeOpen && (
                                                <div 
                                                    className="fixed inset-0 z-40" 
                                                    onClick={() => setIsCartPageSizeOpen(false)}
                                                ></div>
                                            )}
                                            
                                            <button
                                                onClick={() => setIsCartPageSizeOpen(!isCartPageSizeOpen)}
                                                className={`w-full flex items-center justify-between bg-white/5 border border-white/10 px-3 py-0.5 text-sm rounded-xl h-9 text-[var(--ios-text-primary)] shadow-sm focus:outline-none transition-all cursor-pointer relative z-50 ${isCartPageSizeOpen ? 'border-[var(--ios-accent)] ring-1 ring-[var(--ios-accent)]/50' : 'hover:border-white/20'}`}
                                            >
                                                <span className="font-medium">{cartPageSize}</span>
                                                <ChevronDown 
                                                    size={14} 
                                                    className={`text-[var(--ios-text-secondary)] transition-transform duration-200 ${isCartPageSizeOpen ? 'rotate-180' : ''}`} 
                                                />
                                            </button>
                                            
                                            {isCartPageSizeOpen && (
                                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-24 mb-2 bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden z-50 animate-scale-in origin-bottom p-1.5 border border-gray-100">
                                                    {[4].map(size => (
                                                        <button
                                                            key={size}
                                                            onClick={() => {
                                                                setCartPageSize(size);
                                                                setCartPage(1);
                                                                setIsCartPageSizeOpen(false);
                                                            }}
                                                            className={`w-full py-2.5 text-sm transition-all rounded-xl font-medium mb-1 last:mb-0 flex items-center px-4
                                                                ${cartPageSize === size 
                                                                    ? 'bg-blue-50 text-blue-600 justify-between' 
                                                                    : 'text-gray-600 hover:bg-gray-50 justify-start'
                                                                }`}
                                                        >
                                                            {size}
                                                            {cartPageSize === size && <Check size={14} className="text-blue-600" />}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 text-sm text-[var(--ios-text-secondary)]">
                                    <span>第</span>
                                    <input
                                        type="text"
                                        value={cartPage}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === '') {
                                                setCartPage('');
                                                return;
                                            }
                                            const num = Number(val);
                                            if (!isNaN(num)) {
                                                if (num > totalCartPages) {
                                                    setCartPage(totalCartPages);
                                                } else if (num < 1) {
                                                    setCartPage(1);
                                                } else {
                                                    setCartPage(num);
                                                }
                                            }
                                        }}
                                        onBlur={() => {
                                            if (cartPage === '' || cartPage === 0) {
                                                setCartPage(1);
                                            }
                                        }}
                                        className="h-9 w-9 text-center bg-white/5 border border-white/10 rounded-lg font-bold text-[var(--ios-text-primary)] shadow-sm focus:outline-none focus:border-[var(--ios-accent)] focus:ring-1 focus:ring-[var(--ios-accent)]/20 transition-all select-all cursor-text"
                                    />
                                    <span>页，共 {totalCartPages} 页</span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button 
                                        onClick={() => setCartPage(1)}
                                        disabled={cartPage === 1}
                                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                        title="首页"
                                    >
                                        <ChevronsLeft size={16} />
                                    </button>
                                    <button 
                                        onClick={() => setCartPage(p => Math.max(1, p - 1))}
                                        disabled={cartPage === 1}
                                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                        title="上一页"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    
                                    <button 
                                        onClick={() => setCartPage(p => Math.min(totalCartPages, p + 1))}
                                        disabled={cartPage === totalCartPages || totalCartPages === 0}
                                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                        title="下一页"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                    <button 
                                        onClick={() => setCartPage(totalCartPages)}
                                        disabled={cartPage === totalCartPages || totalCartPages === 0}
                                        className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                                        title="末页"
                                    >
                                        <ChevronsRight size={16} />
                                    </button>
                                </div>
                            </div>
                        )}
                        
                        <div className="mt-8 p-6 ios-glass-card flex flex-col sm:flex-row justify-between items-center gap-4">
                            <div>
                                <p className="text-[var(--ios-text-secondary)] text-sm">共 <span className="text-[var(--ios-text-primary)] font-bold">{cart.reduce((c, i) => c + i.quantity, 0)}</span> 件商品</p>
                                <div className="mt-1">
                                    <span className="text-xl text-[var(--ios-text-primary)] font-bold">
                                        合计: <span className="text-[var(--ios-accent)]">
                                            {cart.reduce((total, item) => {
                                                const isMembershipItem = item.platform === 'vip' || item.platform === 'svip' || (item.categoryName && (item.categoryName.includes('VIP') || item.categoryName.includes('SVIP')));
                                                const itemDiscount = isMembershipItem ? 1 : discount;
                                                return total + (item.usdtPrice * item.quantity * itemDiscount);
                                            }, 0).toFixed(2)} USDT
                                        </span>
                                    </span>
                                    {(user.vipLevel === 'vip' || user.vipLevel === 'svip') && (
                                        <p className="text-xs text-[var(--ios-success)] mt-1 flex items-center">
                                            <CheckCircle size={12} className="mr-1"/>
                                            {user.vipLevel === 'svip' ? 'SVIP' : 'VIP'} 已为您节省: {(getCartTotal() - cart.reduce((total, item) => {
                                                const isMembershipItem = item.platform === 'vip' || item.platform === 'svip' || (item.categoryName && (item.categoryName.includes('VIP') || item.categoryName.includes('SVIP')));
                                                const itemDiscount = isMembershipItem ? 1 : discount;
                                                return total + (item.usdtPrice * item.quantity * itemDiscount);
                                            }, 0)).toFixed(2)} USDT
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <button 
                                    onClick={clearCart}
                                    className="px-6 py-3 border border-[var(--ios-card-border)] hover:bg-white/10 text-[var(--ios-text-secondary)] rounded-xl transition-colors text-sm"
                                >
                                    清空购物车
                                </button>
                                <button 
                                    onClick={() => {
                                        navigate('/payment', { 
                                            state: { 
                                                cartItems: cart,
                                                isCartCheckout: true
                                            } 
                                        });
                                    }}
                                    className="glass-btn px-8 py-3 rounded-full font-bold text-sm transition-all shadow-lg transform hover:scale-105 active:scale-95 flex items-center justify-center space-x-2"
                                >
                                    <span>合并结算 ({cart.length})</span>
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="p-12 text-center text-[var(--ios-text-secondary)] ios-glass-card">
                        <ShoppingBag size={48} className="mx-auto mb-4 opacity-20" />
                        <p>购物车是空的</p>
                        <button onClick={handleGoShopping} className="mt-4 glass-btn px-6 py-2.5 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 font-medium">
                            <ShoppingBag size={18} />
                            <span>去选购商品</span>
                        </button>
                    </div>
                )}
              </div>
            )}

            {activeTab === 'favorites' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] mb-2">我的收藏</h2>
                    <p className="text-[var(--ios-text-secondary)] text-sm">您关注的精选商品</p>
                  </div>
                  {favorites.length > 0 && (
                     <span className="px-3 py-1 bg-white/5 rounded-full text-xs text-[var(--ios-text-secondary)] border border-[var(--ios-card-border)]">
                        共 {favorites.length} 个收藏
                     </span>
                  )}
                </div>
                
                {favorites.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {favorites.map((item) => (
                            <div 
                                key={item.id} 
                                onClick={() => navigate(`/product/${item.id}`)} 
                                className="group relative ios-glass-card overflow-hidden hover:border-[var(--ios-accent)]/30 hover:shadow-2xl hover:shadow-[var(--ios-accent)]/20 transition-all duration-300 hover:-translate-y-1 cursor-pointer p-0"
                            >
                                {/* Image Section */}
                                <div className="aspect-[16/10] relative overflow-hidden bg-gray-900 flex items-center justify-center">
                                     {(() => {
                                         let displayIcon = item.icon;
                                         
                                         // 收藏列表图标回退逻辑
                                         if (!displayIcon || displayIcon === '📦') {
                                             // 1. 尝试匹配类目
                                             let matchingCategory = categories.find(c => item.name && item.name.includes(c.name.split(' ')[0]));
                                             
                                             // 2. 关键词增强匹配
                                             if (!matchingCategory && item.name) {
                                                 const name = item.name;
                                                 if (name.includes('抖币')) matchingCategory = categories.find(c => c.name.includes('抖音'));
                                                 else if (name.includes('快币')) matchingCategory = categories.find(c => c.name.includes('快手'));
                                                 else if (name.includes('金豆')) matchingCategory = categories.find(c => c.name.includes('虎牙'));
                                                 else if (name.includes('鱼翅')) matchingCategory = categories.find(c => c.name.includes('斗鱼'));
                                                 else if (name.includes('B币')) matchingCategory = categories.find(c => c.name.includes('Bilibili') || c.name.includes('B站'));
                                                 else if (name.includes('YY币')) matchingCategory = categories.find(c => c.name.includes('YY'));
                                                 else if (name.includes('C券')) matchingCategory = categories.find(c => c.name.includes('CC'));
                                                 else if (name.includes('K币')) matchingCategory = categories.find(c => c.name.includes('腾讯'));
                                                 else if (name.includes('钻石')) matchingCategory = categories.find(c => c.name.includes('映客'));
                                                 else if (name.includes('花椒豆')) matchingCategory = categories.find(c => c.name.includes('花椒'));
                                             }

                                             if (matchingCategory && matchingCategory.icon) {
                                                 displayIcon = matchingCategory.icon;
                                             }
                                         }

                                         if (displayIcon && (displayIcon.startsWith('http') || displayIcon.startsWith('data:image') || displayIcon.startsWith('/'))) {
                                            return (
                                                <img 
                                                    src={displayIcon} 
                                                    alt={item.name} 
                                                    className="w-full h-full object-contain p-4 transform group-hover:scale-110 transition-transform duration-700 ease-out" 
                                                />
                                            );
                                         } else {
                                            return (
                                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
                                                    <span className="text-5xl filter drop-shadow-lg">{displayIcon || '📦'}</span>
                                                </div>
                                            );
                                         }
                                     })()}
                                     
                                     {/* Overlay Gradient */}
                                     <div className="absolute inset-0 bg-gradient-to-t from-[#161F32] via-[#161F32]/20 to-transparent opacity-90"></div>
                                     
                                     {/* Floating Action Badge */}
                                     <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-2 group-hover:translate-y-0">
                                         <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white">
                                             <Heart size={14} className="fill-red-500 text-red-500" />
                                         </div>
                                     </div>
                                </div>

                                {/* Content Section */}
                                <div className="relative p-5 -mt-12 z-10">
                                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-4 shadow-lg group-hover:bg-white/10 transition-colors">
                                        <h3 className="font-bold text-white text-lg mb-1 truncate group-hover:text-[var(--ios-accent)] transition-colors">{item.name}</h3>
                                        <p className="text-xs text-gray-400 line-clamp-1 mb-4">点击查看商品详情与规格</p>
                                        
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-medium text-[var(--ios-accent)] bg-[var(--ios-accent)]/10 px-2 py-1 rounded border border-[var(--ios-accent)]/20">
                                                查看详情
                                            </span>
                                            <div className="w-8 h-8 rounded-full bg-[var(--ios-accent)] flex items-center justify-center text-white shadow-lg shadow-[var(--ios-accent)]/30 transform scale-0 group-hover:scale-100 transition-transform duration-300">
                                                <ChevronRight size={16} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="py-16 px-6 text-center ios-glass-card flex flex-col items-center justify-center group hover:border-[var(--ios-card-border)]/50 transition-colors">
                        <div className="w-20 h-20 rounded-full bg-gray-800/50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                            <Heart size={32} className="text-gray-600 group-hover:text-gray-400 transition-colors" />
                        </div>
                        <h3 className="text-xl font-bold text-[var(--ios-text-primary)] mb-2">暂无收藏商品</h3>
                        <p className="text-[var(--ios-text-secondary)] max-w-md mx-auto mb-8">
                            您还没有收藏任何商品。浏览商品列表，将您感兴趣的商品加入收藏，方便随时查看。
                        </p>
                        <button 
                            onClick={handleGoShopping} 
                            className="glass-btn px-6 py-2.5 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 font-medium"
                        >
                            <ShoppingBag size={18} />
                            <span>去浏览商品</span>
                        </button>
                    </div>
                )}
              </div>
            )}

            {/* Global Items Detail Modal - Placed outside tab conditionals to work for all tabs */}
            {viewingItems && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewingItems(null); }}>
                    <div className="ios-glass-card rounded-2xl p-6 w-full max-w-lg shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4 pb-4 border-b border-[var(--ios-card-border)]">
                            <h3 className="text-xl font-bold text-[var(--ios-text-primary)] flex items-center gap-2">
                                <Package size={20} className="text-[var(--ios-accent)]" />
                                订单商品详情
                            </h3>
                            <button 
                                onClick={() => setViewingItems(null)}
                                className="p-1.5 rounded-lg hover:bg-[var(--ios-card-border)] text-[var(--ios-text-secondary)] transition-colors"
                            >
                                <XCircle size={20} />
                            </button>
                        </div>
                        
                        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                            <div className="flex items-center justify-between text-sm text-[var(--ios-text-secondary)] mb-2 px-2">
                                <span>商品名称</span>
                                <span>数量</span>
                            </div>
                            {safeParseItems(viewingItems.items).map((item, idx) => (
                                <div key={idx} className="bg-white/5 rounded-xl p-3 border border-[var(--ios-card-border)] flex items-center justify-between hover:bg-white/10 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-[var(--ios-accent)]/10 flex items-center justify-center text-xl shadow-sm overflow-hidden p-0.5">
                                            {item.displayImage && (item.displayImage.startsWith('http') || item.displayImage.startsWith('data:image') || item.displayImage.startsWith('/')) ? (
                                                <img src={item.displayImage.replace('http://localhost:3001', '')} alt={item.name} className="w-full h-full object-contain" />
                                            ) : (
                                                <span>{item.displayImage || '📦'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-bold text-[var(--ios-text-primary)] text-sm">{item.name}</div>
                                            {item.price && (
                                                <div className="text-xs text-[var(--ios-text-secondary)]">{item.price} USDT</div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="font-mono font-bold text-[var(--ios-text-primary)] bg-[var(--ios-card-border)] px-3 py-1 rounded-lg text-sm">
                                        x{item.quantity}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-6 pt-4 border-t border-[var(--ios-card-border)] flex justify-between items-center text-sm">
                            <span className="text-[var(--ios-text-secondary)]">共 {safeParseItems(viewingItems.items).length} 种商品</span>
                            <div className="flex items-center gap-2">
                                <span className="text-[var(--ios-text-secondary)]">总计:</span>
                                <span className="font-bold text-[var(--ios-accent)] text-lg">{viewingItems.amount}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
          {activeTab === 'recharge' && (
              <div className="space-y-8 animate-fade-in">
                <div>
                  <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] mb-2">在线充值</h2>
                  <p className="text-[var(--ios-text-secondary)] text-sm">选择充值金额或商品套餐，支持 USDT 支付</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                    {/* Left Column: Selection (Takes more space) */}
                    <div className="xl:col-span-7 space-y-6">
                        <div className="ios-glass-card p-6 relative overflow-hidden group hover:border-[var(--ios-card-border)]/50 transition-colors">
                          <div className="absolute top-0 left-0 p-32 bg-[var(--ios-accent)]/5 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
                          
                          {!selectedProduct ? (
                            /* 纯充值模式：仅显示充值档位 */
                            <div className="relative z-10">
                              <h2 className="text-xl font-bold text-[var(--ios-text-primary)] mb-6 flex items-center">
                                <span className="w-1.5 h-6 bg-gradient-to-b from-blue-400 to-blue-600 rounded-full mr-3 shadow-[0_0_10px_rgba(34,211,238,0.5)]"></span>
                                选择充值金额
                              </h2>
                              
                              <div className="grid grid-cols-3 gap-4 mb-8">
                                 {presetAmounts.map(val => (
                                     <button
                                      key={val}
                                      onClick={() => handleAmountSelect(val)}
                                      className={`relative py-4 rounded-xl border font-bold text-lg transition-all group overflow-hidden
                                        ${amount == val && !selectedProduct
                                           ? 'ios-btn-primary border-none text-white shadow-lg transform scale-[1.02]'
                                           : 'bg-white/40 border-[var(--ios-card-border)] text-[var(--ios-text-primary)] hover:border-[var(--ios-accent)] hover:bg-white/60 shadow-sm'
                                        }
                                      `}
                                    >
                                      {amount == val && !selectedProduct && (
                                        <div className="absolute top-0 right-0 w-8 h-8 bg-white/10 rotate-45 translate-x-4 -translate-y-4"></div>
                                      )}
                                      <span className="relative z-10">{val} <span className="text-xs font-normal opacity-70">USDT</span></span>
                                    </button>
                                ))}
                             </div>

                             <div className="mb-2">
                                <label className="block text-sm font-medium text-[var(--ios-text-secondary)] mb-3 flex items-center justify-between">
                                   <span>自定义金额</span>
                                   {customAmount && (
                                      <span className="text-xs text-[var(--ios-accent)]">最低充值 {minRecharge} USDT</span>
                                  )}
                                </label>
                                <div className="relative group">
                                   <div className="absolute -inset-0.5 bg-gradient-to-r from-[var(--ios-accent)] to-blue-600 rounded-xl blur opacity-0 group-focus-within:opacity-20 transition duration-500"></div>
                                   <div className="relative flex items-center">
                                       <input
                                         type="number"
                                         value={customAmount}
                                         onChange={handleCustomAmountChange}
                                         className={`ios-input pl-5 pr-20 text-xl font-bold
                                           ${customAmount && !isValidAmount ? 'border-red-500/50 focus:border-red-500' : ''}
                                         `}
                                         placeholder="请输入充值金额"
                                       />
                                        <div className="absolute right-5 flex items-center pointer-events-none h-full">
                                            <div className="h-5 w-px bg-gray-400/50 mr-3"></div>
                                            <span className="text-gray-500 font-medium">USDT</span>
                                        </div>
                                    </div>
                                 </div>
                                 {!isValidAmount && (amount || customAmount) && (
                                       <div className="mt-3 flex items-center p-3 rounded-lg bg-[var(--ios-danger)]/10 border border-[var(--ios-danger)]/10 animate-fade-in">
                                          <Info size={14} className="text-[var(--ios-danger)] mr-2 shrink-0" /> 
                                          <p className="text-[var(--ios-danger)] text-xs">充值金额不能低于 {minRecharge} USDT</p>
                                       </div>
                                   )}
                              </div>
                            </div>
                          ) : (
                            /* 商品购买模式：仅显示商品信息 */
                            <div className="relative z-10">
                              <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-[var(--ios-text-primary)] flex items-center">
                                   <span className="w-1.5 h-6 bg-gradient-to-b from-purple-400 to-pink-600 rounded-full mr-3 shadow-[0_0_10px_rgba(168,85,247,0.5)]"></span>
                                   确认商品套餐
                                </h3>
                                <button 
                                  onClick={() => {
                                      setSelectedProduct(null);
                                      setAmount('');
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] transition-all border border-[var(--ios-card-border)]"
                                >
                                  重新选择
                                </button>
                              </div>
                              
                              <div className="relative p-6 rounded-2xl border bg-gradient-to-br from-[var(--ios-accent)]/10 to-blue-900/10 border-[var(--ios-accent)]/30 shadow-[0_0_30px_-10px_rgba(59, 130, 246,0.15)] overflow-hidden group">
                                <div className="absolute top-0 right-0 p-20 bg-[var(--ios-accent)]/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3"></div>
                                
                                <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                                  <div className="flex items-center gap-4">
                                      <div className="w-12 h-12 rounded-xl bg-[var(--ios-accent)]/10 flex items-center justify-center text-[var(--ios-accent)] border border-[var(--ios-accent)]/20 overflow-hidden p-1">
                                        {(() => {
                                            let icon = selectedProduct.icon || selectedProduct.displayImage;
                                            if (!icon && selectedProduct.categoryId) {
                                                 const category = categories.find(c => String(c.id) === String(selectedProduct.categoryId));
                                                 if (category) icon = category.icon;
                                            }
                                            
                                            if (icon && (icon.startsWith('http') || icon.startsWith('/') || icon.startsWith('data:'))) {
                                                return <img src={icon.replace('http://localhost:3001', '')} alt="" className="w-full h-full object-contain" />;
                                            } else if (icon) {
                                                 return <span className="text-2xl">{icon}</span>;
                                            }
                                            return <ShoppingBag size={24} />;
                                        })()}
                                    </div>
                                      <div>
                                          <h3 className="font-bold text-[var(--ios-text-primary)] text-lg">{selectedProduct.name}</h3>
                                          <p className="text-sm text-[var(--ios-text-secondary)]">到账: <span className="text-[var(--ios-accent)] font-mono">{selectedProduct.amount} {selectedProduct.currency}</span></p>
                                      </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="flex flex-col items-end">
                                        <span className="block text-3xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--ios-accent)] to-blue-500">
                                          {(parseFloat(selectedProduct.usdtPrice) * discount).toFixed(2)}
                                        </span>
                                        <span className="text-xs text-[var(--ios-text-secondary)] font-bold uppercase tracking-wider">USDT</span>
                                    </div>
                                    {discount < 1 && (
                                      <span className="text-xs text-[var(--ios-text-secondary)] line-through mt-1 block">原价: {selectedProduct.usdtPrice} USDT</span>
                                    )}
                                  </div>
                                </div>
                                
                                <div className="mt-4 pt-4 border-t border-[var(--ios-card-border)] flex items-center justify-between text-xs text-[var(--ios-text-secondary)]">
                                  <span>订单类型: 虚拟商品自动发货</span>
                                  <div className="flex items-center text-[var(--ios-accent)]">
                                      <CheckCircle size={14} className="mr-1" /> 已享 {discountLabel} 优惠
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Account ID Input */}
                        {selectedProduct && (
                            <div className="ios-glass-card p-6 animate-fade-in group hover:border-[var(--ios-card-border)]/50 transition-colors">
                              <h2 className="text-lg font-bold text-[var(--ios-text-primary)] mb-5 flex items-center">
                                <span className="w-1.5 h-6 bg-gradient-to-b from-orange-400 to-red-500 rounded-full mr-3 shadow-[0_0_10px_rgba(251,146,60,0.5)]"></span>
                                充值账户信息
                              </h2>
                              <div>
                                <label className="block text-sm font-medium text-[var(--ios-text-primary)] mb-2">
                                  {selectedProduct.name.split(' ')[0]} 账号 ID <span className="text-[var(--ios-danger)]">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                      type="text"
                                      value={accountId}
                                      onChange={(e) => {
                                        setAccountId(e.target.value);
                                        setError('');
                                      }}
                                      className="ios-input font-mono"
                                      placeholder={`请输入您的 ${selectedProduct.name.split(' ')[0]} 账号/ID`}
                                    />
                                </div>
                                {error && !error.includes('最低充值') && (
                                  <div className="mt-3 flex items-center p-3 rounded-lg bg-[var(--ios-danger)]/10 border border-[var(--ios-danger)]/20 animate-fade-in">
                                    <Info size={14} className="text-[var(--ios-danger)] mr-2 shrink-0" />
                                    <p className="text-[var(--ios-danger)] text-xs">{error}</p>
                                  </div>
                                )}
                                <p className="mt-3 text-xs text-[var(--ios-text-secondary)] flex items-start gap-1.5">
                                  <Info size={12} className="mt-0.5 shrink-0 text-gray-500" />
                                  请仔细核对账号 ID，充值成功后系统自动发货，无法撤销。
                                </p>
                              </div>
                            </div>
                        )}
                        
                        {/* Help Accordion (Moved to left column bottom) */}
                        <div className="ios-glass-card p-6 hover:border-[var(--ios-card-border)]/50 transition-colors">
                             <h3 className="text-lg font-bold text-[var(--ios-text-primary)] mb-4 flex items-center">
                                <HelpCircle size={18} className="text-purple-400 mr-2" /> 常见问题
                             </h3>
                             <div className="space-y-1">
                               {tutorials.map((item, index) => (
                                 <div key={index} className="border-b border-[var(--ios-card-border)] last:border-0">
                                   <button
                                     onClick={() => toggleAccordion(index)}
                                     className="w-full flex justify-between items-center py-3 text-left text-sm font-medium text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] transition-colors group"
                                   >
                                     <span className="group-hover:translate-x-1 transition-transform">{item.title}</span>
                                     <div className={`w-6 h-6 rounded-full flex items-center justify-center bg-white/5 group-hover:bg-white/10 transition-colors ${activeAccordion === index ? 'rotate-180' : ''}`}>
                                        <ChevronDown size={14} />
                                     </div>
                                   </button>
                                   <div 
                                     className={`overflow-hidden transition-all duration-300 ease-in-out ${
                                       activeAccordion === index ? 'max-h-96 opacity-100 pb-3' : 'max-h-0 opacity-0'
                                     }`}
                                   >
                                     <div className="px-1 text-[var(--ios-text-secondary)] text-xs leading-relaxed">
                                        {item.content}
                                     </div>
                                   </div>
                                 </div>
                               ))}
                             </div>
                        </div>
                    </div>

                    {/* Right Column: Payment Details (Sticky) */}
                    <div className="xl:col-span-5 space-y-6">
                        <div className="ios-glass-card p-1 sticky top-24 shadow-2xl">
                          <div className="bg-white/50 p-6 rounded-xl relative overflow-hidden backdrop-blur-sm">
                              <div className="absolute top-0 right-0 w-64 h-64 bg-green-500/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>
                              
                              <h2 className="text-lg font-bold text-[var(--ios-text-primary)] mb-6 flex items-center justify-between">
                                <div className="flex items-center">
                                    <span className="w-1.5 h-6 bg-gradient-to-b from-green-400 to-emerald-600 rounded-full mr-3 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></span>
                                    扫码支付
                                </div>
                                {usdtConfig.paymentMode === 'manual' && usdtConfig.wallets && usdtConfig.wallets.length > 1 && (
                                    <div className="relative group">
                                        <button className="p-1.5 rounded-lg bg-black/5 hover:bg-black/10 text-[var(--ios-text-secondary)] transition-colors text-xs flex items-center gap-1">
                                            <Wallet size={14} />
                                            <span>{displayWallet.label || '默认钱包'}</span>
                                            <ChevronDown size={12} />
                                        </button>
                                        <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-20 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all transform origin-top-right">
                                            {usdtConfig.wallets.map(w => (
                                                <button
                                                    key={w.id}
                                                    onClick={() => setManualWalletId(w.id)}
                                                    className={`w-full text-left px-4 py-3 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-between ${displayWallet.id === w.id ? 'text-blue-500 font-bold bg-blue-50 dark:bg-blue-900/20' : 'text-gray-700 dark:text-gray-300'}`}
                                                >
                                                    <span>{w.label || `钱包 ${w.id}`}</span>
                                                    {displayWallet.id === w.id && <Check size={14} />}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                              </h2>
    
                              <div className="flex flex-col gap-8 items-center">
                                {/* 二维码区域 */}
                                <div className="relative group cursor-pointer" onClick={handleCopy}>
                                    <div className="absolute -inset-1 bg-gradient-to-tr from-[var(--ios-accent)] to-blue-600 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-500"></div>
                                    <div className="bg-white p-4 rounded-xl relative">
                                      <QRCodeSVG value={displayAddress} size={180} />
                                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-white/90 rounded-xl backdrop-blur-sm">
                                         <div className="flex flex-col items-center text-gray-800 font-bold text-sm">
                                            <Copy size={24} className="mb-2 text-[var(--ios-accent)]" />
                                            点击复制地址
                                         </div>
                                      </div>
                                    </div>
                                </div>
    
                                {/* 地址信息 */}
                                <div className="w-full space-y-5">
                                  <div className="flex justify-between items-center p-3 rounded-lg bg-black/5 border border-[var(--ios-card-border)]">
                                    <span className="text-xs text-[var(--ios-text-secondary)]">充值网络</span>
                                    <div className="flex items-center space-x-2">
                                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                                      <span className="text-[var(--ios-danger)] font-bold text-sm tracking-wider">
                                        {displayNetwork}
                                      </span>
                                    </div>
                                  </div>
    
                                  <div className="space-y-2">
                                    <div className="flex justify-between text-xs text-[var(--ios-text-secondary)] px-1">
                                        <span>充值地址 (TRC20)</span>
                                        <span className="text-[var(--ios-accent)]/50">{copied ? '已复制' : '点击复制'}</span>
                                    </div>
                                    <div 
                                        onClick={handleCopy}
                                        className="group relative flex items-center space-x-2 bg-black/5 hover:bg-black/10 border border-[var(--ios-card-border)] hover:border-[var(--ios-accent)]/30 rounded-xl p-3 cursor-pointer transition-all active:scale-[0.98]"
                                    >
                                      <code className="flex-1 font-mono text-sm text-[var(--ios-text-primary)] group-hover:text-[var(--ios-accent)] break-all transition-colors text-center">
                                        {displayAddress}
                                      </code>
                                      <div className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md bg-white/5 text-[var(--ios-text-secondary)] group-hover:text-[var(--ios-text-primary)] transition-colors">
                                         {copied ? <Check size={14} className="text-[var(--ios-success)]" /> : <Copy size={14} />}
                                      </div>
                                    </div>
                                  </div>
    
                                  <div className="pt-4 border-t border-[var(--ios-card-border)]">
                                      <div className="flex justify-between items-center mb-4 text-sm">
                                          <span className="text-[var(--ios-text-secondary)]">支付金额</span>
                                          <span className="text-2xl font-bold font-mono text-[var(--ios-text-primary)]">
                                              {discountedAmount} 
                                              <span className="text-sm font-normal text-[var(--ios-text-secondary)] ml-1">USDT</span>
                                          </span>
                                      </div>

                                      <div className="flex items-center gap-2 mb-6 text-sm text-amber-500 bg-amber-500/10 p-3 rounded-xl border border-amber-500/20">
                                          <AlertCircle size={16} className="shrink-0" />
                                          <span className="font-bold">注意核对 USDT 钱包地址后6位 <span className="text-black font-mono bg-amber-200 px-1 rounded mx-1">{displayAddress ? displayAddress.slice(-6) : '......'}</span>，确保转账安全</span>
                                      </div>
                                      
                                      <button
                                        onClick={handlePaymentClick}
                                        disabled={paymentStatus !== 'pending'}
                                        className={`ios-btn ios-btn-primary w-full py-4 text-lg
                                          ${paymentStatus === 'pending'
                                            ? ''
                                            : paymentStatus === 'submitting'
                                              ? 'bg-gray-700 cursor-wait text-gray-400'
                                              : 'bg-green-500/20 text-green-400 border border-green-500/20 cursor-default'
                                          }`}
                                      >
                                        {paymentStatus === 'pending' && (
                                          <>
                                            <span className="mr-2">我已完成支付</span>
                                            <ChevronRight size={18} />
                                          </>
                                        )}
                                        {paymentStatus === 'submitting' && (
                                            <div className="flex items-center">
                                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                                                <span>正在提交...</span>
                                            </div>
                                        )}
                                        {paymentStatus === 'success' && (
                                            <>
                                                <CheckCircle size={20} className="mr-2" />
                                                <span>提交成功</span>
                                            </>
                                        )}
                                      </button>
                                      <p className="text-xs text-center text-[var(--ios-text-secondary)] mt-4 font-bold opacity-80">
                                          点击按钮即代表您已完成链上转账操作
                                      </p>
                                  </div>
                                </div>
                              </div>
                          </div>
                        </div>
                    </div>
                </div>
              </div>
            )}



            {activeTab === 'referral' && (
              <ReferralSystem />
            )}

            {activeTab === 'agent' && (
              <AgentApplication />
            )}

          </main>
        </div>
      </div>
      
      {/* Inline Edit Form Overlay - Global */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => e.target === e.currentTarget && setIsEditingProfile(false)}>
          <div className="ios-glass-card border border-[var(--ios-card-border)] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              <h4 className="text-[var(--ios-text-primary)] font-bold text-lg mb-6 flex items-center gap-2">
                <User size={20} className="text-[var(--ios-accent)]"/> 修改个人资料
              </h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--ios-text-secondary)] mb-2">用户名</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="ios-input"
                    placeholder="请输入新用户名"
                    autoFocus
                  />
                  <p className="text-xs text-[var(--ios-text-secondary)] mt-2">* 2-15位字符，支持中英文数字</p>
                </div>
                <div className="flex gap-3 pt-2">
                  <button 
                    onClick={() => setIsEditingProfile(false)}
                    className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-[var(--ios-text-secondary)] rounded-xl font-medium transition-colors border border-[var(--ios-card-border)]"
                  >
                    取消
                  </button>
                  <button 
                    onClick={handleUpdateProfile}
                    className="ios-btn ios-btn-primary flex-1 py-2.5"
                  >
                    保存修改
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {viewingImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => e.target === e.currentTarget && setViewingImage(null)}>
          <div 
            className="ios-glass-card border border-[var(--ios-card-border)] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
          >
             <div className="p-4 border-b border-[var(--ios-card-border)] flex justify-between items-center bg-white/[0.02]">
                <h3 className="font-bold text-[var(--ios-text-primary)] flex items-center gap-2">
                    <Camera size={18} className="text-[var(--ios-accent)]" />
                    支付凭证
                </h3>
                <button 
                    onClick={() => setViewingImage(null)}
                    className="p-1.5 text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)] hover:bg-white/10 rounded-lg transition-colors"
                >
                    <XCircle size={20} />
                </button>
             </div>
             
             <div className="p-4 bg-black/5 flex items-center justify-center min-h-[300px]">
                <img 
                    src={viewingImage} 
                    alt="Payment Screenshot" 
                    className="max-w-full max-h-[60vh] object-contain rounded-lg border border-[var(--ios-card-border)] shadow-lg" 
                />
             </div>
             
             <div className="p-4 border-t border-[var(--ios-card-border)] flex justify-end bg-white/[0.02]">
                <button 
                    onClick={() => setViewingImage(null)}
                    className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-[var(--ios-card-border)] text-[var(--ios-text-secondary)] rounded-xl text-sm font-medium transition-colors"
                >
                    关闭预览
                </button>
             </div>
          </div>
        </div>
      )}

      {/* Payment Confirm Modal */}
      <PaymentConfirmModal 
        isOpen={isPaymentModalOpen}
        onClose={handlePaymentModalClose}
        onConfirm={handleRealPaymentSubmit}
        amount={discountedAmount}
        productName={selectedProduct ? selectedProduct.name : '余额充值'}
        address={usdtConfig.address}
        designVariant={paymentDesign}
        status={paymentStatus}
      />

      <CancelOrderModal
        isOpen={isCancelModalOpen}
        onClose={() => {
            setIsCancelModalOpen(false);
            setOrderToCancel(null);
            setCancelType('single');
        }}
        onConfirm={confirmCancelOrder}
        title={cancelType === 'all' ? '清空所有排单' : '取消订单'}
        message={cancelType === 'all' ? '确定要一键清空所有正在排队的订单吗？此操作将取消所有处理中的订单。' : '确定要取消该订单吗？此操作无法撤销。'}
      />

      <Footer />
    </PageContainer>
  );
};

export default UserDashboard;
