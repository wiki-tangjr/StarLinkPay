import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import PageContainer from '../components/PageContainer';
import { useConfig } from '../context/ConfigContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useUI } from '../context/UIContext';
import { showContactModal } from '../utils/contact';
import { 
  ShieldCheck, 
  Zap, 
  CreditCard, 
  Star, 
  Truck, 
  Clock, 
  CheckCircle,
  Share2,
  Heart,
  Minus,
  Plus,
  ChevronRight,
  ChevronDown,
  ShoppingBag,
  X,
  Wallet,
  Gavel,
  BadgeCheck,
  HeartHandshake,
  Headphones
} from 'lucide-react';
import '../styles/glass.css';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { products, categories, tags, contactConfig } = useConfig();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { toast, showAlert } = useUI();
  
  const [category, setCategory] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null); // The specific spec (e.g. 980 coins)
  const [availableProducts, setAvailableProducts] = useState([]); // All specs in this category
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const [activeTab, setActiveTab] = useState('desc');
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const getCategoryStyle = (cid) => {
    const index = typeof cid === 'number' ? cid : 0;
    const colors = ['bg-black', 'bg-orange-500', 'bg-yellow-500', 'bg-orange-600', 'bg-pink-500', 'bg-blue-400', 'bg-yellow-400', 'bg-blue-600', 'bg-black', 'bg-teal-500'];
    return {
      color: colors[index % colors.length],
    };
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    // 1. Find the Category by ID
    const catId = parseInt(id);
    const currentCategory = categories.find(c => c.id === catId);
    
    if (currentCategory) {
        setCategory(currentCategory);

        // 2. Find all products in this category (only visible ones)
        const specs = products
            .filter(p => p.categoryId === catId && p.isVisible !== false)
            .sort((a, b) => a.usdtPrice - b.usdtPrice);
        setAvailableProducts(specs);

        // 3. Set default selected product
        if (specs.length > 0) {
            // Check if a specific product was passed in state (e.g. from "Buy Now" elsewhere)
            const passedProduct = location.state?.product;
            const targetSpec = passedProduct ? specs.find(p => p.id === passedProduct.id) : null;
            
            if (targetSpec) {
                setSelectedProduct(targetSpec);
            } else {
                setSelectedProduct(specs[0]);
            }
        }
    }
  }, [id, categories, products]);

  const handleQuantityChange = (delta) => {
    setQuantity(prev => Math.max(1, prev + delta));
  };

  const handleSpecSelect = (spec) => {
      setSelectedProduct(spec);
      setQuantity(1);
  };

  const handleBuyNow = () => {
    if (!selectedProduct) return;
    
    if (!user) {
         toast.warning('请先登录');
         const targetLocation = {
             pathname: '/payment',
             state: { product: selectedProduct, quantity, category, displayImage: displayImages[0] }
         };
         navigate('/login', { state: { from: targetLocation } });
         return;
     }

    // Go to payment page with pre-selected product
    navigate('/payment', { state: { product: selectedProduct, quantity, category, displayImage: displayImages[0] } });
  };

  const handleAddToCart = () => {
    if (!user) {
        toast.warning('请先登录');
        navigate('/login');
        return;
    }
    if (!selectedProduct) return;

    // Add to cart with category info for display
    const item = {
        ...selectedProduct,
        categoryName: category.name,
        categoryIcon: category.icon,
        displayImage: displayImages[0],
        quantity: quantity
    };
    
    addToCart(item);
    toast.success('已加入购物车');
  };

  // Logic to determine images to display
  // Priority: Category Carousel Images > Category Icon > Product Icon
  const displayImages = React.useMemo(() => {
      if (!category) return []; // Guard clause

      const images = [];

      // 1. Category Carousel Images (New Priority)
      if (category.images && category.images.length > 0) {
          images.push(...category.images);
      }

      // 2. Fallback: Category Icon
      if (images.length === 0 && category.icon) {
          images.push(category.icon);
      }
      
      // 3. Fallback: Product Icon
      if (images.length === 0 && selectedProduct?.iconUrl) {
          images.push(selectedProduct.iconUrl);
      }

      return images;
  }, [selectedProduct, category]);

  // Reset active image when product changes, but maybe we want to keep it at 0 (Category Icon) initially?
  // Let's reset to 0 to show the "default" category icon first.
  useEffect(() => {
      setActiveImage(0);
  }, [selectedProduct]);

  const [isZoomed, setIsZoomed] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  useEffect(() => {
      if (user && category) {
          const favorites = JSON.parse(localStorage.getItem(`user_favorites_${user.id}`) || '[]');
          setIsFavorited(favorites.includes(category.id));
      }
  }, [user, category]);

  const toggleFavorite = (e) => {
      e.stopPropagation();
      if (!user) {
          toast.warning('请先登录');
          navigate('/login');
          return;
      }
      if (!category) return;

      const favorites = JSON.parse(localStorage.getItem(`user_favorites_${user.id}`) || '[]');
      let newFavorites;
      if (favorites.includes(category.id)) {
          newFavorites = favorites.filter(id => id !== category.id);
          setIsFavorited(false);
      } else {
          newFavorites = [...favorites, category.id];
          setIsFavorited(true);
      }
      localStorage.setItem(`user_favorites_${user.id}`, JSON.stringify(newFavorites));
  };

  // Auto-rotate carousel
  useEffect(() => {
    if (displayImages.length <= 1 || isHovering || isZoomed) return;

    const interval = setInterval(() => {
        setActiveImage((prev) => (prev + 1) % displayImages.length);
    }, 3000); // 3 seconds

    return () => clearInterval(interval);
  }, [displayImages.length, isHovering, isZoomed]);

  const handleImageClick = () => {
      setIsZoomed(true);
  };

  const closeZoom = (e) => {
      e.stopPropagation();
      setIsZoomed(false);
  };

  if (!category) {
    return (
        <PageContainer className="font-sans text-gray-200 bg-black flex flex-col">
            <Navbar />
            <div className="flex-grow flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
            <Footer />
        </PageContainer>
    );
  }

  const categoryStyle = getCategoryStyle(category.id);

  const handleNextImage = (e) => {
      e.stopPropagation();
      setActiveImage((prev) => (prev + 1) % displayImages.length);
  };

  const handlePrevImage = (e) => {
      e.stopPropagation();
      setActiveImage((prev) => (prev - 1 + displayImages.length) % displayImages.length);
  };

  return (
    <PageContainer className="font-sans text-[var(--glass-text-primary)] flex flex-col">
      <Navbar />

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-12 pt-24">
        {/* Breadcrumb */}
        <nav className="text-sm text-[var(--glass-text-secondary)] mb-6 flex items-center space-x-2">
            <span className="hover:text-[var(--glass-accent)] cursor-pointer" onClick={() => navigate('/')}>首页</span>
            <ChevronRight size={14} />
            <span className="text-[var(--glass-text-primary)] truncate">{category.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Images (9:16 Mobile Ratio) */}
          <div className="lg:col-span-4 space-y-4">
            <div 
                className="glass relative aspect-[9/16] w-full max-w-sm mx-auto overflow-hidden group flex items-center justify-center"
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
            >
              
              {displayImages.length > 0 ? (
                  <>
                    {/* Blurred Background Layer for Fit */}
                    <div 
                        className="absolute inset-0 bg-cover bg-center blur-2xl opacity-50 scale-125 transition-all duration-700"
                        style={{ backgroundImage: `url(${displayImages[activeImage]})` }}
                    />
                    
                    {/* Foreground Image (Contained) */}
                    <img 
                        src={displayImages[activeImage]} 
                        alt={category.name} 
                        className="relative w-full h-full object-contain z-10 transition-all duration-500 cursor-zoom-in"
                        onClick={handleImageClick}
                    />

                    {/* Zoom Modal - Portalled to body for true fullscreen */}
                    {isZoomed && createPortal(
                        <div 
                            className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in duration-200"
                            onClick={closeZoom}
                        >
                            <div 
                                className="relative bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-[400px] h-[800px] max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-300 overflow-hidden"
                                onClick={(e) => e.stopPropagation()} // Prevent closing when clicking content
                            >
                                {/* Header */}
                                <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-black/20 shrink-0">
                                    <h3 className="text-white font-medium">{category.name}</h3>
                                    <button 
                                        onClick={closeZoom}
                                        className="p-2 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                {/* Image Container */}
                                <div className="flex-1 overflow-hidden p-0 flex items-center justify-center bg-black">
                                     <img 
                                        src={displayImages[activeImage]} 
                                        alt={category.name} 
                                        className="w-full h-full object-contain"
                                    />
                                </div>

                                {/* Footer / Controls */}
                                {displayImages.length > 1 && (
                                    <div className="p-4 border-t border-gray-800 bg-black/20 flex justify-center space-x-4 shrink-0">
                                         <button 
                                            onClick={handlePrevImage}
                                            className="p-2 rounded-full bg-white/10 hover:bg-blue-500 hover:text-black transition-colors"
                                        >
                                            <ChevronRight size={20} className="rotate-180" />
                                        </button>
                                        <span className="text-gray-400 self-center text-sm">
                                            {activeImage + 1} / {displayImages.length}
                                        </span>
                                        <button 
                                            onClick={handleNextImage}
                                            className="p-2 rounded-full bg-white/10 hover:bg-blue-500 hover:text-black transition-colors"
                                        >
                                            <ChevronRight size={20} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>,
                        document.body
                    )}

                    {/* Carousel Controls */}
                    {displayImages.length > 1 && (
                        <>
                            <button 
                                onClick={handlePrevImage}
                                className="absolute left-2 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/40 text-white hover:bg-blue-500 hover:text-black backdrop-blur-md transition-all opacity-0 group-hover:opacity-100"
                            >
                                <ChevronRight size={24} className="rotate-180" />
                            </button>
                            <button 
                                onClick={handleNextImage}
                                className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/40 text-white hover:bg-blue-500 hover:text-black backdrop-blur-md transition-all opacity-0 group-hover:opacity-100"
                            >
                                <ChevronRight size={24} />
                            </button>
                            
                            {/* Indicators */}
                            <div className="absolute bottom-4 left-0 w-full flex justify-center space-x-2 z-20">
                                {displayImages.map((_, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setActiveImage(idx)}
                                        className={`w-2 h-2 rounded-full transition-all ${
                                            idx === activeImage ? 'bg-blue-400 w-4' : 'bg-white/30 hover:bg-white/60'
                                        }`}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                  </>
              ) : (
                  // Fallback for Emoji Icon or No Image
                  <div className={`w-full h-full ${categoryStyle.color} flex items-center justify-center text-8xl`}>
                      {category.icon || '📦'}
                  </div>
              )}
              
              <div className="absolute top-4 right-4 flex flex-col space-y-2 z-20">
                 <button 
                    onClick={toggleFavorite}
                    className={`p-2 backdrop-blur-md rounded-full transition-colors ${isFavorited ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-black/40 text-white hover:bg-blue-500 hover:text-black'}`}
                 >
                    <Heart size={20} fill={isFavorited ? "currentColor" : "none"} />
                 </button>
              </div>
            </div>
          </div>

          {/* Right Column: Product Details */}
          <div className="lg:col-span-8 space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-[var(--glass-text-primary)] mb-2">{category.name}</h1>
              <div className="flex items-center space-x-4 text-sm text-[var(--glass-text-secondary)]">
                <div className="flex items-center text-[var(--glass-warning)]">
                  <Star size={16} fill="currentColor" />
                  <span className="ml-1 font-medium text-[var(--glass-text-primary)]">{category.rating || 4.9}</span>
                </div>
                <span>|</span>
                <span>已售 {category.soldCount || '10w+'}</span>
              </div>
            </div>

            {/* Price Section - Shows Selected Product Price */}
            <div className="glass p-6">
                {selectedProduct ? (
                    <>
                        <div className="flex items-baseline space-x-2">
                            <span className="text-sm text-[var(--glass-text-secondary)]">价格</span>
                            <span className="text-3xl font-bold text-[var(--glass-accent)]">{selectedProduct.usdtPrice} USDT</span>
                            <span className="text-lg text-[var(--glass-text-secondary)] line-through opacity-70">{selectedProduct.originalPrice} USDT</span>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-4">
                            <div className="flex items-center space-x-2 text-[var(--glass-success)] text-sm">
                                <Gavel size={16} />
                                <span>保司法保冻结</span>
                            </div>
                            <div className="flex items-center space-x-2 text-[var(--glass-accent)] text-sm">
                                <ShieldCheck size={16} />
                                <span>安全支付</span>
                            </div>
                            <div className="flex items-center space-x-2 text-[var(--glass-warning)] text-sm">
                                <Wallet size={16} />
                                <span>充值失败赔付</span>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="text-[var(--glass-text-secondary)]">请选择充值规格</div>
                )}
            </div>

            {/* Specs Selection (Products in Category) */}
            <div className="space-y-3">
                <label className="text-sm font-medium text-[var(--glass-text-secondary)]">选择充值规格</label>
                {availableProducts.length > 0 ? (
                    <div className="flex flex-wrap gap-3">
                        {availableProducts.map(p => {
                            const productTag = p.tag ? tags.find(t => t.name === p.tag) : null;
                            
                            return (
                            <button
                                key={p.id}
                                onClick={() => handleSpecSelect(p)}
                                className={`relative px-4 py-3 rounded-xl border text-sm font-medium transition-all flex flex-col items-center min-w-[100px] ${
                                    selectedProduct?.id === p.id
                                    ? 'border-[var(--glass-accent)] bg-[var(--glass-accent)]/10 text-[var(--glass-accent)] shadow-[0_0_15px_rgba(0,122,255,0.3)]' 
                                    : 'glass border-transparent text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:border-[var(--glass-border-inner)]'
                                }`}
                            >
                                {productTag && (
                                    <span className={`absolute -top-2 -right-2 text-[10px] px-1.5 py-0.5 rounded-full text-white bg-gradient-to-r ${productTag.color} shadow-sm z-10`}>
                                        {p.tag}
                                    </span>
                                )}
                                <span className="font-bold">{p.name}</span>
                                <span className="text-xs mt-1 opacity-80">{p.usdtPrice} USDT</span>
                            </button>
                        )})}
                    </div>
                ) : (
                    <div className="glass p-4 rounded-lg text-[var(--glass-text-secondary)] text-sm">
                        暂无上架商品
                    </div>
                )}
            </div>

            {/* Quantity */}
            <div className="space-y-3">
                <label className="text-sm font-medium text-[var(--glass-text-secondary)]">数量</label>
                <div className="flex items-center space-x-4">
                    <div className="flex items-center glass rounded-lg border border-[var(--glass-border-outer)]">
                        <button 
                            onClick={() => handleQuantityChange(-1)}
                            className="p-2 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] disabled:opacity-50"
                            disabled={quantity <= 1}
                        >
                            <Minus size={16} />
                        </button>
                        <span className="w-12 text-center font-medium text-[var(--glass-text-primary)]">{quantity}</span>
                        <button 
                            onClick={() => handleQuantityChange(1)}
                            className="p-2 text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]"
                        >
                            <Plus size={16} />
                        </button>
                    </div>
                    <span className="text-sm text-[var(--glass-text-secondary)]">
                        总计: <span className="text-[var(--glass-accent)] font-bold">{selectedProduct ? (selectedProduct.usdtPrice * quantity).toFixed(2) : '0.00'} USDT</span>
                    </span>
                </div>
            </div>

            {/* Actions */}
            <div className="pt-6 flex flex-row gap-3">
                <button
                    onClick={handleBuyNow}
                    disabled={!selectedProduct}
                    className={`flex-1 h-10 px-4 rounded-full font-semibold text-sm shadow-md shadow-blue-500/20 inline-flex items-center justify-center gap-1.5 transition-all ${
                        selectedProduct
                        ? 'glass-btn-primary hover:scale-[1.02] active:scale-[0.98]'
                        : 'glass opacity-50 cursor-not-allowed text-[var(--glass-text-secondary)]'
                    }`}
                >
                    <CreditCard size={15} />
                    <span>极速充值</span>
                </button>
                <button
                    onClick={handleAddToCart}
                    className="flex-1 h-10 px-4 text-sm rounded-full font-semibold border-2 border-blue-500 text-blue-500 bg-transparent hover:bg-blue-500/10 transition-all inline-flex items-center justify-center gap-1.5"
                >
                    <ShoppingBag size={15} />
                    <span>加入购物车</span>
                </button>
            </div>

            {/* VIP Promo Alert */}
            {(!user || user.vipLevel !== 'svip') && (
            <div className="mt-4 p-4 rounded-xl glass border border-[var(--glass-warning)]/30 flex items-start gap-3">
                 <div className="p-2 bg-[var(--glass-warning)]/10 rounded-lg shrink-0">
                     <Star className="text-[var(--glass-warning)]" size={20} fill="currentColor" />
                 </div>
                 <div>
                     <h4 className="font-bold text-[var(--glass-warning)] text-sm">会员专享优惠</h4>
                     <p className="text-xs text-[var(--glass-text-secondary)] mt-1">
                         {(!user || user.vipLevel === 'normal') && (
                             <>
                                 升级 <span className="text-[var(--glass-warning)] font-bold cursor-pointer hover:underline" onClick={() => navigate('/vip')}>VIP会员</span> 享9折，
                                 <span className="text-purple-400 font-bold cursor-pointer hover:underline" onClick={() => navigate('/vip')}>SVIP至尊会员</span> 享8折优惠！
                                 {selectedProduct && (
                                     <>
                                        预计最高可省 <span className="text-[var(--glass-accent)] font-bold">{(selectedProduct.usdtPrice * 0.2).toFixed(2)} USDT</span>
                                     </>
                                 )}
                             </>
                         )}
                         {user && user.vipLevel === 'vip' && (
                             <>
                                 升级 <span className="text-purple-400 font-bold cursor-pointer hover:underline" onClick={() => navigate('/vip')}>SVIP至尊会员</span> 享8折优惠！
                                 {selectedProduct && (
                                     <>
                                        预计再省 <span className="text-[var(--glass-accent)] font-bold">{(selectedProduct.usdtPrice * 0.1).toFixed(2)} USDT</span>
                                     </>
                                 )}
                             </>
                         )}
                     </p>
                 </div>
            </div>
            )}

            {/* Trust Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[var(--glass-border-outer)]">
                <div className="flex flex-col items-center text-center space-y-1">
                    <ShieldCheck className="text-[var(--glass-success)]" size={24} />
                    <span className="text-xs text-[var(--glass-text-secondary)]">安全支付</span>
                </div>
                <div className="flex flex-col items-center text-center space-y-1">
                    <BadgeCheck className="text-[var(--glass-warning)]" size={24} />
                    <span className="text-xs text-[var(--glass-text-secondary)]">官方货源</span>
                </div>
                 <div className="flex flex-col items-center text-center space-y-1">
                    <HeartHandshake className="text-[var(--glass-accent)]" size={24} />
                    <span className="text-xs text-[var(--glass-text-secondary)]">售后无忧</span>
                </div>
                 <div className="flex flex-col items-center text-center space-y-1">
                    <Headphones className="text-purple-500" size={24} />
                    <span className="text-xs text-[var(--glass-text-secondary)]">24小时客服</span>
                </div>
            </div>
          </div>
        </div>

        {/* Detailed Info Tabs */}
        <div className="mt-16">
            <div className="border-b border-[var(--glass-border-outer)] mb-8">
                <div className="flex space-x-8">
                    <button 
                        onClick={() => setActiveTab('desc')}
                        className={`pb-4 border-b-2 font-medium transition-colors ${activeTab === 'desc' ? 'border-[var(--glass-accent)] text-[var(--glass-accent)]' : 'border-transparent text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]'}`}
                    >
                        商品详情
                    </button>
                    <button 
                         onClick={() => setActiveTab('specs')}
                        className={`pb-4 border-b-2 font-medium transition-colors ${activeTab === 'specs' ? 'border-[var(--glass-accent)] text-[var(--glass-accent)]' : 'border-transparent text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]'}`}
                    >
                        注意事项
                    </button>
                </div>
            </div>

            <div className="prose prose-invert max-w-none text-[var(--glass-text-secondary)]">
                {activeTab === 'desc' && (
                <div className="space-y-8">
                    <div className="glass p-8">
                        <div dangerouslySetInnerHTML={{ __html: category.productDetails }} />
                    </div>

                    {/* Collapsible FAQ Section */}
                    <div className="glass overflow-hidden">
                        <div className="p-6 border-b border-[var(--glass-border-inner)]">
                             <h3 className="text-xl font-bold text-[var(--glass-text-primary)]">充值教程与常见问题</h3>
                        </div>
                        
                        <div className="divide-y divide-[var(--glass-border-inner)]">
                            {/* FAQ Item 1 */}
                            <div>
                                <button 
                                    onClick={() => toggleFaq(1)}
                                    className="w-full flex items-center justify-between p-6 hover:bg-white/5 transition-colors text-left"
                                >
                                    <span className="font-bold text-[var(--glass-accent)]">如何充值？</span>
                                    <ChevronDown size={20} className={`text-[var(--glass-text-secondary)] transition-transform duration-300 ${openFaq === 1 ? 'rotate-180' : ''}`} />
                                </button>
                                <div className={`overflow-hidden transition-all duration-300 ${openFaq === 1 ? 'max-h-96' : 'max-h-0'}`}>
                                    <div className="px-6 pb-6 pt-2 text-sm text-[var(--glass-text-secondary)] leading-relaxed bg-white/5">
                                        <ol className="list-decimal pl-5 space-y-2">
                                            <li>选择对应的充值规格。</li>
                                            <li>点击“立即购买”，进入支付页面。</li>
                                            <li>输入您的账号 ID（请务必核对正确）。</li>
                                            <li>使用 USDT 扫码支付，等待链上确认。</li>
                                            <li>确认后系统自动发货，请在 App 内查收到账情况。</li>
                                        </ol>
                                    </div>
                                </div>
                            </div>

                            {/* FAQ Item 2 */}
                            <div>
                                <button 
                                    onClick={() => toggleFaq(2)}
                                    className="w-full flex items-center justify-between p-6 hover:bg-white/5 transition-colors text-left"
                                >
                                    <span className="font-bold text-purple-400">如何购买 USDT？</span>
                                    <ChevronDown size={20} className={`text-[var(--glass-text-secondary)] transition-transform duration-300 ${openFaq === 2 ? 'rotate-180' : ''}`} />
                                </button>
                                <div className={`overflow-hidden transition-all duration-300 ${openFaq === 2 ? 'max-h-96' : 'max-h-0'}`}>
                                    <div className="px-6 pb-6 pt-2 text-sm text-[var(--glass-text-secondary)] leading-relaxed bg-white/5">
                                        <ol className="list-decimal pl-5 space-y-2">
                                            <li>下载 欧易(OKX) 或 币安(Binance) App。</li>
                                            <li>注册并完成实名认证。</li>
                                            <li>在 C2C 交易区购买 USDT（支持微信/支付宝）。</li>
                                            <li>购买成功后，选择“提币”至本平台提供的地址。</li>
                                            <li>注意选择 <span className="text-[var(--glass-danger)] font-bold">TRC20</span> 网络，手续费低且速度快。</li>
                                        </ol>
                                    </div>
                                </div>
                            </div>

                             {/* FAQ Item 3 */}
                             <div>
                                <button 
                                    onClick={() => toggleFaq(3)}
                                    className="w-full flex items-center justify-between p-6 hover:bg-white/5 transition-colors text-left"
                                >
                                    <span className="font-bold text-[var(--glass-text-primary)]">充值多久到账？</span>
                                    <ChevronDown size={20} className={`text-[var(--glass-text-secondary)] transition-transform duration-300 ${openFaq === 3 ? 'rotate-180' : ''}`} />
                                </button>
                                <div className={`overflow-hidden transition-all duration-300 ${openFaq === 3 ? 'max-h-96' : 'max-h-0'}`}>
                                    <div className="px-6 pb-6 pt-2 text-sm text-[var(--glass-text-secondary)] leading-relaxed bg-white/5">
                                        <p>正常情况下，支付后 1-5 分钟内即可到账。如果超过 30 分钟未到账，请联系我们的 
                                        <a 
                                            href="#" 
                                            onClick={(e) => {
                                                e.preventDefault();
                                                showContactModal(showAlert, contactConfig);
                                            }}
                                            className="text-[var(--glass-accent)] hover:underline ml-1"
                                        >
                                            24 小时在线客服
                                        </a> 进行查询。</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                )}
                
                {activeTab === 'specs' && (
                    <div className="glass p-8">
                        {category.productNotes ? (
                            <div dangerouslySetInnerHTML={{ __html: category.productNotes }} />
                        ) : (
                             <div className="text-[var(--glass-text-secondary)] opacity-60 italic">暂无注意事项</div>
                        )}
                    </div>
                )}
            </div>
        </div>

      </main>

      <Footer />
    </PageContainer>
  );
};

export default ProductDetailPage;
