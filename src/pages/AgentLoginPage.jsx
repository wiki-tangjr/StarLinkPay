import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { useUI } from '../context/UIContext';
import { showContactModal } from '../utils/contact';
import { User, Lock as LockIcon, ArrowRight, AlertCircle, Eye, EyeOff, Briefcase } from 'lucide-react';
import PageContainer from '../components/PageContainer';
import '../styles/ios-theme.css';

const AgentLoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const { contactConfig } = useConfig();
  const { showAlert } = useUI();
  const navigate = useNavigate();
  const location = useLocation();

  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Auto-redirect if already logged in as agent
  useEffect(() => {
    if (user && (user.role === 'agent' || user.role === 'admin')) {
        const referralCode = user.referralCode;
        if (referralCode) {
            navigate(`/agent/${referralCode}`, { replace: true });
        }
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(username, password, rememberMe);
      
      // Strict Role Check for Agent Login Page
      if (user.role === 'agent' || user.role === 'admin') {
        const referralCode = user.referralCode;
        navigate(`/agent/${referralCode}`, { replace: true });
      } else {
        // If normal user tries to login here, show error or redirect to normal dashboard
        // But for better UX on "Agent Login", we might want to restrict
        setError('该账号不是代理商账号，无权访问代理后台');
        // Optionally logout immediately if we want to enforce "only agent login"
        // But login() already sets the user. 
        // Let's just redirect them to user dashboard if they are valid users but not agents?
        // Or strictly show error. Showing error is better for "Agent Login" portal.
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer className="min-h-screen bg-[var(--ios-bg-gradient)] flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
      {/* Background Elements - Different color scheme for Agent */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[60%] h-[60%] bg-indigo-500/10 rounded-full blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[10%] right-[10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[100px] animate-pulse-slow delay-1000"></div>
        <div className="absolute top-[40%] left-[60%] w-[20%] h-[20%] bg-purple-500/10 rounded-full blur-[80px]"></div>
      </div>

      <div className="w-full max-w-md ios-glass-card p-8 relative z-10">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block mb-4 group">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-blue-500 to-purple-600 drop-shadow-sm group-hover:scale-105 transition-transform duration-300">
              StarLink Agent
            </h1>
          </Link>
          <div className="flex items-center justify-center gap-2 text-[var(--ios-text-primary)]">
            <Briefcase size={24} className="text-indigo-500" />
            <h2 className="text-2xl font-bold tracking-wide">代理后台登录</h2>
          </div>
          <p className="text-[var(--ios-text-secondary)] text-base mt-2 font-light">登录代理商账户查看收益与数据</p>
        </div>

        {error && (
          <div className="bg-[var(--ios-danger)]/10 border border-[var(--ios-danger)]/20 rounded-xl p-4 mb-6 flex items-start space-x-3 animate-fade-in">
            <AlertCircle size={20} className="text-[var(--ios-danger)] shrink-0 mt-0.5" />
            <span className="text-[var(--ios-danger)] text-sm font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="group">
            <label className="block text-[var(--ios-text-secondary)] text-sm font-bold uppercase tracking-wider mb-2 ml-1">代理账号</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ios-text-secondary)] group-focus-within:text-[var(--ios-accent)] transition-colors">
                <User size={20} />
              </div>
              <input
                type="text"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="ios-input !pl-14"
                placeholder="请输入代理用户名"
                required
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
              />
            </div>
          </div>

          <div className="group">
            <label className="block text-[var(--ios-text-secondary)] text-sm font-bold uppercase tracking-wider mb-2 ml-1">密码</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ios-text-secondary)] group-focus-within:text-[var(--ios-accent)] transition-colors">
                <LockIcon size={20} />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="ios-input !pl-14 !pr-12"
                placeholder="请输入密码"
                required
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--ios-text-secondary)] hover:text-[var(--ios-accent)] transition-colors focus:outline-none"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
             <label className="flex items-center space-x-2 text-[var(--ios-text-secondary)] cursor-pointer hover:text-[var(--ios-text-primary)] transition-colors">
                <div className="relative">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <div className="w-5 h-5 border-2 border-gray-300 rounded bg-white/50 peer-checked:bg-blue-500 peer-checked:border-blue-500 transition-all"></div>
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 transition-opacity">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </div>
                </div>
                <span className="text-sm font-medium">记住我 (30天免登录)</span>
             </label>
             <button 
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="text-sm text-[var(--ios-text-secondary)] hover:text-[var(--ios-accent)] transition-colors"
             >
                忘记密码?
             </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`ios-btn ios-btn-primary w-full py-4 text-lg bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700
              ${loading ? 'opacity-70 cursor-wait' : ''}`}
          >
            <span className="tracking-wide">{loading ? '验证身份中...' : '进入代理后台'}</span>
            {!loading && <ArrowRight size={20} />}
          </button>
        </form>

        <div className="mt-8 text-center text-base text-[var(--ios-text-secondary)]">
          <Link to="/" className="text-[var(--ios-accent)] hover:text-blue-600 font-bold hover:underline transition-colors">
            ← 返回首页
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm animate-fade-in"
            onClick={() => setShowForgotPassword(false)}
        >
          <div 
            className="ios-glass-card p-6 max-w-sm w-full relative animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-[var(--ios-text-primary)] mb-4">找回密码</h3>
            <p className="text-[var(--ios-text-secondary)] mb-6 text-sm leading-relaxed">
              请联系管理员或上级代理重置您的代理后台密码。
            </p>
            <div className="flex flex-col gap-3">
              <a 
                href="#"
                onClick={(e) => {
                    e.preventDefault();
                    showContactModal(showAlert, contactConfig);
                }}
                className="ios-btn ios-btn-primary w-full justify-center"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 11.944 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
                联系客服
              </a>
              <button 
                onClick={() => setShowForgotPassword(false)}
                className="ios-btn w-full justify-center text-[var(--ios-text-secondary)] hover:text-[var(--ios-text-primary)]"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
};

export default AgentLoginPage;
