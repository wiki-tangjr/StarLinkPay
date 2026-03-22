import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Users as UsersIcon, DollarSign, Gift, ArrowRight, Share2, Wallet, ChevronLeft, ChevronRight, Check, ChevronDown, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/UIContext';
import { useConfig } from '../../context/ConfigContext';
import '../../styles/ios-theme.css';

const ReferralSystem = () => {
  const { user } = useAuth();
  const { toast, showConfirm } = useUI();
  const { usdtConfig, basicConfig, referralConfig } = useConfig();
  
  // 模拟数据
  const referralCode = user?.referralCode || 'UNKNOWN';
  const siteUrl = basicConfig?.siteUrl || window.location.origin;
  const cleanSiteUrl = siteUrl.endsWith('/') ? siteUrl.slice(0, -1) : siteUrl;
  const referralLink = `${cleanSiteUrl}/register?ref=${referralCode}`;
  
  const [stats, setStats] = useState({
    totalInvited: 0,
    totalEarned: 0,
    pendingEarned: 0,
    availableBalance: 0
  });

  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState(''); // 新增：用户输入的提现金额

  const [referrals, setReferrals] = useState([]);
  
  // Pagination State
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isPageSizeOpen, setIsPageSizeOpen] = useState(false);

  // Load real referral data
  React.useEffect(() => {
    if (!user) return;

    const loadReferralData = () => {
        try {
            const usersDb = JSON.parse(localStorage.getItem('site_users_db') || '[]');
            const ordersDb = JSON.parse(localStorage.getItem('site_orders_db') || '[]');

            // 1. Find users invited by current user
            const invitedUsers = usersDb.filter(u => u.referrerId === user.id);
            
            // 2. Calculate stats and build referral list
            let totalEarned = 0;
            let pendingEarned = 0; // Future use
            
            const referralList = invitedUsers.map(invitedUser => {
                // Find completed orders for this user
                const userOrders = ordersDb.filter(o => o.userId === invitedUser.id && o.status === 'success');
                
                // Calculate total reward from this user (30% commission)
                const userTotalReward = userOrders.reduce((sum, o) => sum + (parseFloat(o.price) * 0.3), 0);
                totalEarned += userTotalReward;

                // Get latest order for display
                const latestOrder = userOrders.length > 0 ? userOrders[0] : null;

                return {
                    id: invitedUser.id,
                    username: invitedUser.username,
                    status: latestOrder ? 'completed' : 'registered',
                    date: new Date(invitedUser.createdAt).toLocaleString(),
                    purchaseTime: latestOrder ? new Date(latestOrder.createdAt).toLocaleString() : null,
                    reward: userTotalReward,
                    product: latestOrder ? latestOrder.productName : null
                };
            });

            // Sort by date descending
            referralList.sort((a, b) => new Date(b.date) - new Date(a.date));

            setReferrals(referralList);
            setStats({
                totalInvited: invitedUsers.length,
                totalEarned: totalEarned,
                pendingEarned: 0, // Mock for now
                availableBalance: totalEarned // Assume all earned is available for now, minus withdrawals logic to be added later
            });

        } catch (e) {
            console.error("Failed to load referral data", e);
        }
    };

    loadReferralData();
  }, [user]);

  const handleCopy = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {
        const el = document.createElement('textarea');
        el.value = text;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      });
    } else {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    toast.success('复制成功！');
  };

  const openWithdrawModal = () => {
    setWithdrawAmount(''); // Reset amount on open
    setWithdrawAddress(''); // Reset address on open
    setIsWithdrawModalOpen(true);
  };

  const handleWithdrawSubmit = async () => {
    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      toast.error('请输入有效的提现金额');
      return;
    }
    if (parseFloat(withdrawAmount) > stats.availableBalance) {
      toast.error('提现金额超出可用余额');
      return;
    }

    if (parseFloat(withdrawAmount) < (usdtConfig?.minWithdrawal || 100)) {
        toast.error(`最低提现金额为 ${usdtConfig?.minWithdrawal || 100} USDT`);
        return;
    }

    if (!withdrawAddress) {
      toast.error('请输入USDT地址');
      return;
    }
    
    // 关闭当前弹窗
    setIsWithdrawModalOpen(false);

    // 等待一小段时间确保弹窗关闭动画完成，避免视觉冲突（可选，但推荐）
    await new Promise(resolve => setTimeout(resolve, 100));

    const result = await showConfirm(
        <div className="text-left space-y-4">
            <div className="p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                <p className="text-sm text-blue-400 mb-1">提现金额</p>
                <p className="text-2xl font-bold text-blue-500">{parseFloat(withdrawAmount).toFixed(2)} USDT</p>
            </div>
            <div className="p-4 bg-gray-50/50 rounded-xl border border-gray-100">
                <p className="text-sm text-gray-500 mb-1">提现地址 (TRC20)</p>
                <p className="text-sm font-mono text-gray-800 break-all">{withdrawAddress}</p>
            </div>
            <div className="flex items-start gap-2 text-xs text-yellow-600 bg-yellow-50 p-3 rounded-lg border border-yellow-100">
                <div className="mt-0.5 shrink-0">⚠️</div>
                <p>请仔细核对提现地址。一旦确认，资金将无法追回。</p>
            </div>
        </div>,
        '确认提现信息'
    );

    if (result) {
        // 模拟提现请求
        toast.success(`成功申请提现 ${withdrawAmount} USDT 到地址 ${withdrawAddress}`);
        setStats(prev => ({
          ...prev,
          availableBalance: prev.availableBalance - parseFloat(withdrawAmount),
        }));
        setWithdrawAddress('');
        setWithdrawAmount('');
    } else {
        // 如果取消，重新打开之前的弹窗，保持用户输入
        setIsWithdrawModalOpen(true);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-[var(--ios-text-primary)] mb-2">邀请返利</h2>
        <p className="text-[var(--ios-text-secondary)] text-sm">邀请好友注册充值，享受高额返利回报</p>
      </div>

      {/* 顶部统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="ios-glass-card p-6 relative overflow-hidden group hover:bg-white/10 transition-colors">
          <div className="absolute top-0 right-0 p-16 bg-blue-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                <UsersIcon size={20} />
              </div>
              <span className="text-[var(--ios-text-secondary)] text-sm font-medium">累计邀请</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[var(--ios-text-primary)]">{stats.totalInvited}</span>
              <span className="text-sm text-[var(--ios-text-secondary)]">人</span>
            </div>
          </div>
        </div>

        <div className="ios-glass-card p-6 relative overflow-hidden group hover:bg-white/10 transition-colors">
          <div className="absolute top-0 right-0 p-16 bg-green-500/5 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-500/10 rounded-lg text-green-400">
                <DollarSign size={20} />
              </div>
              <span className="text-[var(--ios-text-secondary)] text-sm font-medium">累计收益</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[var(--ios-text-primary)]">{stats.totalEarned.toFixed(2)}</span>
              <span className="text-sm text-[var(--ios-text-secondary)]">USDT</span>
            </div>
          </div>
        </div>

        <div className="ios-glass-card relative overflow-hidden group hover:bg-white/10 transition-colors p-6" style={{
            background: 'linear-gradient(135deg, rgba(88, 86, 214, 0.1), rgba(88, 86, 214, 0.05))',
            borderColor: 'rgba(88, 86, 214, 0.2)'
        }}>
          <div className="absolute top-0 right-0 p-16 bg-purple-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
                  <Wallet size={20} />
                </div>
                <span className="text-[var(--ios-text-primary)] text-sm font-medium">可提现佣金</span>
              </div>
              <button 
                onClick={openWithdrawModal}
                className="text-xs bg-[var(--ios-accent)] text-white px-3 py-1 rounded-full hover:brightness-110 transition-all"
              >
                立即提现
              </button>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-[var(--ios-text-primary)]">{stats.availableBalance.toFixed(2)}</span>
              <span className="text-sm text-[var(--ios-text-secondary)]">USDT</span>
            </div>
            <p className="text-xs text-[var(--ios-text-secondary)] mt-2 opacity-70">待结算: {stats.pendingEarned.toFixed(2)} USDT</p>
          </div>
        </div>
      </div>

      {/* 提现弹窗 */}
      {isWithdrawModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-md z-[200] flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && setIsWithdrawModalOpen(false)}>
          <div className="bg-white border border-gray-100 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-[var(--ios-text-primary)] mb-4">提现到 USDT 地址</h3>
            
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
              <div className="text-red-400 mt-0.5"><DollarSign size={16} /></div>
              <div className="text-xs text-red-300/80 leading-relaxed">
                <p className="font-bold text-red-400 mb-1">重要提示：</p>
                请务必仔细核对您的 USDT-TRC20 收款地址。
                <br/>
                如果地址填写错误导致资金丢失，平台概不负责且无法追回。
              </div>
            </div>

            <div className="mb-6 space-y-4">
              <div>
                <label className="block text-sm text-[var(--ios-text-secondary)] mb-2 flex justify-between">
                  <span>提现金额</span>
                  <span 
                    className="text-xs text-[var(--ios-accent)] cursor-pointer hover:opacity-80 transition-colors"
                    onClick={() => setWithdrawAmount(stats.availableBalance.toString())}
                  >
                    可用: {stats.availableBalance.toFixed(2)} USDT (全部)
                  </span>
                </label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    placeholder="请输入提现金额"
                    className="ios-input pr-16"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[var(--ios-text-secondary)] font-mono">USDT</span>
                </div>
              </div>
              
              <div>
                <label className="block text-sm text-[var(--ios-text-secondary)] mb-2">USDT 钱包地址 (TRC20)</label>
                <input 
                  type="text" 
                  value={withdrawAddress}
                  onChange={(e) => setWithdrawAddress(e.target.value)}
                  autoComplete="off"
                  placeholder="请输入您的 USDT 钱包地址"
                  className="ios-input font-mono text-sm"
                />
              </div>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setIsWithdrawModalOpen(false)}
                className="ios-btn flex-1"
              >
                取消
              </button>
              <button 
                onClick={handleWithdrawSubmit}
                className="ios-btn ios-btn-primary flex-1"
              >
                确认提现
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 左侧：邀请链接 */}
        <div className="lg:col-span-4 space-y-6">
          <div className="ios-glass-card p-6">
            <h3 className="font-bold text-[var(--ios-text-primary)] mb-4 flex items-center gap-2">
              <Share2 size={18} className="text-[var(--ios-accent)]" /> 专属邀请链接
            </h3>
            
            <div className="flex flex-col items-center mb-6">
              <div className="p-3 bg-white rounded-xl mb-4">
                <QRCodeSVG value={referralLink} size={150} />
              </div>
              <p className="text-sm text-[var(--ios-text-secondary)] text-center">扫描二维码或复制下方链接<br/>分享给好友注册</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs text-[var(--ios-text-secondary)] mb-1.5 block">邀请码</label>
                <div 
                  onClick={() => handleCopy(referralCode)}
                  className="flex justify-between items-center bg-white/40 border border-[var(--ios-card-border)] rounded-xl p-3 cursor-pointer hover:border-[var(--ios-accent)] hover:bg-white/60 transition-colors group shadow-sm"
                >
                  <span className="font-mono text-[var(--ios-text-primary)] font-bold tracking-wider">{referralCode}</span>
                  <Copy size={16} className="text-[var(--ios-text-secondary)] group-hover:text-[var(--ios-accent)] transition-colors" />
                </div>
              </div>

              <div>
                <label className="text-xs text-[var(--ios-text-secondary)] mb-1.5 block">邀请链接</label>
                <div 
                  onClick={() => handleCopy(referralLink)}
                  className="flex justify-between items-center bg-white/40 border border-[var(--ios-card-border)] rounded-xl p-3 cursor-pointer hover:border-[var(--ios-accent)] hover:bg-white/60 transition-colors group shadow-sm"
                >
                  <span className="font-mono text-[var(--ios-text-primary)] text-xs truncate mr-2">{referralLink}</span>
                  <Copy size={16} className="text-[var(--ios-text-secondary)] group-hover:text-[var(--ios-accent)] transition-colors shrink-0" />
                </div>
              </div>
            </div>
            
            <div className="mt-6 p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl">
              <h4 className="text-[var(--ios-accent)] text-sm font-bold mb-2 flex items-center gap-2">
                <Gift size={14} /> 奖励规则
              </h4>
              <ul className="text-xs text-[var(--ios-text-secondary)] space-y-1.5 list-disc pl-4">
                <li>每邀请一位好友注册，享受{referralConfig?.mode === 'first_time' ? '首充' : '循环'}返利的 <span className="text-[var(--ios-text-primary)] font-bold">{referralConfig?.percentage || 30}%</span>。</li>
                <li>好友注册后，您将获得其{referralConfig?.mode === 'first_time' ? '首笔' : '每一笔'}充值金额 <span className="text-[var(--ios-text-primary)] font-bold">{referralConfig?.percentage || 30}%</span> 的返利。</li>
                <li>返利佣金可直接提现至 USDT 钱包地址。</li>
              </ul>
            </div>
          </div>
        </div>

        {/* 右侧：邀请记录 */}
        <div className="lg:col-span-8">
          <div className="ios-glass-card overflow-hidden h-full flex flex-col">
            <div className="p-6 border-b border-white/5 flex justify-between items-center">
              <h3 className="font-bold text-[var(--ios-text-primary)]">邀请记录</h3>
              <span className="text-xs text-[var(--ios-text-secondary)]">最近 {referrals.length} 条记录</span>
            </div>
            
            <div className="ios-table-container flex-1">
              <table className="ios-table">
                <thead>
                  <tr>
                    <th>被邀请人</th>
                    <th>注册时间</th>
                    <th>购买时间</th>
                    <th>状态</th>
                    <th className="text-right">获得奖励</th>
                  </tr>
                </thead>
                <tbody>
                  {referrals.slice((page - 1) * pageSize, page * pageSize).map(ref => (
                    <tr key={ref.id}>
                      <td className="font-medium text-[var(--ios-text-primary)]">{ref.username}</td>
                      <td className="text-[var(--ios-text-secondary)] text-xs">{ref.date}</td>
                      <td className="text-[var(--ios-text-secondary)] text-xs">
                        {ref.purchaseTime ? ref.purchaseTime : '未购买'}
                      </td>
                      <td>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs border ${
                          ref.status === 'completed' 
                            ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                            : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        }`}>
                          {ref.product ? ref.product : '已注册'}
                        </span>
                      </td>
                      <td className="text-right font-mono font-bold text-[var(--ios-accent)]">
                        {ref.reward > 0 ? `+${ref.reward.toFixed(2)} USDT` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {referrals.length === 0 && (
                <div className="p-12 text-center text-[var(--ios-text-secondary)] flex flex-col items-center justify-center h-full">
                    <UsersIcon size={48} className="mx-auto mb-4 opacity-20" />
                    <p>暂无邀请记录，快去邀请好友吧！</p>
                </div>
              )}
            </div>

            {/* Pagination Controls */}
            {referrals.length > 0 && (
                <div className="flex flex-col sm:flex-row justify-end items-center gap-8 p-4 relative z-50 border-t border-[var(--ios-card-border)]">
                    <div className="flex items-center gap-3">
                        <span className="text-sm text-[var(--ios-text-secondary)] whitespace-nowrap">每页显示</span>
                        <div className="w-20">
                            <div className="relative w-full">
                                {isPageSizeOpen && (
                                    <div 
                                        className="fixed inset-0 z-40" 
                                        onClick={() => setIsPageSizeOpen(false)}
                                    ></div>
                                )}
                                
                                <button
                                    onClick={() => setIsPageSizeOpen(!isPageSizeOpen)}
                                    className={`w-full flex items-center justify-between bg-white/5 border border-white/10 px-3 py-0.5 text-sm rounded-xl h-9 text-[var(--ios-text-primary)] shadow-sm focus:outline-none transition-all cursor-pointer relative z-50 ${isPageSizeOpen ? 'border-[var(--ios-accent)] ring-1 ring-[var(--ios-accent)]/50' : 'hover:border-white/20'}`}
                                >
                                    <span className="font-medium">{pageSize}</span>
                                    <ChevronDown 
                                        size={14} 
                                        className={`text-[var(--ios-text-secondary)] transition-transform duration-200 ${isPageSizeOpen ? 'rotate-180' : ''}`} 
                                    />
                                </button>
                                
                                {isPageSizeOpen && (
                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-24 mb-2 bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden z-50 animate-scale-in origin-bottom p-1.5 border border-gray-100">
                                        {[10, 20, 50].map(size => (
                                            <button
                                                key={size}
                                                onClick={() => {
                                                    setPageSize(size);
                                                    setPage(1);
                                                    setIsPageSizeOpen(false);
                                                }}
                                                className={`w-full py-2.5 text-sm transition-all rounded-xl font-medium mb-1 last:mb-0 flex items-center px-4
                                                    ${pageSize === size 
                                                        ? 'bg-blue-50 text-blue-600 justify-between' 
                                                        : 'text-gray-600 hover:bg-gray-50 justify-start'
                                                    }`}
                                            >
                                                {size}
                                                {pageSize === size && <Check size={14} className="text-blue-600" />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-[var(--ios-text-secondary)]">
                        <span>第</span>
                        <input
                            type="text"
                            value={page}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (val === '') {
                                    setPage('');
                                    return;
                                }
                                const num = Number(val);
                                if (!isNaN(num)) {
                                    const maxPage = Math.ceil(referrals.length / pageSize) || 1;
                                    if (num > maxPage) {
                                        setPage(maxPage);
                                    } else if (num < 1) {
                                        setPage(1);
                                    } else {
                                        setPage(num);
                                    }
                                }
                            }}
                            onBlur={() => {
                                if (page === '' || page === 0) {
                                    setPage(1);
                                }
                            }}
                            className="h-9 w-9 text-center bg-white/5 border border-white/10 rounded-lg font-bold text-[var(--ios-text-primary)] shadow-sm focus:outline-none focus:border-[var(--ios-accent)] focus:ring-1 focus:ring-[var(--ios-accent)]/20 transition-all select-all cursor-text"
                        />
                        <span>页，共 {Math.ceil(referrals.length / pageSize) || 1} 页</span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => setPage(1)}
                            disabled={page === 1}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="首页"
                        >
                            <ChevronsLeft size={16} />
                        </button>
                        <button 
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="上一页"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        
                        <button 
                            onClick={() => setPage(p => Math.min((Math.ceil(referrals.length / pageSize) || 1), p + 1))}
                            disabled={page === (Math.ceil(referrals.length / pageSize) || 1)}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="下一页"
                        >
                            <ChevronRight size={16} />
                        </button>
                        <button 
                            onClick={() => setPage(Math.ceil(referrals.length / pageSize) || 1)}
                            disabled={page === (Math.ceil(referrals.length / pageSize) || 1)}
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 border border-white/10 text-[var(--ios-text-secondary)] hover:bg-white/10 hover:text-[var(--ios-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                            title="末页"
                        >
                            <ChevronsRight size={16} />
                        </button>
                    </div>
                </div>
            )}
            
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReferralSystem;
