import React from 'react';
import '../styles/glass.css';

const Brands = () => {
  const brands = [
    { name: 'OKX', url: 'https://www.okx.com/' },
    { name: 'Coinbase', url: 'https://www.coinbase.com/' },
    { name: 'BINANCE', url: 'https://www.binance.com/' },
    { name: 'Gate.io', url: 'https://www.gate.io/' },
    { name: 'Huobi', url: 'https://www.htx.com/' },
    { name: 'PayPal', url: 'https://www.paypal.com/' },
    { name: 'BitPay', url: 'https://bitpay.com/' }
  ];

  return (
    <div className="glass py-12 md:py-16 rounded-none border-x-0 border-b-0">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 text-center">
        <h2 className="text-xs md:text-sm font-bold text-[var(--glass-text-secondary)] uppercase tracking-widest mb-8 md:mb-10">合作伙伴 & 支付方式</h2>
        <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16 opacity-50 hover:opacity-100 transition-opacity duration-500">
          {brands.map((brand, index) => (
            <a 
              key={index} 
              href={brand.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xl md:text-2xl font-black text-[var(--glass-text-primary)] cursor-pointer hover:text-blue-400 transition-colors transform hover:scale-105 duration-300 animate-fade-in-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {brand.name}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Brands;
