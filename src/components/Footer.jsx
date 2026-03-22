import React from 'react';
import '../styles/glass.css';
import { Github, Twitter, Facebook, Instagram } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';

const Footer = () => {
  const { footerConfig } = useConfig();

  return (
    <footer className="bg-transparent text-[var(--glass-text-secondary)] py-12 md:py-16 border-t border-[var(--glass-border-inner)]">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="flex flex-col lg:flex-row justify-between items-center lg:items-start mb-12">
          
          <div className="mb-8 lg:mb-0 text-center lg:text-left">
            <div className="text-2xl font-black text-[var(--glass-text-primary)] flex items-center justify-center lg:justify-start mb-4">
               <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--glass-accent)] to-blue-600">{footerConfig.brandName1}</span>
               <span className="text-[var(--glass-text-primary)] ml-1">{footerConfig.brandName2}</span>
            </div>
            <p className="text-sm max-w-xs mx-auto lg:mx-0 leading-relaxed">
              {footerConfig.description}
            </p>
          </div>

          <div className="flex flex-wrap justify-center lg:justify-end gap-6 md:gap-8 text-sm font-medium mb-8 lg:mb-0">
            <a href="#" className="hover:text-[var(--glass-accent)] transition-colors">首页</a>
            <a href="#products" className="hover:text-[var(--glass-accent)] transition-colors">产品中心</a>
            <a href="#tutorial" className="hover:text-[var(--glass-accent)] transition-colors">充值教程</a>
            <a href="#faq" className="hover:text-[var(--glass-accent)] transition-colors">常见问题</a>
            <a href="/about" className="hover:text-[var(--glass-accent)] transition-colors">关于我们</a>
          </div>

          <div className="flex space-x-6">
            <a href="#" className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors hover:scale-110 transform duration-200"><Twitter size={20} /></a>
            <a href="#" className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors hover:scale-110 transform duration-200"><Facebook size={20} /></a>
            <a href="#" className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors hover:scale-110 transform duration-200"><Instagram size={20} /></a>
            <a href="#" className="text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors hover:scale-110 transform duration-200"><Github size={20} /></a>
          </div>
        </div>

        <div className="border-t border-[var(--glass-border-inner)] pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-[var(--glass-text-secondary)]">
          <p className="mb-4 md:mb-0">{footerConfig.copyright}</p>
          <div className="flex space-x-6">
            <a href="#" className="hover:text-[var(--glass-text-primary)] transition-colors">隐私政策</a>
            <a href="#" className="hover:text-[var(--glass-text-primary)] transition-colors">服务条款</a>
            <a href="#" className="hover:text-[var(--glass-text-primary)] transition-colors">Cookie设置</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
