import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import './styles/glass.css'; // Import Global Glass Theme
import './styles/mobile.css'; // Import Mobile Optimization
import { ConfigProvider, useConfig } from './context/ConfigContext';
import { FeedProvider } from './context/FeedContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { CartProvider } from './context/CartContext';
import { UIProvider, useUI } from './context/UIContext';
import { showContactModal } from './utils/contact';
import { QueueProvider } from './context/QueueContext';
import Home from './pages/Home';
import AdminDashboard from './pages/AdminDashboard';
import AgentDashboard from './pages/AgentDashboard';
import LoginPage from './pages/LoginPage';
import AgentLoginPage from './pages/AgentLoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import RegisterPage from './pages/RegisterPage';
import UserDashboard from './pages/UserDashboard';
import VipPage from './pages/VipPage';
import ProductDetailPage from './pages/ProductDetailPage';
import PaymentPage from './pages/PaymentPage';
import AboutPage from './pages/AboutPage';
import TutorialsPage from './pages/TutorialsPage';
import TutorialDetailPage from './pages/TutorialDetailPage';
import { Lock as LockIcon, LogOut, Send, RefreshCw } from 'lucide-react';

import ErrorBoundary from './components/ErrorBoundary';
import useActivityTracker from './hooks/useActivityTracker';

const ActivityLogger = () => {
  useActivityTracker();
  return null;
};

const BannedScreen = () => {
    const { logout } = useAuth();
    const { contactConfig } = useConfig();
    const { showAlert } = useUI();

    return (
        <div className="fixed inset-0 z-[9999] bg-[#050505] flex flex-col items-center justify-center text-white p-4">
            <div className="w-24 h-24 rounded-full bg-red-500/10 flex items-center justify-center mb-6 animate-pulse">
                <LockIcon size={48} className="text-red-500" />
            </div>
            <h1 className="text-4xl font-black mb-2 tracking-tighter">账号已封禁</h1>
            <p className="text-gray-400 mb-8 text-center max-w-md">
                您的账号因违反平台相关规定（如：违规操作、异常交易等）已被管理员暂时或永久封禁。
            </p>
            <div className="flex flex-wrap justify-center gap-4">
                <button 
                    onClick={() => window.location.reload()} 
                    className="px-6 py-2.5 rounded-xl bg-white text-black hover:bg-gray-200 transition-colors font-bold flex items-center gap-2"
                >
                    <RefreshCw size={18} /> 刷新状态
                </button>
                <a 
                    href="#" 
                    onClick={(e) => {
                        e.preventDefault();
                        showContactModal(showAlert, contactConfig);
                    }}
                    className="px-6 py-2.5 rounded-xl bg-[#229ED9] text-white hover:bg-[#1E88BC] transition-colors font-bold flex items-center gap-2 shadow-[0_0_15px_rgba(34,158,217,0.3)]"
                >
                    <Send size={18} /> 联系客服
                </a>
                <button 
                    onClick={logout} 
                    className="px-6 py-2.5 rounded-xl bg-white text-black hover:bg-gray-200 transition-colors font-bold flex items-center gap-2"
                >
                    <LogOut size={18} /> 退出登录
                </button>
            </div>
            <p className="fixed bottom-8 text-xs text-gray-600 font-mono">USER_BANNED_INTERCEPTOR_V1</p>
        </div>
    );
};

const AdminProtectedRoute = ({ children }) => {
  const { admin, loading } = useAdminAuth();
  const { adminPath } = useConfig();
  const location = useLocation();

  if (loading) {
    return <div className="flex items-center justify-center h-screen bg-black text-white">Loading...</div>;
  }

  if (!admin) {
    return <Navigate to={`/${adminPath}/login`} state={{ from: location }} replace />;
  }

  return children;
};

const AgentProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const { agentId } = useParams();

  if (loading) {
      return <div className="min-h-screen flex items-center justify-center bg-[#050505]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div></div>;
  }

  if (!user) {
    return <Navigate to="/agent/login" state={{ from: location }} replace />;
  }

  if (user.role !== 'agent' && user.role !== 'admin') {
      return <Navigate to="/agent/login" replace />; // Also redirect to agent login if role is wrong
  }

  // Ensure agent can only access their own dashboard
  if (user.role === 'agent' && agentId && user.referralCode !== agentId) {
      return <Navigate to={`/agent/${user.referralCode}`} replace />;
  }

  return children;
};

const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#050505] text-white">
      <h1 className="text-6xl font-bold mb-4">404</h1>
      <p className="text-xl text-gray-400 mb-8">Page Not Found</p>
      <a href="/" className="px-6 py-3 bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors">
        Go Home
      </a>
    </div>
  );
};

const AppRoutes = () => {
  const { adminPath, basicConfig, isAdminPathLoaded } = useConfig();
  const { user } = useAuth();
  
  // 移除旧的 DOM 操作逻辑
  // React.useEffect(() => { ... });

  // Show loading screen until admin path is loaded
  if (!isAdminPathLoaded) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-[#050505]">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
      );
  }

  if (user && user.status === 'banned') {
      return <BannedScreen />;
  }
  
  return (
    <>
      <Helmet>
        <title>{basicConfig?.siteTitle || 'StarLink Pay'}</title>
        <link rel="icon" type="image/png" href={basicConfig?.favicon || '/favicon.ico'} />
        <link rel="apple-touch-icon" href={basicConfig?.favicon || '/favicon.ico'} />
        {/* 防止缓存问题 */}
        {basicConfig?.favicon && <link rel="shortcut icon" href={basicConfig.favicon} />}
      </Helmet>
      <ActivityLogger />
      <Routes>
        <Route path="/" element={<Home />} />
      <Route path={`/${adminPath}/login`} element={<AdminLoginPage />} />
      <Route path={`/${adminPath}/*`} element={
          <AdminProtectedRoute>
              <AdminDashboard />
          </AdminProtectedRoute>
      } />
      {/* 如果 adminPath 不是 'admin'，则将 /admin 重定向到首页或 404，这里简单重定向到首页以隐藏 */}
      {adminPath !== 'admin' && <Route path="/admin" element={<Navigate to="/" replace />} />}
      
      <Route path="/agent/:agentId" element={
          <AgentProtectedRoute>
              <AgentDashboard />
          </AgentProtectedRoute>
      } />
      <Route path="/agent/login" element={<AgentLoginPage />} />
      <Route path="/agent" element={<Navigate to="/agent/login" replace />} />
      <Route path="/recharge" element={<Navigate to="/dashboard" state={{ tab: 'recharge' }} replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<UserDashboard />} />
      <Route path="/vip" element={<VipPage />} />
      <Route path="/product/:id" element={<ProductDetailPage />} />
      <Route path="/product-detail" element={<ProductDetailPage />} />
      <Route path="/payment" element={<PaymentPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/tutorials" element={<TutorialsPage />} />
      <Route path="/tutorial/:id" element={<TutorialDetailPage />} />
      
      {/* 404 Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </>
  );
};

function App() {
  console.log("App rendering");
  return (
    <ErrorBoundary>
      <HelmetProvider>
        <ConfigProvider>
          <FeedProvider>
          <AuthProvider>
            <AdminAuthProvider>
              <QueueProvider>
              <UIProvider>
              <CartProvider>
                <Router>
                  <AppRoutes />
                </Router>
              </CartProvider>
              </UIProvider>
              </QueueProvider>
            </AdminAuthProvider>
          </AuthProvider>
        </FeedProvider>
      </ConfigProvider>
      </HelmetProvider>
    </ErrorBoundary>
  );
}

export default App;
