import React, { useState, useEffect } from 'react';
import '../styles/glass.css';
import { 
  Menu, X, Globe, User, LogOut, LogIn, 
  Home, ShoppingBag, BookOpen, Info, Headphones, Shield, 
  ChevronRight, Sparkles, Crown, Briefcase
} from 'lucide-react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { useUI } from '../context/UIContext';
import { showContactModal } from '../utils/contact';
import { getAvatarUrl } from '../utils/adminUtils';

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { adminPath, footerConfig, contactConfig } = useConfig();
  const { showAlert } = useUI();
  const isHome = location.pathname === '/';

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const handleContactClick = (e) => {
    e.preventDefault();
    showContactModal(showAlert, contactConfig);
  };

  const navLinks = [
    { name: '首页', href: '/', icon: Home },
    { name: '会员权益', href: '/vip', icon: Crown }, // Added VIP link
    { name: '全部产品', href: '/#products', icon: ShoppingBag },
    { name: '充值教程', href: '/#tutorial', icon: BookOpen },
    { name: '关于我们', href: '/about', icon: Info },
    { name: '联系客服', href: '#', icon: Headphones, onClick: handleContactClick },
  ];

  return (
    <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${scrolled || !isHome ? 'glass rounded-none border-b border-[var(--glass-border-inner)]' : 'bg-transparent border-transparent'}`}>
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-8 h-16 flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2 z-50 group">
          <div className="text-xl md:text-2xl font-bold flex items-center tracking-tighter relative">
            <div className="absolute -inset-1 bg-[var(--glass-accent)]/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--glass-accent)] to-blue-600 relative z-10">{footerConfig?.brandName1 || "StarLink"}</span>
            <span className="text-[var(--glass-text-primary)] ml-1 relative z-10">{footerConfig?.brandName2 || "Pay"}</span>
            <span className="hidden sm:inline-flex ml-3 items-center space-x-1 text-[var(--glass-accent)] text-xs md:text-sm font-medium border border-[var(--glass-accent)]/30 px-2 py-0.5 rounded-full bg-[var(--glass-accent)]/10 backdrop-blur-sm">
              <Sparkles size={10} className="text-[var(--glass-accent)]" />
              <span>星链充值</span>
            </span>
          </div>
        </Link>
        
        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center space-x-8 text-[15px] font-medium text-[var(--glass-text-secondary)]">
          {navLinks.map((link) => (
            link.href.includes('#') ? (
              <a 
                key={link.name}
                href={link.href} 
                className="hover:text-[var(--glass-accent)] transition-colors relative group py-2 flex items-center space-x-1"
                onClick={link.onClick}
              >
                <span>{link.name}</span>
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--glass-accent)] transition-all duration-300 group-hover:w-full opacity-0 group-hover:opacity-100 shadow-[0_0_10px_rgba(var(--glass-accent),0.5)]"></span>
              </a>
            ) : (
              <Link 
                key={link.name}
                to={link.href} 
                className="hover:text-[var(--glass-accent)] transition-colors relative group py-2 flex items-center space-x-1"
              >
                <span>{link.name}</span>
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[var(--glass-accent)] transition-all duration-300 group-hover:w-full opacity-0 group-hover:opacity-100 shadow-[0_0_10px_rgba(var(--glass-accent),0.5)]"></span>
              </Link>
            )
          ))}
        </div>

        {/* Right Side Actions - Desktop */}
        <div className="hidden lg:flex items-center space-x-6">
          <div className="flex items-center space-x-1 cursor-pointer hover:text-[var(--glass-accent)] text-[var(--glass-text-secondary)] transition-colors group">
            <Globe size={18} className="group-hover:rotate-180 transition-transform duration-500" />
            <span className="text-[15px]">中文</span>
          </div>
          
          <div className="flex items-center space-x-3">
            {user ? (
              <div className="flex items-center space-x-4">
                <Link to="/dashboard" className="glass-btn px-3 py-1.5 rounded-full hover:scale-105 active:scale-95 group">
                    {user.avatar ? (
                      <img src={getAvatarUrl(user.avatar, user.username)} alt="avatar" className="w-5 h-5 rounded-full" />
                    ) : (
                      <User size={16} />
                    )}
                    <span className="font-medium text-[15px] max-w-[100px] truncate">{user.username}</span>
                  </Link>
                {user.role === 'admin' && (
                  <Link to={`/${adminPath}`} target="_blank" className="glass-btn px-3 py-1.5 rounded-full hover:shadow-[0_0_10px_rgba(var(--glass-accent),0.2)] transition-all hover:scale-105 active:scale-95">
                    <Shield size={16} />
                    <span className="font-medium text-[15px]">后台管理</span>
                  </Link>
                )}
                {user.role === 'agent' && (
                  <Link to={`/agent/${user.referralCode}`} target="_blank" className="glass-btn px-3 py-1.5 rounded-full hover:shadow-[0_0_10px_rgba(168,85,247,0.2)] transition-all hover:scale-105 active:scale-95">
                    <Shield size={16} />
                    <span className="font-medium text-[15px]">代理后台</span>
                  </Link>
                )}
                <button 
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="flex items-center space-x-1 text-[var(--glass-text-secondary)] hover:text-red-400 transition-colors"
                >
                  <LogOut size={18} />
                  <span className="text-[15px]">退出</span>
                </button>
              </div>
            ) : (
              <>
                <Link to="/login" className="flex items-center space-x-1 px-4 py-2 text-[15px] font-medium text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-all hover:bg-white/5 rounded-lg border border-transparent hover:border-[var(--glass-border-inner)] hover:scale-105 active:scale-95">
                  <User size={18} />
                  <span>登录</span>
                </Link>
                <Link to="/register" className="glass-btn glass-btn-primary px-6 py-2.5 rounded-full transition-all hover:scale-105 active:scale-95">
                  <span className="relative flex items-center justify-center space-x-1 text-white text-[14px] font-semibold">
                    <span>免费注册</span>
                    <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile Menu Toggle */}
        <div className="lg:hidden flex items-center z-50">
          <button 
            onClick={toggleMenu}
            className={`p-2 rounded-lg transition-all duration-300 ${isMenuOpen ? 'text-[var(--glass-accent)] bg-[var(--glass-accent)]/10' : 'text-[var(--glass-text-primary)] hover:text-[var(--glass-accent)]'}`}
          >
            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Overlay to close menu when clicking outside */}
      {isMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-transparent lg:hidden"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      {/* Mobile Menu Dropdown - Compact Popover */}
      <div 
        className={`absolute top-16 right-4 w-64 lg:hidden z-50 transition-all duration-300 ease-out origin-top-right transform ${
          isMenuOpen 
            ? 'opacity-100 scale-100 translate-y-0 visible' 
            : 'opacity-0 scale-95 -translate-y-2 invisible pointer-events-none'
        }`}
      >
        <div className="glass rounded-2xl overflow-hidden">
          <div className="flex flex-col p-2 space-y-1">
            
            {/* Navigation Links */}
            {navLinks.map((link) => {
              const Icon = link.icon;
              return link.href.includes('#') ? (
                <a 
                  key={link.name}
                  href={link.href} 
                  className="flex items-center px-3 py-2.5 rounded-xl text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-white/5 active:bg-white/10 transition-colors group"
                  onClick={(e) => {
                      if (link.onClick) link.onClick(e);
                      setIsMenuOpen(false);
                  }}
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--glass-text-primary)]/5 text-[var(--glass-text-secondary)] group-hover:text-[var(--glass-accent)] group-hover:scale-110 transition-all mr-3 border border-[var(--glass-border-inner)]">
                    <Icon size={16} />
                  </div>
                  <span className="font-medium text-[15px]">{link.name}</span>
                </a>
              ) : (
                <Link 
                  key={link.name}
                  to={link.href} 
                  className="flex items-center px-3 py-2.5 rounded-xl text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-white/5 active:bg-white/10 transition-colors group"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--glass-text-primary)]/5 text-[var(--glass-text-secondary)] group-hover:text-[var(--glass-accent)] group-hover:scale-110 transition-all mr-3 border border-[var(--glass-border-inner)]">
                    <Icon size={16} />
                  </div>
                  <span className="font-medium text-[15px]">{link.name}</span>
                </Link>
              );
            })}

            {/* Divider */}
            <div className="h-px bg-[var(--glass-border-inner)] my-1 mx-2"></div>
            
            {/* Auth Buttons */}
            {user ? (
              <div className="flex flex-col space-y-2 p-1">
                <div className="flex items-center justify-between p-2 rounded-xl bg-[var(--glass-accent)]/10 border border-[var(--glass-accent)]/20">
                  <Link 
                    to="/dashboard"
                    onClick={() => setIsMenuOpen(false)}
                    className="flex items-center space-x-2 overflow-hidden flex-1"
                  >
                    <div className="w-8 h-8 rounded-full bg-[var(--glass-accent)]/20 flex items-center justify-center text-[var(--glass-accent)] shrink-0 overflow-hidden">
                      {user.avatar ? (
                        <img src={getAvatarUrl(user.avatar, user.username)} alt="avatar" className="w-full h-full object-cover" />
                      ) : (
                        <User size={16} />
                      )}
                    </div>
                    <span className="text-[15px] font-bold text-[var(--glass-text-primary)] truncate">{user.username}</span>
                  </Link>
                  <button 
                    onClick={() => {
                      logout();
                      setIsMenuOpen(false);
                      navigate('/');
                    }}
                    className="p-1.5 text-[var(--glass-text-secondary)] hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors shrink-0"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
                {user.role === 'admin' && (
                  <Link 
                    to={`/${adminPath}`} 
                    target="_blank"
                    onClick={() => setIsMenuOpen(false)} 
                    className="flex items-center justify-center space-x-2 py-3 glass-btn rounded-full text-[15px] font-semibold hover:scale-105 active:scale-95"
                  >
                    <Shield size={16} />
                    <span>后台管理</span>
                  </Link>
                )}
                {user.role === 'agent' && (
                  <Link 
                    to={`/agent/${user.referralCode}`} 
                    target="_blank"
                    onClick={() => setIsMenuOpen(false)} 
                    className="flex items-center justify-center space-x-2 py-3 glass-btn rounded-full text-[15px] font-semibold hover:scale-105 active:scale-95"
                  >
                    <Shield size={16} />
                    <span>代理后台</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-col space-y-2 p-1">
                <Link 
                  to="/login"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-center w-full py-2.5 rounded-full text-[15px] font-semibold text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-white/5 transition-all hover:scale-105 active:scale-95"
                >
                  <span>登录</span>
                </Link>
                <Link 
                  to="/register"
                  onClick={() => setIsMenuOpen(false)}
                  className="glass-btn glass-btn-primary flex items-center justify-center w-full py-2.5 rounded-full text-[15px] font-semibold transition-all hover:scale-105 active:scale-95"
                >
                  <span>立即注册</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;