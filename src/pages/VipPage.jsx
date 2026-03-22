import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import VipBadge from '../components/VipBadge';
import PageContainer from '../components/PageContainer';
import { 
  Crown, Star, Zap, Shield, Check, Gem, ChevronRight, LayoutGrid, Award, Clock,
  Headphones, Rocket, HeartHandshake, Users, ArrowUpRight
} from 'lucide-react';
import '../styles/glass.css';
import { getAvatarUrl } from '../utils/adminUtils';

const VipPage = () => {
  const { user, getUserOrders } = useAuth();
  const navigate = useNavigate();
  const { products } = useConfig();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (getUserOrders) {
      getUserOrders().then(data => {
        if (Array.isArray(data)) {
          setOrders(data);
        }
      }).catch(err => console.error("Failed to load orders", err));
    }
  }, [getUserOrders]);

  // Calculate consumption total (excluding recharge and VIP packages)
  const consumptionTotal = orders
    .filter(order => order.status === 'success')
    .filter(order => {
      // Exclude balance recharge
      if (String(order.productId).startsWith('recharge-')) return false;
      
      // Exclude VIP/SVIP packages
      const product = products.find(p => String(p.id) === String(order.productId));
      if (product && (product.platform === 'vip' || product.platform === 'svip')) return false;
      
      // Fallback check by name if product not found or for safety
      if (order.productName && (order.productName.includes('VIP会员') || order.productName.includes('SVIP') || order.productName.includes('权益包'))) return false;

      return true;
    })
    .reduce((sum, order) => sum + (parseFloat(order.price) || 0), 0);

  const currentLevel = user?.vipLevel || 'normal';
  // Use consumptionTotal instead of totalRecharge for display logic
  const displayTotal = consumptionTotal;

  // Calculate expiry date
  const getExpiryDate = () => {
      if (currentLevel === 'normal') return null;
      if (user.vipExpiry) return new Date(user.vipExpiry);

      // Fallback: Try to find latest qualifying order (User request: based on Order Date)
      if (orders && orders.length > 0) {
           const sortedOrders = orders
            .filter(o => o.status === 'success')
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
           let qualifyingOrder = sortedOrders.find(o => {
                const price = parseFloat(o.price || 0);
                if (currentLevel === 'svip' && (price >= 1000 || (o.productName && o.productName.includes('SVIP')))) return true;
                if (currentLevel === 'vip' && (price >= 500 || (o.productName && o.productName.includes('VIP')))) return true;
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



  // Find VIP/SVIP products to get current prices
  const vipProduct = products.find(p => p.platform === 'vip');
  const svipProduct = products.find(p => p.platform === 'svip');
  
  const vipPrice = vipProduct ? vipProduct.usdtPrice : 500;
  const svipPrice = svipProduct ? svipProduct.usdtPrice : 1000;

  // Upgrade Calculation Logic
  const calculateUpgrade = () => {
      if (currentLevel !== 'vip') return null;
      
      // 1. Calculate Residual Value of current VIP
      // Assumption: VIP value is based on standard price (500 USDT) or actual purchase if tracked (using standard for now as per plan)
      // Daily value = Price / 365
      const dailyValue = vipPrice / 365;
      const residualValue = daysRemaining * dailyValue;
      
      // 2. Calculate Difference
      // Upgrade Price = SVIP Price - Residual Value
      // Floor at 0 (though practically unlikely to be < 0 unless VIP > SVIP price)
      let upgradePrice = svipPrice - residualValue;
      if (upgradePrice < 0) upgradePrice = 0;
      
      return {
          residualValue: residualValue.toFixed(2),
          upgradePrice: upgradePrice.toFixed(2),
          daysRemaining
      };
  };

  const upgradeInfo = calculateUpgrade();

  const handleUpgradeClick = (levelId) => {
      if (!user) {
        navigate('/login');
        return;
      }

      if (levelId === 'vip') {
          // Find VIP product
          const vipProduct = products.find(p => p.platform === 'vip');
          if (vipProduct) {
              navigate('/payment', { state: { product: vipProduct } });
          } else {
              navigate('/payment');
          }
      } else if (levelId === 'svip') {
          // Find SVIP product
          const svipProduct = products.find(p => p.platform === 'svip');
          
          if (currentLevel === 'vip' && upgradeInfo) {
              // Upgrade Flow
              if (svipProduct) {
                  navigate('/payment', { 
                      state: { 
                          product: {
                              ...svipProduct,
                              name: 'SVIP 至尊会员 (升级)' // Custom name for clarity
                          },
                          isUpgrade: true,
                          upgradeData: {
                              originalPrice: svipPrice,
                              residualValue: upgradeInfo.residualValue,
                              finalPrice: upgradeInfo.upgradePrice
                          }
                      } 
                  });
              }
          } else {
              // Normal Buy Flow
              if (svipProduct) {
                  navigate('/payment', { state: { product: svipProduct } });
              } else {
                  navigate('/payment');
              }
          }
      } else {
          navigate('/payment');
      }
  };

  const vipLevels = [
    {
      id: 'normal',
      name: '普通会员',
      icon: <LayoutGrid size={24} />,
      theme: 'gray',
      requirements: '注册即可',
      benefits: [
        { text: '全场商品原价充值', icon: <Check size={16} />, active: true },
        { text: '24小时内到账', icon: <Clock size={16} />, active: true },
        { text: '基础客服支持', icon: <Check size={16} />, active: true },
        { text: '充值失败全额赔付', icon: <Shield size={16} />, active: true },
        { text: '优先处理订单', icon: <Check size={16} />, active: false },
        { text: '专属代理大群', icon: <Award size={16} />, active: false },
      ].sort((a, b) => (b.active === a.active ? 0 : b.active ? 1 : -1)),
      discount: '无折扣',
      speed: '慢 (需排队)'
    },
    {
      id: 'vip',
      name: 'VIP 会员',
      icon: <Crown size={24} />,
      theme: 'amber',
      requirements: `累计消费 ≥ 2000 USDT 或 直接购买当前权益包`,
      benefits: [
        { text: '全场商品 9 折优惠', icon: <Zap size={16} />, active: true },
        { text: '1-3小时极速到账', icon: <Clock size={16} />, active: true },
        { text: '权益有效期：1年', icon: <Clock size={16} />, active: true },
        { text: '专属客服通道', icon: <Headphones size={16} />, active: true },
        { text: '优先处理订单', icon: <Rocket size={16} />, active: true },
        { text: '充值失败赔付1.5倍', icon: <Shield size={16} />, active: true },
        { text: '专属代理大群', icon: <Award size={16} />, active: false },
      ].sort((a, b) => (b.active === a.active ? 0 : b.active ? 1 : -1)),
      discount: '9折',
      speed: '快 (1-3小时)'
    },
    {
      id: 'svip',
      name: 'SVIP 至尊会员',
      icon: <Gem size={24} />,
      theme: 'purple',
      requirements: `累计消费 ≥ 5000 USDT 或 直接购买当前权益包`,
      benefits: [
        { text: '全场商品 8 折优惠', icon: <Zap size={16} />, active: true },
        { text: '秒到账 (优先队列)', icon: <Clock size={16} />, active: true },
        { text: '权益有效期：1年', icon: <Clock size={16} />, active: true },
        { text: '1对1 专属管家', icon: <HeartHandshake size={16} />, active: true },
        { text: '优先处理订单', icon: <Rocket size={16} />, active: true },
        { text: '充值失败赔付2倍', icon: <Shield size={16} />, active: true },
        { text: '专属代理大群', icon: <Users size={16} />, active: true },
      ].sort((a, b) => (b.active === a.active ? 0 : b.active ? 1 : -1)),
      discount: '8折',
      speed: '极速 (秒到账)'
    }
  ];

  return (
    <PageContainer className="text-[var(--glass-text-primary)] font-sans">
      <Navbar />
      
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-8 mt-20">
        
        {/* Header */}
        <div className="text-center mb-12 relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-500/10 rounded-full blur-[100px] -z-10"></div>
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-gray-800 to-black mb-4">
            会员特权中心
          </h1>
          <p className="text-gray-500 max-w-2xl mx-auto">
            升级您的会员等级，享受更低的折扣和更快的到账速度。
            <br/>
            累计消费或直接购买均可自动升级。
          </p>
        </div>

        {/* User Status */}
        {user && (
          <div className="bg-white rounded-3xl p-8 mb-16 max-w-4xl mx-auto shadow-[0_20px_40px_rgba(0,0,0,0.08)] relative overflow-hidden border border-gray-100">
             <div className="absolute top-0 right-0 p-32 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
             
             <div className="flex flex-col md:flex-row items-center justify-between relative z-10 gap-8">
                <div className="flex items-center space-x-6">
                   <div className="w-20 h-20 rounded-full p-1 bg-white border border-gray-100 shadow-lg flex items-center justify-center">
                      <img src={getAvatarUrl(user.avatar, user.username)} alt={user.username} className="w-full h-full rounded-full" />
                   </div>
                   <div>
                      <div className="flex items-center space-x-3 mb-2">
                        <h2 className="text-2xl font-bold text-gray-900">{user.username}</h2>
                        <VipBadge level={currentLevel} />
                      </div>
                      <p className="text-sm text-gray-500">
                        当前累计消费: <span className="text-blue-600 font-mono font-bold text-lg">{parseInt(displayTotal)} USDT</span>
                      </p>
                   </div>
                </div>

                <div className="flex space-x-3">
                   <button 
                     onClick={() => navigate('/payment', { state: { mode: 'vip_selection' } })}
                     className="px-8 py-3 rounded-xl bg-gray-900 text-white hover:bg-black transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 shadow-lg shadow-gray-200"
                   >
                     <Crown size={18} />
                     <span className="font-bold">立即升级</span>
                   </button>
                </div>
             </div>
             
             {/* Progress Bar */}
             <div className="mt-10 pt-8 border-t border-gray-100">
                {currentLevel === 'normal' ? (
                    <>
                        <div className="flex justify-between text-xs font-bold text-gray-400 mb-3 uppercase tracking-wider">
                           <span>普通会员 (0)</span>
                           <span>VIP (2000)</span>
                           <span>SVIP (5000)</span>
                        </div>
                        <div className="h-3 bg-gray-100 rounded-full overflow-hidden relative">
                           <div 
                             className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 via-amber-400 to-purple-500 transition-all duration-1000"
                             style={{ width: `${Math.min((displayTotal / 5000) * 100, 100)}%` }}
                           ></div>
                           {/* Markers */}
                           <div className="absolute top-0 left-[40%] h-full w-0.5 bg-white"></div>
                        </div>
                        <p className="text-sm text-gray-500 mt-4 text-center">
                           再消费 <span className="text-blue-600 font-bold">{parseInt(2000 - displayTotal)} USDT</span> 即可升级为 VIP
                        </p>
                    </>
                ) : (
                    <>
                        <div className="flex justify-between text-sm font-medium text-gray-500 mb-3">
                           <span>会员有效期剩余</span>
                           <span className={daysRemaining < 30 ? 'text-red-500 font-bold text-base' : 'text-green-500 font-bold text-base'}>{daysRemaining} 天</span>
                        </div>
                        <div className="h-3 bg-gray-100 rounded-full overflow-hidden relative">
                           <div 
                             className={`absolute top-0 left-0 h-full transition-all duration-1000 ${currentLevel === 'svip' ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'}`}
                             style={{ width: `${Math.min((daysRemaining / 365) * 100, 100)}%` }}
                           ></div>
                        </div>
                        <p className="text-sm text-gray-500 mt-4 text-center">
                           您的权益将于 {expiryDate?.toLocaleDateString()} 到期
                           {currentLevel === 'vip' && (
                               <span className="ml-2">
                                   (再消费 <span className="text-amber-500 font-bold">{parseInt(5000 - displayTotal)} USDT</span> 可升级 SVIP)
                               </span>
                           )}
                        </p>
                    </>
                )}
             </div>
          </div>
        )}

        {/* Levels Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {vipLevels.map((level) => {
            const isSelected = currentLevel === level.id;
            
            // Dynamic Styles based on theme and selection
            let cardStyles = "bg-white border-gray-100"; // Default unselected
            let titleColor = "text-gray-900";
            let iconBg = "bg-gray-100 text-gray-500";
            let buttonStyles = "bg-gray-50 text-gray-500 hover:bg-gray-100";
            let statValueColor = "text-gray-700";
            
            // Base theme colors (always applied to specific elements)
            if (level.theme === 'amber') {
                titleColor = "text-amber-500";
                iconBg = "bg-amber-50 text-amber-500";
                statValueColor = "text-amber-500";
                // Default button style for unselected amber card
                if (!isSelected) {
                    buttonStyles = "bg-amber-500 text-white hover:bg-amber-600 shadow-lg shadow-amber-500/30";
                }
            } else if (level.theme === 'purple') {
                titleColor = "text-purple-600";
                iconBg = "bg-purple-50 text-purple-600";
                statValueColor = "text-purple-600";
                // Default button style for unselected purple card
                if (!isSelected) {
                    buttonStyles = "bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-600/30";
                }
            } else {
                 // Normal card default button
                 if (!isSelected) {
                    buttonStyles = "bg-gray-900 text-white hover:bg-black hover:shadow-lg hover:shadow-gray-200";
                 }
            }

            if (isSelected) {
                if (level.theme === 'amber') {
                    cardStyles = "bg-gradient-to-b from-[#FFFBEB] to-white border-amber-400 shadow-2xl shadow-amber-500/10 ring-4 ring-amber-500/5 transform scale-[1.02] z-10";
                    buttonStyles = "bg-amber-100 text-amber-700 cursor-default";
                } else if (level.theme === 'purple') {
                    cardStyles = "bg-gradient-to-b from-[#F3E8FF] to-white border-purple-400 shadow-2xl shadow-purple-500/10 ring-4 ring-purple-500/5 transform scale-[1.02] z-10";
                    buttonStyles = "bg-purple-100 text-purple-700 cursor-default";
                } else {
                    cardStyles = "bg-white border-gray-300 shadow-xl ring-4 ring-gray-100 transform scale-[1.02] z-10";
                    buttonStyles = "bg-gray-100 text-gray-800 cursor-default";
                }
            } else {
                // Hover styles for unselected
                cardStyles += " hover:-translate-y-2 hover:shadow-xl hover:border-gray-200";
            }

            return (
            <div 
              key={level.id}
              className={`relative rounded-[2rem] border p-8 transition-all duration-300 flex flex-col ${cardStyles}`}
            >
              {isSelected && (
                <div className={`absolute top-0 right-8 px-4 py-1.5 text-xs font-bold rounded-b-xl shadow-sm text-white
                    ${level.theme === 'purple' ? 'bg-purple-500' : level.theme === 'amber' ? 'bg-amber-500' : 'bg-gray-800'}
                `}>
                  当前等级
                </div>
              )}
              
              <div className="flex-1 flex flex-col">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-sm transition-colors ${iconBg}`}>
                  {level.icon}
                </div>
                
                <h3 className={`text-2xl font-black mb-3 ${titleColor}`}>{level.name}</h3>
                <p className="text-sm text-gray-500 mb-8 min-h-[40px] leading-relaxed">{level.requirements}</p>
                
                <div className="space-y-5 mb-10">
                  <div className="flex justify-between items-center py-3 border-b border-dashed border-gray-100">
                    <span className="text-gray-400 text-sm font-medium">充值折扣</span>
                    <span className={`font-bold text-lg ${statValueColor}`}>{level.discount}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-dashed border-gray-100">
                    <span className="text-gray-400 text-sm font-medium">权益有效期</span>
                    <span className={`font-bold text-lg ${statValueColor}`}>{level.id === 'normal' ? '永久有效' : '1年'}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-dashed border-gray-100">
                    <span className="text-gray-400 text-sm font-medium">到账速度</span>
                    <span className={`font-bold text-lg ${statValueColor}`}>{level.speed}</span>
                  </div>
                </div>

                <div className="space-y-4 flex-1">
                  {level.benefits.map((benefit, index) => {
                      if (benefit.text.includes('权益有效期')) return null;
                      return (
                    <div 
                      key={index} 
                      className="flex items-center space-x-3.5 text-sm"
                    >
                      <div className={`shrink-0 ${benefit.active ? (isSelected ? titleColor : (level.theme === 'amber' ? 'text-amber-500' : level.theme === 'purple' ? 'text-purple-600' : 'text-gray-800')) : 'text-gray-300'}`}>
                        {benefit.icon}
                      </div>
                      <span className={`${benefit.active ? (isSelected ? 'text-gray-800 font-medium' : 'text-gray-600') : 'text-gray-300 line-through'}`}>
                          {benefit.text}
                      </span>
                    </div>
                  )})}
                </div>
              </div>

              {/* Card Footer Action */}
              <div className="mt-10">
                 <button 
                   onClick={() => handleUpgradeClick(level.id)}
                   className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center space-x-2 ${buttonStyles}
                     ${!isSelected && !(currentLevel === 'svip' && level.id === 'vip') ? 'hover:-translate-y-1' : ''}
                   `}
                   disabled={currentLevel === level.id || (currentLevel === 'svip' && level.id === 'vip')}
                 >
                   {currentLevel === 'vip' && level.id === 'svip' && upgradeInfo ? (
                       <div className="flex flex-col items-center leading-none">
                           <span className="flex items-center text-sm">
                               <ArrowUpRight size={16} className="mr-1" /> 
                               升级仅需 {upgradeInfo.upgradePrice} USDT
                           </span>
                           <span className="text-[10px] opacity-70 mt-1 font-normal">
                               已抵扣 {upgradeInfo.residualValue} USDT
                           </span>
                       </div>
                   ) : (
                       <>
                           <span>
                             {!user 
                                ? (level.id === 'normal' ? '注册即可体验' : '登录后升级') 
                                : currentLevel === level.id 
                                    ? '当前权益'
                                    : level.id === 'vip' 
                                        ? (currentLevel === 'svip' ? '已拥有更高权益' : `${vipPrice} USDT 购买权益`)
                                        : level.id === 'svip' 
                                            ? `${svipPrice} USDT 购买权益` 
                                            : '已拥有更高权益'
                             }
                           </span>
                           {currentLevel !== level.id && !(currentLevel === 'svip' && level.id === 'vip') && <ChevronRight size={16} />}
                       </>
                   )}
                 </button>
              </div>
            </div>
          )})}
        </div>

      </div>
      <Footer />
    </PageContainer>
  );
};

export default VipPage;