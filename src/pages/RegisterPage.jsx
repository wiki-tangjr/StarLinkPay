import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';
import { User, Lock as LockIcon, ArrowRight, AlertCircle, Check, Ticket } from 'lucide-react';
import PageContainer from '../components/PageContainer';
import '../styles/ios-theme.css';

const RegisterPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { registerConfig } = useConfig();
  const navigate = useNavigate();
  const location = useLocation();

  // Parse invitation code from URL
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const code = searchParams.get('ref');
    if (code) {
      setInvitationCode(code);
    }
  }, [location.search]);

  // Ensure config is loaded and defaults are handled
  const isInvitationRequired = registerConfig?.invitationCodeRequired === true;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }

    if (isInvitationRequired && !invitationCode.trim()) {
      setError('请输入邀请码');
      return;
    }

    setLoading(true);

    try {
      await register(username, password, invitationCode);
      navigate('/dashboard'); // Redirect to dashboard after register
    } catch (err) {
      setError(err.message);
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
              StarLink Pay
            </h1>
          </Link>
          <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] tracking-wide">创建账户</h2>
          <p className="text-[var(--ios-text-secondary)] text-base mt-2 font-light">注册以开启您的数字资产之旅</p>
        </div>

        {error && (
          <div className="bg-[var(--ios-danger)]/10 border border-[var(--ios-danger)]/20 rounded-xl p-4 mb-6 flex items-start space-x-3 animate-fade-in">
            <AlertCircle size={20} className="text-[var(--ios-danger)] shrink-0 mt-0.5" />
            <span className="text-[var(--ios-danger)] text-sm font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="group">
            <label className="block text-[var(--ios-text-secondary)] text-sm font-bold uppercase tracking-wider mb-2 ml-1">用户名</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ios-text-secondary)] group-focus-within:text-[var(--ios-accent)] transition-colors">
                <User size={20} />
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="ios-input !pl-14"
                placeholder="设置您的用户名"
                required
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
              />
            </div>
            <p className="text-xs text-[var(--ios-text-secondary)] mt-1.5 ml-1 opacity-80">
              * 2-15位字符，支持中文、字母、数字组合
            </p>
          </div>

          <div className="group">
            <label className="block text-[var(--ios-text-secondary)] text-sm font-bold uppercase tracking-wider mb-2 ml-1">密码</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ios-text-secondary)] group-focus-within:text-[var(--ios-accent)] transition-colors">
                <LockIcon size={20} />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="ios-input !pl-14"
                placeholder="设置您的密码"
                required
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
              />
            </div>
            <p className="text-xs text-[var(--ios-text-secondary)] mt-1.5 ml-1 opacity-80">
              * 8位以上，必须包含数字和字母
            </p>
          </div>

          <div className="group">
            <label className="block text-[var(--ios-text-secondary)] text-sm font-bold uppercase tracking-wider mb-2 ml-1">确认密码</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ios-text-secondary)] group-focus-within:text-[var(--ios-accent)] transition-colors">
                <Check size={20} />
              </div>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="ios-input !pl-14"
                placeholder="再次输入密码"
                required
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
              />
            </div>
          </div>

          <div className="group">
            <label className="block text-[var(--ios-text-secondary)] text-sm font-bold uppercase tracking-wider mb-2 ml-1">
              邀请码 
              <span className={`ml-2 text-xs px-1.5 py-0.5 rounded ${isInvitationRequired ? 'ios-badge-danger' : 'ios-badge-success'}`}>
                {isInvitationRequired ? '必填' : '选填'}
              </span>
            </label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ios-text-secondary)] group-focus-within:text-[var(--ios-accent)] transition-colors">
                <Ticket size={20} />
              </div>
              <input
                type="text"
                value={invitationCode}
                onChange={(e) => setInvitationCode(e.target.value)}
                className={`ios-input !pl-14 ${invitationCode && new URLSearchParams(location.search).get('ref') === invitationCode ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''}`}
                placeholder={isInvitationRequired ? "请输入邀请码" : "如有邀请码请在此输入"}
                required={isInvitationRequired}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                readOnly={!!new URLSearchParams(location.search).get('ref')}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`ios-btn ios-btn-primary w-full py-4 text-lg
              ${loading ? 'opacity-70 cursor-wait' : ''}`}
          >
            <span className="tracking-wide">{loading ? '正在注册...' : '立即注册'}</span>
            {!loading && <ArrowRight size={20} />}
          </button>
        </form>

        <div className="mt-8 text-center text-base text-[var(--ios-text-secondary)]">
          已有账户？{' '}
          <Link to="/login" className="text-[var(--ios-accent)] hover:text-blue-600 font-bold hover:underline transition-colors">
            立即登录
          </Link>
        </div>
      </div>
    </PageContainer>
  );
};

export default RegisterPage;
