import React, { useEffect, useState } from 'react';
import { ArrowRight, Zap, Shield, Clock, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useFeed } from '../context/FeedContext';
import { useConfig } from '../context/ConfigContext';
import PlatformIcon from './PlatformIcon';
import '../styles/glass.css';

const Banner = () => {
  const { transactions } = useFeed();
  const { products, bannerConfig: rawBannerConfig, categories } = useConfig();
  const navigate = useNavigate();
  const [participantCount, setParticipantCount] = useState(1203492);
  const [avatars, setAvatars] = useState([]);

  // Provide default values if bannerConfig is empty
  const bannerConfig = {
    tag: "2026 限时大促进行中",
    title1: "全平台直播充值",
    title2: "安全 · 极速 · 低价",
    description: "支持抖音、快手、B站等主流平台。USDT支付安全无忧，24小时自动发货，百万用户的信赖之选。",
    cardTitle: "限时特惠",
    cardDate: "1月1日 - 12月31日",
    cardTag: "HOT",
    ...rawBannerConfig
  };

  // 查找抖音和快手产品
  const douyinProduct = products.find(p => p.platform === 'douyin' || p.name.includes('抖音')) || products[0];
  const kuaishouProduct = products.find(p => p.platform === 'kuaishou' || p.name.includes('快手')) || products[1];

  const renderProductIcon = (product, defaultPlatformName) => {
    if (!product) return null;
    const category = categories.find(c => c.id === product.categoryId);
    
    if (category && category.icon && (category.icon.startsWith('http') || category.icon.startsWith('/') || category.icon.startsWith('data:'))) {
      return <img src={category.icon} alt={category.name} className="w-10 h-10 rounded-lg object-cover" />;
    }
    
    return <PlatformIcon name={category ? category.name : defaultPlatformName} color="w-10 h-10" />;
  };

  const handleSelectProduct = (product) => {
    // Navigate to the category page, passing the specific product to pre-select it
    if (product && product.categoryId) {
      navigate(`/product/${product.categoryId}`, { state: { product } });
    } else {
      console.error("Product or categoryId missing", product);
    }
  };

  // 初始化头像
  useEffect(() => {
    // 初始生成4个随机头像
    const initialAvatars = Array.from({ length: 4 }).map((_, i) => 
        `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}&backgroundColor=b6e3f4,c0aede,d1d4f9`
    );
    setAvatars(initialAvatars);
  }, []);

  // 监听 transactions 变化，每当有新交易时更新
  useEffect(() => {
    if (transactions && Array.isArray(transactions) && transactions.length > 0) {
        // 人数 + 1
        setParticipantCount(prev => prev + 1);
        
        // 更新头像列表，取最新的交易用户头像
        // 逻辑：将最新交易的头像加到最前面，移除最后一个，保持4个
        const latestTx = transactions[0];
        if (latestTx && latestTx.avatar) {
            setAvatars(prev => {
                // 避免重复添加相同的（虽然 transaction 变化了，但防止极短时间内重复）
                if (prev[0] === latestTx.avatar) return prev;
                return [latestTx.avatar, ...prev.slice(0, 3)];
            });
        }
    }
  }, [transactions]);

  const cardRef = React.useRef(null);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (e) => {
    // Disable on mobile check (simple width check)
    if (window.innerWidth < 1024) return; 

    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Calculate rotation (max 2 degrees) - subtle effect
    const rotateX = ((y - centerY) / centerY) * -2;
    const rotateY = ((x - centerX) / centerX) * 2;

    setRotate({ x: rotateX, y: rotateY });
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setRotate({ x: 0, y: 0 });
  };

  return (
    <div className="relative w-full min-h-[600px] lg:h-[700px] flex items-center justify-center overflow-hidden pt-20 pb-12 lg:pt-0 lg:pb-0">
      {/* Background Effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 left-1/4 w-64 h-64 lg:w-96 lg:h-96 bg-blue-600/20 rounded-full blur-[80px] lg:blur-[120px]"></div>
        <div className="absolute bottom-0 right-1/4 w-64 h-64 lg:w-96 lg:h-96 bg-blue-500/20 rounded-full blur-[80px] lg:blur-[120px]"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
      </div>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10 flex flex-col lg:flex-row items-center justify-between">
        
        {/* Left Content */}
        <div className="w-full lg:w-1/2 text-center lg:text-left mb-12 lg:mb-0">
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-bold mb-6 tracking-wide uppercase shadow-lg shadow-blue-500/30 animate-fade-in-up">
            <span className="w-2 h-2 rounded-full bg-white mr-2 animate-pulse"></span>
            {bannerConfig.tag}
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-black text-[var(--glass-text-primary)] leading-tight mb-6 tracking-tight animate-fade-in-up delay-100">
            {bannerConfig.title1} <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-500">{bannerConfig.title2}</span>
          </h1>
          
          <p className="text-[var(--glass-text-secondary)] text-base sm:text-lg lg:text-xl mb-8 max-w-lg mx-auto lg:mx-0 leading-relaxed animate-fade-in-up delay-200">
            {bannerConfig.description}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-4 justify-center lg:justify-start animate-fade-in-up delay-300">
            <a href="#products" className="glass-btn px-6 py-2.5 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 w-full sm:w-auto">
              <Zap size={18} />
              <span className="font-medium">立即充值</span>
            </a>
            <a href="#tutorial" className="glass-btn px-6 py-2.5 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95 flex items-center justify-center space-x-2 w-full sm:w-auto">
              <BookOpen size={18} />
              <span className="font-medium">查看教程</span>
            </a>
          </div>

          <div className="mt-10 flex flex-wrap justify-center lg:justify-start gap-4 sm:gap-8 text-[var(--glass-text-secondary)] text-sm animate-fade-in-up delay-400">
            <div className="flex items-center">
              <Shield size={16} className="text-blue-400 mr-2" /> 安全保障
            </div>
            <div className="flex items-center">
              <Zap size={16} className="text-blue-400 mr-2" /> 极速到账
            </div>
            <div className="flex items-center">
              <Clock size={16} className="text-blue-400 mr-2" /> 24h客服
            </div>
          </div>
        </div>

        {/* Right Content - Floating Card */}
        <div className="w-full lg:w-1/2 flex justify-center lg:justify-end relative perspective-1000 animate-fade-in-up delay-500">
          <div 
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
                transform: `perspective(1000px) rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
                transition: isHovering ? 'none' : 'transform 0.5s ease-out'
            }}
            className="glass relative w-full max-w-sm lg:w-96 p-6 shadow-2xl hover:shadow-blue-500/20 group transform-gpu will-change-transform"
          >
            {/* Glow Effect */}
            <div className="absolute -top-10 -left-10 w-20 h-20 bg-yellow-400 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
            <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-500 rounded-full blur-3xl opacity-10 group-hover:opacity-30 transition-opacity"></div>
            
            <div className="flex justify-between items-start mb-6 relative z-10">
              <div>
                <h3 className="text-[var(--glass-text-primary)] font-bold text-xl">{bannerConfig.cardTitle}</h3>
                <p className="text-[var(--glass-text-secondary)] text-sm">{bannerConfig.cardDate}</p>
              </div>
              <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg shadow-orange-500/30 animate-pulse">
                {bannerConfig.cardTag || "HOT"}
              </div>
            </div>
            
            <div className="space-y-4 relative z-10">
              {douyinProduct && (
                <div 
                  className="bg-white/10 p-4 rounded-xl border border-[var(--glass-border-inner)] flex items-center justify-between hover:bg-white/20 transition-colors cursor-pointer group/item"
                  onClick={() => handleSelectProduct(douyinProduct)}
                >
                  <div className="flex items-center">
                    <div className="mr-3 shadow-lg group-hover/item:scale-110 transition-transform">
                      {renderProductIcon(douyinProduct, "抖音")}
                    </div>
                    <div>
                      <div className="text-[var(--glass-text-primary)] font-bold">{douyinProduct.amount} {douyinProduct.currency}</div>
                      <div className="text-[var(--glass-text-secondary)] text-xs line-through">原价 ${douyinProduct.originalPrice}</div>
                    </div>
                  </div>
                  <div className="text-2xl font-black text-blue-400">${douyinProduct.usdtPrice}</div>
                </div>
              )}

              {kuaishouProduct && (
                <div 
                  className="bg-white/10 p-4 rounded-xl border border-[var(--glass-border-inner)] flex items-center justify-between hover:bg-white/20 transition-colors cursor-pointer group/item"
                  onClick={() => handleSelectProduct(kuaishouProduct)}
                >
                  <div className="flex items-center">
                    <div className="mr-3 shadow-lg group-hover/item:scale-110 transition-transform">
                      {renderProductIcon(kuaishouProduct, "快手")}
                    </div>
                    <div>
                      <div className="text-[var(--glass-text-primary)] font-bold">{kuaishouProduct.amount} {kuaishouProduct.currency}</div>
                      <div className="text-[var(--glass-text-secondary)] text-xs line-through">原价 ${kuaishouProduct.originalPrice}</div>
                    </div>
                  </div>
                  <div className="text-2xl font-black text-blue-400">${kuaishouProduct.usdtPrice}</div>
                </div>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-[var(--glass-border-inner)] relative z-10">
              <div className="flex items-center justify-center space-x-2">
                 <div className="flex -space-x-2">
                    {avatars.map((avatar, i) => (
                       <div key={i} className="w-6 h-6 rounded-full bg-gray-700 border-2 border-white/20 flex items-center justify-center text-[8px] text-white overflow-hidden transition-all duration-500">
                          <img src={avatar} alt="user" className="w-full h-full object-cover" />
                       </div>
                    ))}
                 </div>
                 <p className="text-[var(--glass-text-secondary)] text-xs">已有 {participantCount.toLocaleString()} 人参与活动</p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Banner;
