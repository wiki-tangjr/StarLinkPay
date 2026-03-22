import React, { useState, useEffect } from 'react';
import { useConfig } from '../../context/ConfigContext';
import { useUI } from '../../context/UIContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { showContactModal } from '../../utils/contact';
import { 
    AlertCircle, Award, Briefcase, CheckCircle, DollarSign,
    Loader2, Lock, MessageCircle, Send, ShieldCheck,
    TrendingUp, User, Users, X
} from 'lucide-react';
import '../../styles/ios-theme.css';

const AgentApplication = () => {
    const { toast, showAlert } = useUI();
    const { user, updateProfile } = useAuth();
    const { contactConfig } = useConfig();
    const navigate = useNavigate();
    
    // State
    const [selectedTier, setSelectedTier] = useState('year'); // 'year' | 'lifetime'
    const [isLoading, setIsLoading] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [realtimeBalance, setRealtimeBalance] = useState(parseFloat(user?.balance || 0));
    const [invitedCount, setInvitedCount] = useState(0);

    const requiredInvites = 50;

    // Tiers Configuration
    const tiers = {
        year: {
            id: 'year',
            name: '一年期权限',
            price: 2988.00,
            duration: '365天',
            features: [
                '专属代理后台系统',
                '80% 佣金极速返利',
                '推广数据实时监控',
                '专属客服优先响应'
            ]
        },
        lifetime: {
            id: 'lifetime',
            name: '永久权限',
            price: 7988.00,
            duration: '永久有效',
            features: [
                '包含一年期所有权益',
                '永久免续费',
                '新功能优先体验权',
                '线下沙龙活动名额'
            ]
        }
    };

    const currentTier = tiers[selectedTier];
    const canAfford = realtimeBalance >= currentTier.price;

    // Real-time Balance Polling & Invited Count
    useEffect(() => {
        const fetchData = () => {
            try {
                const usersDb = JSON.parse(localStorage.getItem('site_users_db') || '[]');
                
                // Balance
                const currentUser = usersDb.find(u => u.id === user?.id);
                if (currentUser) {
                    setRealtimeBalance(parseFloat(currentUser.balance || 0));
                }

                // Invited Count
                const count = usersDb.filter(u => u.referrerId === user?.id && u.totalRecharge > 0).length;
                setInvitedCount(count);

            } catch (e) {
                console.error("Data poll error", e);
            }
        };

        fetchData(); 
        const interval = setInterval(fetchData, 2500); 
        return () => clearInterval(interval);
    }, [user?.id]);

    const handlePayClick = () => {
        if (!canAfford) return;
        setShowConfirmModal(true);
    };

    const handleConfirmPayment = async () => {
        setIsLoading(true);
        
        try {
            if (realtimeBalance < currentTier.price) {
                throw new Error('余额不足，请先充值');
            }

            await new Promise(resolve => setTimeout(resolve, 1500));

            const usersDb = JSON.parse(localStorage.getItem('site_users_db') || '[]');
            const userIndex = usersDb.findIndex(u => u.id === user.id);
            
            if (userIndex === -1) throw new Error('用户不存在');
            
            const currentUser = usersDb[userIndex];
            
            if (currentUser.balance < currentTier.price) {
                throw new Error('余额不足，交易失败');
            }

            const newBalance = parseFloat((currentUser.balance - currentTier.price).toFixed(2));
            currentUser.balance = newBalance;
            
            currentUser.role = 'agent';
            if (selectedTier === 'year') {
                const expiry = new Date();
                expiry.setFullYear(expiry.getFullYear() + 1);
                currentUser.agentExpiry = expiry.toISOString();
            } else {
                currentUser.agentExpiry = null; 
            }

            usersDb[userIndex] = currentUser;
            localStorage.setItem('site_users_db', JSON.stringify(usersDb));

            const orders = JSON.parse(localStorage.getItem('site_orders_db') || '[]');
            const newOrder = {
                id: Math.floor(10000000 + Math.random() * 90000000).toString(),
                userId: user.id,
                username: user.username,
                productName: `开通代理 - ${currentTier.name}`,
                price: currentTier.price,
                status: 'success',
                createdAt: new Date().toISOString(),
                paymentMethod: 'balance'
            };
            orders.unshift(newOrder);
            localStorage.setItem('site_orders_db', JSON.stringify(orders));

            setRealtimeBalance(newBalance);
            setShowConfirmModal(false);
            
            await updateProfile({ 
                balance: newBalance,
                role: 'agent',
                agentExpiry: currentUser.agentExpiry 
            });

            toast.success('开通成功！欢迎加入代理团队');
            
            setTimeout(() => {
                navigate(`/agent/${user.referralCode}`); 
            }, 1000);

        } catch (error) {
            toast.error(error.message || '支付失败，请重试');
        } finally {
            setIsLoading(false);
        }
    };

    // Free Application Handler
    const handleFreeApplication = async () => {
        setIsLoading(true);
        try {
            await new Promise(resolve => setTimeout(resolve, 1500));

            const usersDb = JSON.parse(localStorage.getItem('site_users_db') || '[]');
            const userIndex = usersDb.findIndex(u => u.id === user.id);
            
            if (userIndex === -1) throw new Error('用户不存在');
            
            const currentUser = usersDb[userIndex];
            
            // Double check eligibility
            const invitedCount = usersDb.filter(u => u.referrerId === user?.id && u.totalRecharge > 0).length;
            if (invitedCount < requiredInvites) {
                throw new Error('邀请人数不足，无法申请');
            }

            currentUser.role = 'agent';
            currentUser.agentExpiry = null; // Lifetime for free application

            usersDb[userIndex] = currentUser;
            localStorage.setItem('site_users_db', JSON.stringify(usersDb));

            await updateProfile({ 
                role: 'agent',
                agentExpiry: null
            });

            toast.success('申请成功！恭喜您获得永久代理权限');
            
            setTimeout(() => {
                navigate(`/agent/${user.referralCode}`); 
            }, 1000);

        } catch (error) {
            toast.error(error.message || '申请失败，请重试');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-8 animate-fade-in relative">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] mb-2">代理申请</h2>
                <p className="text-[var(--ios-text-secondary)] text-sm">加入我们，享受高额返佣与专属特权</p>
            </div>

            {/* Benefits Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="ios-glass-card p-6 group hover:bg-white/10 transition-colors bg-white border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 mb-4 group-hover:scale-110 transition-transform">
                        <TrendingUp size={24} />
                    </div>
                    <h3 className="text-gray-900 font-bold mb-2">高额返佣</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">最高可达 80% 的即时返佣，佣金日结，极速提现。</p>
                </div>
                
                <div className="ios-glass-card p-6 group hover:bg-white/10 transition-colors bg-white border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 mb-4 group-hover:scale-110 transition-transform">
                        <Award size={24} />
                    </div>
                    <h3 className="text-gray-900 font-bold mb-2">专属特权</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">获得专属代理后台，实时查看下级数据，享受更低拿货价。</p>
                </div>

                <div className="ios-glass-card p-6 group hover:bg-white/10 transition-colors bg-white border border-gray-100 shadow-sm">
                    <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center text-green-600 mb-4 group-hover:scale-110 transition-transform">
                        <ShieldCheck size={24} />
                    </div>
                    <h3 className="text-gray-900 font-bold mb-2">官方扶持</h3>
                    <p className="text-sm text-gray-600 leading-relaxed">提供全套推广素材与技术支持，7x24小时专属客服对接。</p>
                </div>
            </div>

            {/* Application Form Area with New Payment Overlay */}
            <div className="ios-glass-card overflow-hidden relative bg-white border border-gray-100 shadow-sm dark:bg-white/5 dark:border-white/10">
                
                {/* Payment Overlay (Replacing the old Lock Overlay) */}
                <div className="absolute inset-0 z-10 bg-white/60 dark:bg-black/60 backdrop-blur-md flex flex-col items-center justify-center text-center p-8 transition-colors duration-300">
                    <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-6 border border-blue-500/20 shadow-lg">
                        <Lock size={32} className="text-blue-500" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">申请通道已锁定</h3>
                    <p className="text-gray-600 dark:text-gray-300 max-w-md mb-8 leading-relaxed text-sm">
                        为确保代理团队质量，申请通道仅对满足以下任一条件的用户开放：
                    </p>
                    
                    {/* New Layout: Condition 1 (Payment) & Condition 2 (Invites) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-3xl mb-8">
                        
                        {/* Condition 1: Direct Payment (Enhanced with Tiers) */}
                        <div className="bg-white/50 dark:bg-white/5 backdrop-blur-sm p-6 rounded-2xl border border-gray-200 dark:border-white/10 flex flex-col items-center text-center hover:border-gray-300 dark:hover:border-white/20 transition-all duration-300 group">
                             <div className="w-full flex justify-start mb-1">
                                <span className="text-[var(--ios-accent)] font-bold text-sm uppercase tracking-wider">条件一</span>
                             </div>
                             <div className="w-full flex justify-start mb-6">
                                <h4 className="text-xl font-bold text-gray-900 dark:text-white">直接付费开通</h4>
                             </div>
                             
                             <p className="text-xs text-gray-700 dark:text-gray-300 mb-6 px-4">
                                无需等待，立即成为代理，获取专属代理后台。
                             </p>
                             
                             {/* Tier Selection */}
                             <div className="w-full space-y-3 mb-6 flex-1">
                                <div 
                                    onClick={() => setSelectedTier('year')}
                                    className={`relative p-3 rounded-xl border-2 cursor-pointer transition-all duration-300 flex justify-between items-center group/item
                                        ${selectedTier === 'year' 
                                            ? 'bg-blue-50/80 dark:bg-blue-900/30 border-blue-500 shadow-sm' 
                                            : 'bg-transparent border-gray-200 dark:border-white/10 hover:border-blue-300 dark:hover:border-white/30'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors
                                            ${selectedTier === 'year' ? 'border-blue-500 bg-blue-500' : 'border-gray-400'}`}>
                                            {selectedTier === 'year' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                                        </div>
                                        <span className={`text-sm font-bold ${selectedTier === 'year' ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>一年期权限</span>
                                    </div>
                                    <span className="text-sm font-bold text-blue-600 dark:text-blue-400 font-mono">2988 U</span>
                                </div>

                                <div 
                                    onClick={() => setSelectedTier('lifetime')}
                                    className={`relative p-3 rounded-xl border-2 cursor-pointer transition-all duration-300 flex justify-between items-center group/item overflow-hidden
                                        ${selectedTier === 'lifetime' 
                                            ? 'bg-purple-50/80 dark:bg-purple-900/30 border-purple-500 shadow-sm' 
                                            : 'bg-transparent border-gray-200 dark:border-white/10 hover:border-purple-300 dark:hover:border-white/30'}`}
                                >
                                    <div className="absolute -right-4 -top-4 w-12 h-12 bg-gradient-to-bl from-purple-500 to-transparent opacity-20"></div>
                                    <div className="flex items-center gap-3">
                                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors
                                            ${selectedTier === 'lifetime' ? 'border-purple-500 bg-purple-500' : 'border-gray-400'}`}>
                                            {selectedTier === 'lifetime' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                                        </div>
                                        <span className={`text-sm font-bold ${selectedTier === 'lifetime' ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-gray-400'}`}>永久权限</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-sm font-bold text-purple-600 dark:text-purple-400 font-mono">7988 U</span>
                                    </div>
                                </div>
                             </div>

                             {canAfford ? (
                                <div className="flex items-center justify-center gap-1.5 mb-3 text-sm font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 py-2 rounded-lg w-full border border-green-200 dark:border-green-800/30">
                                    <CheckCircle size={16} />
                                    购买后剩余: {(Number(realtimeBalance - currentTier.price) || 0).toFixed(2)} USDT
                                </div>
                            ) : (
                                <div className="flex items-center justify-center gap-1.5 mb-3 text-sm text-red-500 bg-red-50 dark:bg-red-900/20 py-2 rounded-lg w-full">
                                    <AlertCircle size={16} />
                                    余额不足 (当前: {(Number(realtimeBalance) || 0).toFixed(2)})
                                </div>
                            )}

                             <button
                                onClick={handlePayClick}
                                disabled={!canAfford || isLoading}
                                className={`w-full py-3 rounded-xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 shadow-lg hover:-translate-y-0.5
                                    ${!canAfford 
                                        ? 'bg-gray-100 dark:bg-white/10 text-gray-400 cursor-not-allowed' 
                                        : 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white shadow-blue-600/30'
                                    }`}
                             >
                                {isLoading ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
                                {isLoading ? '处理中...' : '立即开通'}
                             </button>
                        </div>

                        {/* Condition 2: Invitation (Restored) */}
                        <div className="bg-white/50 dark:bg-white/5 backdrop-blur-sm p-6 rounded-2xl border border-gray-200 dark:border-white/10 flex flex-col items-center text-center hover:border-gray-300 dark:hover:border-white/20 transition-all duration-300 group">
                             <div className="w-full flex justify-start mb-1">
                                <span className="text-[var(--ios-accent)] font-bold text-sm uppercase tracking-wider">条件二</span>
                             </div>
                             <div className="w-full flex justify-start mb-6">
                                <h4 className="text-xl font-bold text-gray-900 dark:text-white">邀请达标免费开通</h4>
                             </div>
                             
                             <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-gray-100 to-gray-200 dark:from-white/5 dark:to-white/10 flex items-center justify-center mb-4 relative">
                                <Users size={32} className="text-gray-400 dark:text-gray-500" />
                                <div className="absolute -bottom-2 bg-gray-800 text-white text-[10px] px-2 py-0.5 rounded-full font-bold shadow-sm">
                                    需 50 人
                                </div>
                             </div>

                             <p className="text-xs text-gray-700 dark:text-gray-300 mb-6 px-4">
                                累计邀请付费用户满 50 人，即可免费申请开通代理权限。
                             </p>
                             
                             <div className="w-full space-y-2 mb-6 flex-1 flex flex-col justify-end">
                                <div className="flex justify-between text-xs font-bold text-gray-600 dark:text-gray-300 px-1">
                                    <span>当前进度</span>
                                    <span className={invitedCount >= requiredInvites ? "text-green-500" : "text-[var(--ios-accent)]"}>{invitedCount} / {requiredInvites}</span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 h-2.5 rounded-full overflow-hidden">
                                    <div 
                                        className={`h-full transition-all duration-1000 ease-out rounded-full ${invitedCount >= requiredInvites ? 'bg-green-500' : 'bg-[var(--ios-accent)]'}`}
                                        style={{ width: `${Math.min((invitedCount / requiredInvites) * 100, 100)}%` }}
                                    ></div>
                                </div>
                             </div>

                             {invitedCount >= requiredInvites ? (
                                 <button 
                                     onClick={handleFreeApplication}
                                     disabled={isLoading}
                                     className="w-full py-3 rounded-xl font-bold text-sm bg-green-500 text-white shadow-lg shadow-green-500/30 hover:bg-green-600 transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                                 >
                                     {isLoading ? <Loader2 className="animate-spin" size={18} /> : null}
                                     {isLoading ? '申请中...' : '立即申请'}
                                 </button>
                             ) : (
                                 <button disabled className="w-full py-3 rounded-xl font-bold text-sm bg-gray-100 dark:bg-white/10 text-gray-400 cursor-not-allowed border border-transparent">
                                     未达标
                                 </button>
                             )}
                        </div>
                    </div>

                    <div className="mt-4 pt-6 border-t border-gray-100 dark:border-white/10 w-full max-w-lg flex items-center justify-center">
                        <a 
                            href="#"
                            onClick={(e) => {
                                e.preventDefault();
                                showContactModal(showAlert, contactConfig);
                            }}
                            className="inline-flex items-center gap-2 text-base font-medium text-blue-600 dark:text-blue-400 hover:underline transition-colors"
                        >
                            <Send size={18} />
                            特殊通道：联系商务经理进行人工审核
                        </a>
                    </div>
                </div>

                {/* Background Blurred Form (Visual Only) */}
                <div className="p-6 border-b border-gray-100 bg-gray-50/50 dark:bg-white/5 dark:border-white/10">
                    <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Briefcase size={20} className="text-blue-600 dark:text-blue-400"/>
                        填写申请资料
                    </h3>
                </div>
                
                <div className="p-6 lg:p-8 blur-sm select-none opacity-50 pointer-events-none grayscale">
                    <div className="max-w-2xl mx-auto space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">称呼 / 昵称 <span className="text-red-500">*</span></label>
                            <div className="relative">
                                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input type="text" className="ios-input !pl-12" placeholder="请输入您的称呼" disabled />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">联系账号 (Telegram) <span className="text-red-500">*</span></label>
                            <div className="relative">
                                <Send size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input type="text" className="ios-input !pl-12" placeholder="请输入您的 Telegram ID" disabled />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">预计月交易量 (USDT) <span className="text-red-500">*</span></label>
                            <div className="relative">
                                <DollarSign size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input type="number" className="ios-input !pl-12" placeholder="请输入预计月交易量" disabled />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">申请理由 / 备注</label>
                            <div className="relative">
                                <MessageCircle size={18} className="absolute left-4 top-3 text-gray-400" />
                                <textarea className="ios-input !pl-12 min-h-[100px] py-3" placeholder="请简要描述您的推广渠道..." disabled></textarea>
                            </div>
                        </div>

                        <div className="pt-4">
                            <button className="w-full py-4 rounded-xl font-bold text-lg ios-btn ios-btn-primary" disabled>
                                立即提交申请
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Confirmation Modal */}
            {showConfirmModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md shadow-2xl overflow-y-auto max-h-[90vh] animate-scale-in border border-gray-100 dark:border-white/10">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-gray-900 dark:text-white">确认付费信息</h3>
                                <button 
                                    onClick={() => setShowConfirmModal(false)}
                                    className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors text-gray-500"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-4 mb-6 space-y-3">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 dark:text-gray-400">开通类型</span>
                                    <span className="font-bold text-gray-900 dark:text-white">{currentTier.name}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 dark:text-gray-400">有效期</span>
                                    <span className="font-bold text-gray-900 dark:text-white">{currentTier.duration}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 dark:text-gray-400">当前余额</span>
                                    <span className="font-bold text-gray-900 dark:text-white">{realtimeBalance.toFixed(2)} USDT</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 dark:text-gray-400">购买后剩余</span>
                                    <span className="font-bold text-green-600 dark:text-green-400">{(Number(realtimeBalance - currentTier.price) || 0).toFixed(2)} USDT</span>
                                </div>
                                <div className="flex justify-between text-sm pt-2 border-t border-gray-200 dark:border-white/10">
                                    <span className="text-gray-500 dark:text-gray-400">支付金额</span>
                                    <span className="font-bold text-blue-600 dark:text-blue-400 text-lg">{currentTier.price.toFixed(2)} USDT</span>
                                </div>
                            </div>

                            <div className="bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-500/20 rounded-xl p-4 mb-6 flex items-start gap-3">
                                <AlertCircle size={20} className="text-red-500 shrink-0 mt-0.5" />
                                <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">
                                    <strong>注意：</strong> 付费一旦完成无法撤销，不可退款。请确认您已了解代理权益并同意相关条款。
                                </p>
                            </div>

                            <div className="space-y-2 mb-6">
                                <p className="text-sm font-bold text-gray-900 dark:text-white">开通后您将立即获得：</p>
                                <ul className="space-y-2">
                                    <li className="flex items-center text-xs text-gray-600 dark:text-gray-300">
                                        <CheckCircle size={14} className="text-green-500 mr-2" />
                                        专属代理后台访问权限
                                    </li>
                                    <li className="flex items-center text-xs text-gray-600 dark:text-gray-300">
                                        <CheckCircle size={14} className="text-green-500 mr-2" />
                                        全站商品 80% 佣金返利资格
                                    </li>
                                </ul>
                            </div>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowConfirmModal(false)}
                                    className="flex-1 py-3 rounded-xl font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
                                >
                                    取消
                                </button>
                                <button
                                    onClick={handleConfirmPayment}
                                    disabled={isLoading}
                                    className="flex-1 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                                >
                                    {isLoading ? <Loader2 className="animate-spin" size={18} /> : null}
                                    确定付费
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AgentApplication;
