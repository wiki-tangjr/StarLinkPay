import React from 'react';
import '../styles/glass.css';
import { ShoppingCart } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { useAuth } from '../context/AuthContext';

const ProductList = ({ onSelectProduct }) => {
  const { categories, products, tags } = useConfig();
  const { user } = useAuth();


  // 根据 id 简单的分配颜色
  const getCategoryStyle = (index) => {
    const colors = ['bg-black', 'bg-orange-500', 'bg-yellow-500', 'bg-orange-600', 'bg-pink-500', 'bg-blue-400', 'bg-yellow-400', 'bg-blue-600', 'bg-black', 'bg-teal-500'];
    return {
      color: colors[index % colors.length],
    };
  };

  const sortedCategories = categories.sort((a, b) => a.sortOrder - b.sortOrder);

  const renderCategoryCard = (category, index) => {
      const style = getCategoryStyle(category.id);

      // Find display product (only visible ones)
      const categoryProducts = products.filter(p => p.categoryId === category.id && p.isVisible !== false);
      const displayProduct = categoryProducts.find(p => p.isDisplayPrice) || categoryProducts.sort((a,b) => a.usdtPrice - b.usdtPrice)[0];
      
      // Use product price if available, otherwise fallback to category price
      const originalPrice = displayProduct ? displayProduct.originalPrice : category.originalPrice;
      const usdtPrice = displayProduct ? displayProduct.usdtPrice : category.usdtPrice;

      // Find Category Tag or use default style if not found in config but exists in category
      let categoryTag = category.tag ? tags.find(t => t.name === category.tag) : null;
      
      // Fallback if tag exists but config not found
      if (category.tag && !categoryTag) {
          categoryTag = { name: category.tag, color: 'from-blue-500 to-cyan-500' };
      }

      return (
        <div 
          key={category.id} 
          className={`glass group relative rounded-xl p-3 md:p-5 transition-all duration-300 overflow-hidden transform ${
              (() => {
                  const isVipCategory = category.name.includes('VIP') || category.name.includes('会员');
                  const isPurchased = user && isVipCategory && (
                      (category.name.includes('SVIP') && user.vipLevel === 'svip') ||
                      (category.name.includes('VIP') && (user.vipLevel === 'vip' || user.vipLevel === 'svip'))
                  );
                  return isPurchased ? 'opacity-80' : 'cursor-pointer hover:-translate-y-1 hover:scale-105';
              })()
          }`}
          onClick={() => {
              const isVipCategory = category.name.includes('VIP') || category.name.includes('会员');
              const isPurchased = user && isVipCategory && (
                  (category.name.includes('SVIP') && user.vipLevel === 'svip') ||
                  (category.name.includes('VIP') && (user.vipLevel === 'vip' || user.vipLevel === 'svip'))
              );
              if (!isPurchased) {
                  onSelectProduct(category);
              }
          }}
        >
           {/* Category Tag Badge */}
           {category.tag && category.tag.trim() !== '' && (
               <div className={`absolute top-0 right-0 px-3 py-1.5 rounded-bl-2xl text-[10px] md:text-xs font-bold text-white bg-gradient-to-r ${categoryTag?.color || 'from-blue-500 to-cyan-500'} shadow-lg z-30 tracking-wide`}>
                   {category.tag}
               </div>
           )}

           <div className="relative z-10 flex flex-col items-center text-center h-full justify-between">
             {/* Icon */}
             <div className="w-12 h-12 md:w-16 md:h-16 mb-2 md:mb-4 flex items-center justify-center shrink-0">
                 <div className={`w-full h-full ${style.color} rounded-xl flex items-center justify-center text-2xl md:text-4xl text-white shadow-lg overflow-hidden`}>
                  {(category.icon && (category.icon.startsWith('http') || category.icon.startsWith('/') || category.icon.startsWith('data:'))) ? (
                      <img src={category.icon} alt={category.name} className="w-full h-full object-cover" />
                  ) : category.icon ? (
                      <span className="text-2xl">{category.icon}</span>
                  ) : (
                      '📦'
                  )}
                </div>
             </div>
             
             {/* Title */}
             <h3 className="text-sm md:text-xl font-bold text-[var(--glass-text-primary)] mb-1 md:mb-2 h-8 md:h-10 flex items-center justify-center leading-tight px-1 md:px-2 line-clamp-2">{category.name}</h3>
             
             {/* Description */}
             <p className="text-xs md:text-sm text-[var(--glass-text-secondary)] mb-2 md:mb-4 h-8 md:h-10 overflow-hidden leading-snug px-1 md:px-2 opacity-80 line-clamp-2">{category.description || '点击查看详情'}</p>
             
             {/* Price */}
             <div className="w-full pt-2 flex flex-col items-center mt-auto">
               {(usdtPrice || originalPrice) && (
                   <div className="flex items-baseline space-x-1 md:space-x-2 mb-2 md:mb-4">
                      {originalPrice && (
                          <span className="text-[var(--glass-text-secondary)] text-[10px] md:text-xs line-through decoration-[var(--glass-text-secondary)]">${originalPrice}</span>
                      )}
                      {usdtPrice && (
                          <span className="text-lg md:text-2xl font-bold text-[var(--glass-text-primary)]">${usdtPrice}</span>
                      )}
                   </div>
               )}
               
               {/* Button */}
               {(() => {
                   const isVipCategory = category.name.includes('VIP') || category.name.includes('会员');
                   const isPurchased = user && isVipCategory && (
                       (category.name.includes('SVIP') && user.vipLevel === 'svip') ||
                       (category.name.includes('VIP') && (user.vipLevel === 'vip' || user.vipLevel === 'svip'))
                   );

                   return (
                       <button 
                           className={`glass-btn w-full justify-center transition-all duration-300 ${isPurchased ? 'opacity-50 cursor-not-allowed bg-gray-500/20' : 'group-hover:bg-[var(--glass-accent)] group-hover:text-white'}`}
                           disabled={isPurchased}
                       >
                           {isPurchased ? (
                               <>
                                   <span className="mr-1 md:mr-2">✓</span>
                                   已拥有
                               </>
                           ) : (
                               <>
                                   <ShoppingCart size={14} className="mr-1 md:mr-2 md:w-4 md:h-4" />
                                   立即购买
                               </>
                           )}
                       </button>
                   );
               })()}
             </div>
           </div>
        </div>
      );
  };

  return (
    <div className="bg-transparent py-16 md:py-24 relative overflow-hidden" id="products">
      {/* Background Elements */}
      <div className="absolute top-0 right-0 w-full h-px bg-gradient-to-r from-transparent via-[var(--glass-accent)]/20 to-transparent"></div>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 relative z-10">
        <div className="flex flex-col items-center mb-12 md:mb-16 text-center">
          <span className="text-[var(--glass-accent)] text-xs md:text-sm font-bold tracking-widest uppercase mb-2">OUR PRODUCTS</span>
          <div className="relative">
            <h2 className="text-3xl md:text-4xl font-black text-[var(--glass-text-primary)] mb-2">热门充值产品</h2>
            <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-12 h-1 bg-blue-600 rounded-full"></div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-6">
            {sortedCategories.map((category, index) => renderCategoryCard(category, index))}
        </div>
      </div>
    </div>
  );
};

export default ProductList;
