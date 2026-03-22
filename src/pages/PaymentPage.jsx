import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useConfig } from '../context/ConfigContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useFeed } from '../context/FeedContext';
import { useUI } from '../context/UIContext';
import { useQueue } from '../context/QueueContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PageContainer from '../components/PageContainer';
import { Check, ChevronDown, CheckCircle, AlertCircle, Wallet, RotateCw, Loader2 } from 'lucide-react';
import '../styles/glass.css';

const PaymentPage = () => {
  const { products, categories } = useConfig();
  const { user, createOrder, getDiscount, payWithBalance, getUserOrders } = useAuth();
  const { addRealTransaction } = useFeed();
  const { clearCart } = useCart();
  const { showAlert } = useUI();
  const { joinQueue } = useQueue();
  const location = useLocation();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (getUserOrders) {
      getUserOrders().then(data => {
        if (Array.isArray(data)) setOrders(data);
      }).catch(err => console.error("Failed to load orders", err));
    }
  }, [getUserOrders]);

  // Parse Query Params for Return Flow
  const searchParams = new URLSearchParams(location.search);
  const returnProductId = searchParams.get('productId');
  const returnQuantity = parseInt(searchParams.get('quantity') || '1');
  const returnIsUpgrade = searchParams.get('isUpgrade') === 'true';
  const returnUpgradePrice = searchParams.get('upgradePrice');
  const returnUpgradeResidual = searchParams.get('upgradeResidual');

  // Reconstruct state if missing (e.g. returning from recharge)
  let locationState = location.state;

  // Try to restore from localStorage if location.state is empty
  if (!locationState) {
      try {
          const saved = localStorage.getItem('pending_checkout');
          if (saved) {
              locationState = JSON.parse(saved);
          }
      } catch (e) {
          console.error("Failed to restore checkout state", e);
      }
  }

  // Save to localStorage if we have valid state from location (fresh navigation)
  useEffect(() => {
      if (location.state && (location.state.product || location.state.cartItems || location.state.mode)) {
          localStorage.setItem('pending_checkout', JSON.stringify(location.state));
      }
  }, [location.state]);

  const isVipSelectionMode = locationState?.mode === 'vip_selection';
  const [selectedVipLevel, setSelectedVipLevel] = useState(user?.vipLevel === 'vip' ? 'svip' : 'vip');

  let { product, quantity = 1, category: initialCategory, cartItems, isCartCheckout, displayImage, isUpgrade, upgradeData } = locationState || {};

  // VIP Selection Mode Logic override
  if (isVipSelectionMode) {
      const vipProduct = products.find(p => p.platform === 'vip');
      const svipProduct = products.find(p => p.platform === 'svip');
      
      product = selectedVipLevel === 'svip' ? svipProduct : vipProduct;
      quantity = 1;
      isCartCheckout = false;
      cartItems = null;

      // Dynamic Upgrade Calculation for Selection Mode
      if (user?.vipLevel === 'vip' && selectedVipLevel === 'svip') {
          isUpgrade = true;
          // Calculate Residual Value (Copied logic from VipPage for consistency)
          
          // Filter valid orders... (Simplified here, assuming standard upgrade path)
          // Actually, we should try to reuse logic or do a simple estimation if context not fully available
          // But getUserOrders is available from useAuth
          
          const consumptionTotal = orders
            .filter(order => order.status === 'success')
            .filter(order => {
              if (String(order.productId).startsWith('recharge-')) return false;
              const p = products.find(prod => String(prod.id) === String(order.productId));
              if (p && (p.platform === 'vip' || p.platform === 'svip')) return false;
              if (order.productName && (order.productName.includes('VIP会员') || order.productName.includes('SVIP') || order.productName.includes('权益包'))) return false;
              return true;
            })
            .reduce((sum, order) => sum + (parseFloat(order.price) || 0), 0);
          
          // Calculate expiry date logic (simplified reuse)
          let expiryDate = user.vipExpiry ? new Date(user.vipExpiry) : null;
          // If no expiry, try to find qualifying order... (Skipping complex fallback for now, assuming user.vipExpiry is accurate for VIP)
          
          const daysRemaining = expiryDate ? Math.max(0, Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24))) : 0;
          const vipPrice = vipProduct ? vipProduct.usdtPrice : 500;
          const svipPrice = svipProduct ? svipProduct.usdtPrice : 1000;
          
          const dailyValue = vipPrice / 365;
          const residualValue = daysRemaining * dailyValue;
          let upgradePrice = svipPrice - residualValue;
          if (upgradePrice < 0) upgradePrice = 0;

          upgradeData = {
              originalPrice: svipPrice,
              residualValue: parseFloat(residualValue.toFixed(2)),
              finalPrice: parseFloat(upgradePrice.toFixed(2))
          };
          
          if (product) {
               product = { ...product, name: 'SVIP 至尊会员 (升级)' };
          }
      } else {
          isUpgrade = false;
          upgradeData = null;
      }
  }

  if (!product && !cartItems && returnProductId) {
      // Try to find product from config
      const foundProduct = products.find(p => String(p.id) === String(returnProductId));
      if (foundProduct) {
          product = foundProduct;
          quantity = returnQuantity;
          isUpgrade = returnIsUpgrade;
          if (isUpgrade && returnUpgradePrice) {
              upgradeData = {
                  finalPrice: parseFloat(returnUpgradePrice),
                  residualValue: parseFloat(returnUpgradeResidual || 0)
              };
              // Add custom name for upgrade
              product = { ...foundProduct, name: 'SVIP 至尊会员 (升级)' };
          }
      }
  }
  
  const [accountIds, setAccountIds] = useState({});
  
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [error, setError] = useState('');
  const [openFaq, setOpenFaq] = useState(null);

  // Balance Polling State
  const [balance, setBalance] = useState(user?.balance || 0);
  const [balanceError, setBalanceError] = useState(false);

  // Normalize items to buy
  const itemsToBuy = isCartCheckout && cartItems ? cartItems : (product ? [{...product, quantity, categoryName: initialCategory?.name || product.categoryName || '会员权益', categoryId: product.categoryId || initialCategory?.id, displayImage: displayImage || initialCategory?.icon }] : []);

  // Group items by category to determine needed account IDs
  const itemsByCategory = React.useMemo(() => {
      return itemsToBuy.reduce((acc, item) => {
          // Skip membership items
          if (item.platform === 'vip' || 
              item.platform === 'svip' || 
              (item.categoryName && (item.categoryName.includes('会员') || item.categoryName.includes('权益'))) ||
              (item.name && (item.name.includes('VIP') || item.name.includes('SVIP')))
          ) {
              return acc;
          }
          const category = item.categoryName || '充值账号';
          if (!acc[category]) {
              acc[category] = [];
          }
          acc[category].push(item);
          return acc;
      }, {});
  }, [itemsToBuy]);
  
  const categoriesToCharge = Object.keys(itemsByCategory);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (itemsToBuy.length === 0) {
        navigate('/');
        return;
    }
    if (!user) {
        navigate('/login', { state: { from: location } });
    }
  }, [itemsToBuy, user, navigate, location]);

  // Balance Polling Logic
  const fetchBalance = async () => {
      if (!user) return;
      setBalanceError(false);
      try {
          // Get Token
          const getCookie = (name) => {
            const value = `; ${document.cookie}`;
            const parts = value.split(`; ${name}=`);
            if (parts.length === 2) return parts.pop().split(';').shift();
            return null;
          };
          const token = getCookie('site_auth_token');

          if (!token) throw new Error('No token');

          const res = await fetch('/api/auth/me', {
              headers: { 'Authorization': `Bearer ${token}` }
          });
          
          if (!res.ok) throw new Error('Failed to fetch user');
          
          const data = await res.json();
          if (data.success && data.user) {
              setBalance(parseFloat(data.user.balance).toFixed(2));
          } else {
              throw new Error('Invalid response');
          }
      } catch (e) {
          console.error("Balance fetch failed", e);
          setBalanceError(true);
      }
  };

  useEffect(() => {
      fetchBalance();
      const interval = setInterval(fetchBalance, 5000);
      return () => clearInterval(interval);
  }, [user]);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const calculateTotal = () => {
      if (isUpgrade && upgradeData && (typeof upgradeData.finalPrice === 'number' || !isNaN(parseFloat(upgradeData.finalPrice)))) {
          return parseFloat(upgradeData.finalPrice);
      }
      return itemsToBuy.reduce((sum, item) => {
          const itemTotal = item.usdtPrice * item.quantity;
          const isMembershipItem = item.platform === 'vip' || item.platform === 'svip' || (item.categoryName && (item.categoryName.includes('VIP') || item.categoryName.includes('SVIP')));
          const itemDiscount = isMembershipItem ? 1 : (getDiscount ? getDiscount(user.vipLevel, user.customDiscount) : 1);
          return sum + (itemTotal * itemDiscount);
      }, 0);
  };

  const totalValue = calculateTotal();
  const finalTotal = (typeof totalValue === 'number' ? totalValue : parseFloat(totalValue)).toFixed(2);

  const handlePayment = async () => {
    const isMembershipOrder = itemsToBuy.some(item =>
        item.platform === 'vip' ||
        item.platform === 'svip' ||
        (item.categoryName && item.categoryName.includes('会员')) ||
        (item.name && (item.name.includes('VIP') || item.name.includes('SVIP') || item.name.includes('权益')))
    );
    
    // Check missing account IDs for required categories
    const missingCategories = categoriesToCharge.filter(cat => !accountIds[cat]?.trim());
    if (missingCategories.length > 0) {
        setError(`请填写 ${missingCategories.join(', ')} 的充值账号`);
        return;
    }
    setError('');
    
    if (paymentStatus !== 'pending') return;
    
    setPaymentStatus('submitting');
    
    try {
        // Prepare Order Data
        // Since backend (AuthContext) handles order creation, we pass generic info
        // But here we might have multiple items. AuthContext.payWithBalance might need to handle array or we loop.
        // Current AuthContext.createOrder creates one order.
        // We should wrap this. 
        // For simplicity in this simulated environment, we'll treat the total as one transaction or loop.
        // Let's loop to create orders but check balance once for the TOTAL.
        
        // 1. Check Total Balance first (Client side pre-check)
        if (balance < parseFloat(finalTotal)) {
             // Construct Return URL with params to recover state
             let returnPath = '/payment';
             const params = new URLSearchParams();
             
             if (itemsToBuy.length === 1) {
                 params.set('productId', itemsToBuy[0].id);
                 params.set('quantity', itemsToBuy[0].quantity);
                 if (isUpgrade) {
                     params.set('isUpgrade', 'true');
                     if (upgradeData) {
                         params.set('upgradePrice', upgradeData.finalPrice);
                         params.set('upgradeResidual', upgradeData.residualValue);
                     }
                 }
             }
             
             if (params.toString()) {
                 returnPath += `?${params.toString()}`;
             }

             throw {
                 code: 402,
                 message: '余额不足，请先充值',
                 data: {
                     rechargeUrl: `/dashboard?tab=recharge&amount=${(parseFloat(finalTotal) - balance).toFixed(2)}&returnUrl=${encodeURIComponent(returnPath)}`
                 }
             };
        }

        // 2. Call Backend to Pay
        // We let the backend generate the 8-digit ID
        
        // Determine the account ID string to store
        // If single category, use the raw ID. If multiple, use "Category:ID; Category:ID"
        const displayAccountId = categoriesToCharge.length === 1 
             ? accountIds[categoriesToCharge[0]] 
             : categoriesToCharge.map(cat => `${cat}: ${accountIds[cat]}`).join('; ');
        
        // Construct a detailed product name for batch orders
        const batchDetails = itemsToBuy.map(item => `${item.name} x${item.quantity}`).join(', ');
        const displayProductName = itemsToBuy.length > 1 
            ? (isMembershipOrder && categoriesToCharge.length === 0 ? `包含VIP权益的合并支付 (${itemsToBuy.length}件)` : `合并支付 ${itemsToBuy.length} 件商品`) 
            : `${itemsToBuy[0].name} x${itemsToBuy[0].quantity}`;

        const newOrder = await payWithBalance({
            productId: itemsToBuy.length > 1 ? 'batch-order' : itemsToBuy[0].id,
            productName: displayProductName,
            amount: `${finalTotal} USDT`,
            price: finalTotal,
            details: isMembershipOrder && categoriesToCharge.length === 0 ? '自动充值到当前账户' : `充值账号: ${displayAccountId}`,
            accountId: isMembershipOrder && categoriesToCharge.length === 0 ? user.username : displayAccountId,
            quantity: itemsToBuy.reduce((acc, item) => acc + item.quantity, 0),
            categoryName: itemsToBuy.length > 1 ? '多商品合并' : (itemsToBuy[0].categoryName || 'Unknown'),
            items: itemsToBuy.map(item => ({ 
                id: item.id, 
                name: item.name, 
                quantity: item.quantity, 
                price: item.usdtPrice,
                displayImage: item.displayImage || item.icon || (item.categoryIcon && (item.categoryIcon.startsWith('http') || item.categoryIcon.startsWith('/') || item.categoryIcon.startsWith('data:')) ? item.categoryIcon : null)
            })), // Add full items list for admin reference
            isUpgrade: isUpgrade,
            vipLevelTarget: isMembershipOrder 
                ? (itemsToBuy.some(i => i.platform === 'svip' || (i.name && (i.name.includes('SVIP') || i.name.includes('至尊')))) ? 'svip' : 'vip')
                : null
        });

        // Add to Queue (For visual feedback)
        // Only for product orders, not membership/recharge
        if (categoriesToCharge.length > 0) {
            console.log('PaymentPage: Joining queue for order:', newOrder.id);
            // Ensure we pass the full order ID properly
            joinQueue(user.username, user.vipLevel, {
                id: newOrder.id,
                orderId: newOrder.id, // Explicitly pass orderId
                productName: newOrder.productName
            });
        }

        // If we want individual order records for history, we might need to "Split" them in the backend.
        // For this mock, the single order record is acceptable, or we can use createOrder for the others without deducting balance?
        // No, that's risky.
        // Let's stick to single transaction record for the Payment.
        
        // Add to live feed (Client side visual)
        itemsToBuy.forEach(item => {
             const isMembershipItem = item.platform === 'vip' || item.platform === 'svip' || (item.categoryName && (item.categoryName.includes('VIP') || item.categoryName.includes('SVIP')));
             const itemDiscount = isMembershipItem ? 1 : (getDiscount ? getDiscount(user.vipLevel, user.customDiscount) : 1);
             const price = (item.usdtPrice * item.quantity * itemDiscount).toFixed(2);
             
             addRealTransaction({
                id: Date.now() + Math.random(),
                user: user.username,
                product: item.name,
                productIcon: item.categoryIcon || item.displayImage || '📦',
                amount: `${parseFloat(price)} USDT`,
                amountValue: parseFloat(price),
                originalAmount: `${parseFloat((item.usdtPrice * item.quantity).toFixed(2))} USDT`,
                avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}&backgroundColor=b6e3f4,c0aede,d1d4f9`,
                time: '刚刚',
                timestamp: Date.now(),
                vipLevel: user.vipLevel
            });
        });

        if (isCartCheckout) {
            clearCart();
            // Force save empty cart to localStorage immediately to ensure UI updates across tabs/reloads
            if (user && user.id) {
                localStorage.setItem(`user_cart_${user.id}`, JSON.stringify([]));
            }
        }

        // Clear pending checkout
        localStorage.removeItem('pending_checkout');

        setPaymentStatus('success');
        
        setTimeout(async () => {
            if (isMembershipOrder) {
                await showAlert(
                    <div className="text-center space-y-2">
                        <p className="font-bold text-lg">🎉 恭喜您！</p>
                        <p>您的会员权益已立即生效</p>
                        <p className="text-sm text-gray-500">快去享受专属折扣和极速到账特权吧！</p>
                    </div>,
                    isUpgrade ? '升级成功' : '开通成功',
                    'success'
                );
                navigate('/vip');
            } else {
                await showAlert(
                  <div className="text-left space-y-2">
                    <p>订单支付成功！</p>
                    <p>订单已进入排单状态，请耐心等待工作人员为您安排充值。</p>
                  </div>,
                  '支付成功',
                  'success'
                );
                navigate('/dashboard', { state: { tab: 'queue' } }); 
            }
        }, 1500);

    } catch (err) {
        setPaymentStatus('pending');
        if (err.code === 402) {
             // 余额不足处理
             const confirm = await showAlert(
                 <div className="space-y-2">
                     <p>您的账户余额不足，无法完成支付。</p>
                     <p className="text-sm text-gray-500">当前余额: {balance} USDT / 需支付: {finalTotal} USDT</p>
                 </div>,
                 '余额不足',
                 'error',
                 '立即充值'
             );
             if (confirm) {
                 navigate(err.data.rechargeUrl);
             }
        } else {
            showAlert(err.message || '支付失败，请重试', '错误', 'error');
        }
    }
  };

  if (itemsToBuy.length === 0 || !user) return null;

  const firstItem = itemsToBuy[0];
  const isMultiple = itemsToBuy.length > 1;

  return (
    <PageContainer className="text-[var(--glass-text-primary)] font-sans flex flex-col">
      <Navbar />
      
      <div className="flex-grow w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-8 mt-20">
        
        {/* Header */}
        <div className="mb-8">
            <h1 className="text-3xl font-bold text-[var(--glass-text-primary)]">确认订单</h1>
            <p className="text-[var(--glass-text-secondary)] mt-2">请核对订单信息并使用余额支付</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Product & Account Info */}
            <div className="lg:col-span-7 space-y-6">
                
                {/* 1. Confirm Product */}
                <div className="glass rounded-2xl p-6 relative overflow-hidden">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-2">
                            <div className="w-1 h-6 bg-purple-500 rounded-full"></div>
                            <h2 className="text-lg font-bold text-[var(--glass-text-primary)]">确认商品信息</h2>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {isVipSelectionMode ? (
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* VIP Option */}
                                <div 
                                    onClick={() => user.vipLevel !== 'vip' && user.vipLevel !== 'svip' && setSelectedVipLevel('vip')}
                                    className={`relative p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center space-y-2
                                        ${selectedVipLevel === 'vip' 
                                            ? 'border-amber-400 bg-amber-50/50' 
                                            : (user.vipLevel === 'vip' || user.vipLevel === 'svip')
                                                ? 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
                                                : 'border-transparent bg-black/5 hover:border-amber-200'
                                        }
                                    `}
                                >
                                    {selectedVipLevel === 'vip' && (
                                        <div className="absolute top-0 right-0 p-1 bg-amber-400 rounded-bl-lg rounded-tr-lg">
                                            <Check size={12} className="text-white" />
                                        </div>
                                    )}
                                    <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                                        <span className="text-xl">👑</span>
                                    </div>
                                    <div className="text-center">
                                        <h3 className="font-bold text-gray-800">VIP 会员</h3>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {user.vipLevel === 'vip' || user.vipLevel === 'svip' ? '当前已拥有或更高权益' : '500 USDT / 年'}
                                        </p>
                                    </div>
                                </div>

                                {/* SVIP Option */}
                                <div 
                                    onClick={() => setSelectedVipLevel('svip')}
                                    className={`relative p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center space-y-2
                                        ${selectedVipLevel === 'svip' 
                                            ? 'border-purple-500 bg-purple-50/50' 
                                            : 'border-transparent bg-black/5 hover:border-purple-200'
                                        }
                                    `}
                                >
                                    {selectedVipLevel === 'svip' && (
                                        <div className="absolute top-0 right-0 p-1 bg-purple-500 rounded-bl-lg rounded-tr-lg">
                                            <Check size={12} className="text-white" />
                                        </div>
                                    )}
                                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-600">
                                        <span className="text-xl">💎</span>
                                    </div>
                                    <div className="text-center">
                                        <h3 className="font-bold text-gray-800">SVIP 至尊会员</h3>
                                        <p className="text-xs text-gray-500 mt-1">
                                            {isUpgrade ? `升级仅需 ${upgradeData?.finalPrice} USDT` : '1000 USDT / 年'}
                                        </p>
                                    </div>
                                </div>
                             </div>
                        ) : (
                            itemsToBuy.map((item, idx) => {
                                const itemTotal = item.usdtPrice * item.quantity;
                                const isMembershipItem = item.platform === 'vip' || item.platform === 'svip' || (item.categoryName && (item.categoryName.includes('VIP') || item.categoryName.includes('SVIP')));
                                const itemDiscount = isMembershipItem ? 1 : (getDiscount ? getDiscount(user.vipLevel, user.customDiscount) : 1);
                                const finalItemPrice = (isUpgrade && upgradeData) ? upgradeData.finalPrice : (itemTotal * itemDiscount).toFixed(2);
                                
                                const category = categories.find(c => c.id === item.categoryId);
                                let displayIcon = category?.icon || item.categoryIcon || item.displayImage || '📦';
                                
                                if (displayIcon === '📦' && (item.categoryName === '会员权益' || item.platform === 'vip' || item.platform === 'svip')) {
                                    if (item.platform === 'svip' || item.name.includes('至尊') || item.name.includes('SVIP')) {
                                        displayIcon = 'https://cdn-icons-png.flaticon.com/512/6941/6941697.png';
                                    } else {
                                        displayIcon = 'https://cdn-icons-png.flaticon.com/512/2583/2583344.png';
                                    }
                                }

                                if (item.name.includes('VIP 会员') && !item.name.includes('SVIP')) {
                                    displayIcon = 'https://cdn-icons-png.flaticon.com/512/2583/2583344.png';
                                } else if (item.name.includes('SVIP') || item.name.includes('至尊')) {
                                    displayIcon = 'https://cdn-icons-png.flaticon.com/512/6941/6941697.png';
                                }

                                return (
                                    <div key={idx} className="bg-black/5 rounded-xl p-4 border border-[var(--glass-border-outer)] relative flex items-center gap-4">
                                         <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center text-2xl overflow-hidden shrink-0">
                                            {displayIcon && (displayIcon.startsWith('http') || displayIcon.startsWith('/') || displayIcon.startsWith('data:')) ? (
                                                <img src={displayIcon} alt={item.name} className="w-full h-full object-cover" />
                                            ) : displayIcon ? (
                                                <span className="text-2xl">{displayIcon}</span>
                                            ) : (
                                                <span className="text-2xl">📦</span>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-bold text-[var(--glass-text-primary)] truncate">{item.name}</h3>
                                            <p className="text-xs text-[var(--glass-text-secondary)]">{item.categoryName}</p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <div className="text-lg font-bold text-blue-400">{finalItemPrice} <span className="text-xs text-gray-500">USDT</span></div>
                                            <div className="text-xs text-gray-500">x{item.quantity}</div>
                                            {isUpgrade && upgradeData && (
                                                <div className="text-[10px] text-green-400 mt-1">
                                                    已抵扣 {upgradeData.residualValue} USDT
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                    
                    {user.vipLevel !== 'normal' && (
                        <div className="mt-4 pt-3 border-t border-[var(--glass-border-inner)] flex items-center text-xs text-green-400 font-medium">
                             <CheckCircle size={12} className="mr-1"/> 
                             {user.vipLevel === 'svip' ? 'SVIP' : 'VIP'} 会员优惠已自动应用
                        </div>
                    )}
                </div>

                {/* 2. Account Info */}
                <div className="glass rounded-2xl p-6">
                    <div className="flex items-center space-x-2 mb-6">
                        <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                        <h2 className="text-lg font-bold text-[var(--glass-text-primary)]">充值账户信息</h2>
                    </div>

                    <div className="space-y-4">
                        {categoriesToCharge.length === 0 ? (
                             <div className="p-4 bg-black/5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] text-sm">
                                 <div className="flex items-center mb-2 text-green-400 font-bold">
                                     <CheckCircle size={16} className="mr-2" /> 自动充值到当前账户
                                 </div>
                                 <p>您购买的是会员权益，支付成功后将自动升级当前登录账户 ({user.username}) 的会员等级，无需填写 ID。</p>
                             </div>
                        ) : (
                            <>
                                {categoriesToCharge.map((category) => (
                                    <div key={category} className="space-y-2">
                                        <label className="block text-sm font-medium text-[var(--glass-text-primary)]">
                                            {category} 账号/ID <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            value={accountIds[category] || ''}
                                            onChange={(e) => {
                                                setAccountIds(prev => ({...prev, [category]: e.target.value}));
                                                setError('');
                                            }}
                                            className={`w-full p-4 rounded-lg bg-white/50 border border-slate-200 focus:border-blue-500 focus:outline-none shadow-sm text-[var(--glass-text-primary)] placeholder-[var(--glass-text-secondary)] transition-all ${error && !accountIds[category] ? '!border-red-500' : ''}`}
                                            placeholder={`请输入您的 ${category} 充值账号`}
                                        />
                                    </div>
                                ))}

                                {error && (
                                    <div className="flex items-center text-red-500 text-sm mt-1 animate-pulse">
                                        <AlertCircle size={14} className="mr-1" /> {error}
                                    </div>
                                )}
                                <p className="text-xs text-[var(--glass-text-secondary)] flex items-start mt-2 gap-1">
                                    <AlertCircle size={12} className="mt-0.5 shrink-0 text-[var(--glass-text-secondary)]" /> 
                                    {categoriesToCharge.length > 1 
                                        ? "注意：批量结算包含多个平台的商品，请分别填写对应的充值账号。"
                                        : "请仔细核对账号 ID，充值成功后系统自动发货，无法撤销。"
                                    }
                                </p>
                            </>
                        )}
                    </div>
                </div>

                {/* 3. FAQ */}
                <div className="glass rounded-2xl p-6">
                    <div className="flex items-center space-x-2 mb-4">
                        <div className="w-1 h-6 bg-purple-400 rounded-full"></div>
                        <h2 className="text-lg font-bold text-[var(--glass-text-primary)]">常见问题</h2>
                    </div>
                    <div className="divide-y divide-[var(--glass-border-inner)]">
                         <div>
                            <button 
                                onClick={() => toggleFaq(1)}
                                className="w-full flex items-center justify-between py-4 text-left hover:text-blue-400 transition-colors"
                            >
                                <span className="text-sm font-medium text-[var(--glass-text-primary)]">如何充值余额？</span>
                                <ChevronDown size={16} className={`text-[var(--glass-text-secondary)] transition-transform duration-300 ${openFaq === 1 ? 'rotate-180' : ''}`} />
                            </button>
                            <div 
                                className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                                    openFaq === 1 ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                                }`}
                            >
                                <div className="overflow-hidden">
                                    <div className="pb-4 text-xs text-[var(--glass-text-secondary)] leading-relaxed">
                                        点击右侧“立即充值”按钮，或前往个人中心-充值页面。支持USDT扫码充值，自动到账。
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            {/* Right Column: Payment & Balance */}
            <div className="lg:col-span-5">
                <div className="glass rounded-2xl p-6 sticky top-24">
                     <div className="flex items-center space-x-2 mb-6">
                        <div className="w-1 h-6 bg-green-500 rounded-full"></div>
                        <h2 className="text-lg font-bold text-[var(--glass-text-primary)]">订单结算</h2>
                    </div>

                    <div className="space-y-6">
                        {/* Balance Card */}
                        <div className="bg-gradient-to-br from-blue-900/20 to-blue-900/10 rounded-xl p-5 border border-blue-500/20 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-3 opacity-10">
                                <Wallet size={64} className="text-blue-400" />
                            </div>
                            
                            <div className="flex justify-between items-start mb-2">
                                <span className="text-sm text-[var(--glass-text-secondary)]">当前可用余额</span>
                                <button 
                                    onClick={fetchBalance}
                                    className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
                                    title="刷新余额"
                                >
                                    <RotateCw size={14} className="text-blue-400" />
                                </button>
                            </div>
                            
                            <div className="flex items-end gap-2">
                                <span className="text-2xl font-bold text-[var(--glass-text-primary)]">
                                    {balance} 
                                </span>
                                <span className="text-sm text-blue-400 mb-1">USDT</span>
                            </div>
                            
                            {balanceError && (
                                <p className="text-xs text-red-400 mt-2 flex items-center">
                                    <AlertCircle size={12} className="mr-1" /> 余额刷新失败
                                </p>
                            )}
                        </div>

                        {/* Order Summary */}
                        <div className="bg-black/5 rounded-xl p-4 border border-[var(--glass-border-outer)] space-y-3">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-[var(--glass-text-secondary)]">商品总额</span>
                                <span className="text-[var(--glass-text-primary)]">{isUpgrade ? itemsToBuy[0].usdtPrice : (finalTotal / (itemsToBuy.length > 0 && itemsToBuy[0].categoryName && (itemsToBuy[0].categoryName.includes('VIP') || itemsToBuy[0].categoryName.includes('会员')) ? 1 : (getDiscount(user.vipLevel) || 1))).toFixed(2)} USDT</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-[var(--glass-text-secondary)]">优惠折扣</span>
                                <span className="text-green-400">
                                    {isUpgrade && upgradeData ? `- ${upgradeData.residualValue} USDT (升级抵扣)` : (getDiscount(user.vipLevel) < 1 ? `${(getDiscount(user.vipLevel) * 10).toFixed(1)}折` : '-')}
                                </span>
                            </div>
                            <div className="h-px bg-[var(--glass-border-inner)] my-2"></div>
                            <div className="flex justify-between items-center">
                                <span className="text-base font-bold text-[var(--glass-text-primary)]">应付金额</span>
                                <span className="text-3xl font-black text-blue-600">{(isUpgrade && upgradeData ? upgradeData.finalPrice : finalTotal)} <span className="text-xs font-normal text-[var(--glass-text-secondary)]">USDT</span></span>
                            </div>
                        </div>

                        {/* Pay Button */}
                        <button
                            onClick={handlePayment}
                            disabled={paymentStatus === 'submitting'}
                            className={`w-full py-4 rounded-xl font-bold text-lg transition-all flex items-center justify-center shadow-lg
                                ${paymentStatus === 'submitting'
                                    ? 'glass opacity-70 cursor-wait'
                                    : 'glass-btn-primary hover:shadow-blue-500/20'
                                }
                            `}
                        >
                            {paymentStatus === 'submitting' ? (
                                <>
                                    <Loader2 size={20} className="animate-spin mr-2" /> 正在处理...
                                </>
                            ) : (
                                <>
                                    <CheckCircle size={20} className="mr-2" /> 立即支付
                                </>
                            )}
                        </button>
                        
                        <p className="text-center text-xs text-[var(--glass-text-secondary)]">
                            点击支付将直接扣除账户余额，请确保余额充足
                        </p>
                    </div>
                </div>
            </div>

        </div>
      </div>
      
      <Footer />
    </PageContainer>
  );
};

export default PaymentPage;
