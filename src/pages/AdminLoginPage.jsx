import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import { useConfig } from '../context/ConfigContext';
import { useAuth } from '../context/AuthContext';
import { User, Lock as LockIcon, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
import PageContainer from '../components/PageContainer';
import '../styles/ios-theme.css';

const AdminLoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { adminLogin, admin } = useAdminAuth();
  const { user: frontendUser } = useAuth();
  const { adminPath } = useConfig();
  const navigate = useNavigate();

  // Redirect if already logged in as admin
  useEffect(() => {
      if (admin) {
          navigate(`/${adminPath}`, { replace: true });
      }
  }, [admin, adminPath, navigate]);

  // Removed problematic auto-sync logic that caused infinite reload loop
  // Users must login explicitly as admin


  if (admin) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            setLoading(true);
            await adminLogin(username, password, rememberMe);
            // Login successful, redirect handled by AdminAuthContext or component
            navigate(`/${adminPath}`, { replace: true });
        } catch (err) {
            console.error("Login failed:", err);
            setError(err.message || '登录失败，请重试');
        } finally {
            setLoading(false);
        }
    };

  return (
    <PageContainer className="min-h-screen bg-[var(--ios-bg-gradient)] flex items-center justify-center p-4 relative overflow-hidden transition-colors duration-300">
      {/* Background Elements - Subtle for Glassmorphism */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[60%] h-[60%] bg-blue-500/10 rounded-full blur-[120px] animate-pulse-slow"></div>
        <div className="absolute bottom-[10%] right-[10%] w-[40%] h-[40%] bg-blue-400/10 rounded-full blur-[100px] animate-pulse-slow delay-1000"></div>
        <div className="absolute top-[40%] left-[60%] w-[20%] h-[20%] bg-purple-400/10 rounded-full blur-[80px]"></div>
      </div>

      <div className="w-full max-w-md ios-glass-card p-8 relative z-10">
        <div className="text-center mb-8">
          <Link to="/" className="inline-block mb-4 group">
            <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-blue-500 to-purple-600 drop-shadow-sm group-hover:scale-105 transition-transform duration-300">
              StarLink Admin
            </h1>
          </Link>
          <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] tracking-wide">后台管理</h2>
          <p className="text-[var(--ios-text-secondary)] text-base mt-2 font-light">请登录管理员账号</p>
        </div>

        {error && (
          <div className="bg-[var(--ios-danger)]/10 border border-[var(--ios-danger)]/20 rounded-xl p-4 mb-6 flex items-start space-x-3 animate-fade-in">
            <AlertCircle size={20} className="text-[var(--ios-danger)] shrink-0 mt-0.5" />
            <span className="text-[var(--ios-danger)] text-sm font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="group">
            <label className="block text-[var(--ios-text-secondary)] text-sm font-bold uppercase tracking-wider mb-2 ml-1">管理员账号</label>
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
                placeholder="请输入管理员账号"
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

          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-[var(--glass-text-secondary)] cursor-pointer hover:text-[var(--glass-text-primary)] transition-colors">
              <div className="relative">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <div className="w-5 h-5 border-2 border-[var(--glass-border-outer)] rounded bg-[var(--glass-bg)] peer-checked:bg-blue-500 peer-checked:border-blue-500 transition-all"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 peer-checked:opacity-100 transition-opacity">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                </div>
              </div>
              <span className="text-sm font-medium">记住我 (30天免登录)</span>
            </label>
            <a href="#" className="text-sm font-medium text-blue-500 hover:text-blue-400 transition-colors">
              忘记密码?
            </a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`ios-btn ios-btn-primary w-full py-4 text-lg
              ${loading ? 'opacity-70 cursor-wait' : ''}`}
          >
            <span className="tracking-wide">{loading ? '登录中...' : '登录后台'}</span>
            {!loading && <ArrowRight size={20} />}
          </button>
        </form>

        <div className="mt-8 text-center text-base text-[var(--ios-text-secondary)]">
          <Link to="/" className="text-[var(--ios-accent)] hover:text-blue-600 font-bold hover:underline transition-colors">
            ← 返回商城首页
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};

export default AdminLoginPage;
