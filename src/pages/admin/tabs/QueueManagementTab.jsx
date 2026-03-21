import React, { useState } from 'react';
import { useQueue } from '../../../context/QueueContext';
import { useConfig } from '../../../context/ConfigContext';
import { useUI } from '../../../context/UIContext';
import { RefreshCw, Play, Pause, Trash2, Edit, Save, CheckCircle, Crown, Gem, Users as UsersIcon, Settings, Activity, X, Upload, FileText, AlertCircle, Loader2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import CustomSelect from '../components/CustomSelect';

const QueueManagementTab = ({ products, categories }) => {
  const { state, adminActions } = useQueue();
  const { orders: allOrders } = useConfig();
  const { toast } = useUI();
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ position: 0 });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // New State for Recharging Flow
  const [completingUser, setCompletingUser] = useState(null); // User being completed (for screenshot)
  const [failingUser, setFailingUser] = useState(null);       // User being failed (for reason)
  const [deletingUser, setDeletingUser] = useState(null);     // User being deleted (confirmation)
  const [completionImage, setCompletionImage] = useState(null);
  const [failureReason, setFailureReason] = useState('');
  const [maintenanceForm, setMaintenanceForm] = useState({
      title: '充值系统维护中',
      message: '为提供更优质、稳定的充值服务，系统正在进行计划内的临时维护升级。在此期间，所有新订单将被暂停接收，已有订单处理可能会稍有延迟。',
      estimatedTime: '待定通知'
  });
  
  const [activeMessageForm, setActiveMessageForm] = useState({
      title: '充值系统正常运行',
      subTitle: '通道畅通',
      avgTime: '1-3',
      load: '正常',
      successRate: '99.9'
  });
  
  // Local state for range inputs to avoid flickering/locking issues with Context updates
  const [rangeForm, setRangeForm] = useState({
      normal: { min: 100, max: 300 },
      vip: { min: 20, max: 50 },
      svip: { min: 1, max: 5 }
  });
  
  // Local state for simulation inputs
  const [simulationForm, setSimulationForm] = useState({
      decrementRange: { min: 1, max: 3 },
      intervalRange: { min: 2, max: 5 }
  });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Helper to get auth token
  const getCookie = (name) => {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
  };

  // Init range form from state only once or when state changes significantly?
  // Actually, let's sync on mount, and then only sync OUT on blur.
  React.useEffect(() => {
      if (state.config.ranges) {
          setRangeForm(prev => ({
              ...prev,
              ...state.config.ranges
          }));
      }
      if (state.config.simulation) {
          setSimulationForm(prev => ({
              ...prev,
              ...state.config.simulation
          }));
      }
  }, []); // Only on mount to get initial values. 
  
  const handleRangeChange = (level, type, value) => {
      setRangeForm(prev => ({
          ...prev,
          [level]: {
              ...prev[level],
              [type]: value === '' ? '' : parseInt(value)
          }
      }));
  };

  const handleRangeBlur = () => {
      // Commit changes to context
      adminActions.updateConfig({ ranges: rangeForm });
  };

  const handleSimChange = (type, key, value) => {
      setSimulationForm(prev => ({
          ...prev,
          [type]: {
              ...prev[type],
              [key]: value === '' ? '' : parseInt(value)
          }
      }));
  };

  const handleSimBlur = () => {
      adminActions.updateConfig({ simulation: simulationForm });
  };

  // Init form on open
  React.useEffect(() => {
      if (isSettingsOpen) {
          if (state.config.maintenance) {
             setMaintenanceForm(state.config.maintenance);
          }
          if (state.config.activeMessage) {
             setActiveMessageForm(state.config.activeMessage);
          }
      }
  }, [isSettingsOpen, state.config.maintenance, state.config.activeMessage]);

  const handleSaveSettings = () => {
      adminActions.updateConfig({ 
          maintenance: maintenanceForm,
          activeMessage: activeMessageForm
      });
      setIsSettingsOpen(false);
  };
  
  // Get all orders to enrich queue data
  // Using from ConfigContext now
  
  const handleEdit = (user) => {
    setEditingUser(user.id);
    // Find current account ID from orders
    const order = allOrders.find(o => String(o.id) === String(user.orderId));
    const currentAccountId = order ? order.accountId : '';
    
    setEditForm({ 
        position: user.displayPosition !== undefined ? user.displayPosition : user.position,
        accountId: currentAccountId
    });
  };

  const handleSave = async (userId) => {
    // 1. Update Queue Position
    const newPos = parseInt(editForm.position);
    if (!isNaN(newPos)) {
        adminActions.updateUser(userId, { displayPosition: newPos });
    }
    
    // 2. Update Account ID in Order DB
    const user = state.users.find(u => u.id === userId);
    if (user && user.orderId && editForm.accountId !== undefined) {
        try {
             const token = getCookie('site_admin_token');
             // Call API to update order
             await fetch(`/api/orders/${user.orderId}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ accountId: editForm.accountId })
             });
             toast.success('订单账号已更新');
        } catch (e) {
            console.error("Failed to update account ID", e);
            toast.error('更新订单账号失败');
        }
    }

    setEditingUser(null);
  };

  const handleStartRecharging = (user) => {
      adminActions.updateUser(user.id, { status: 'recharging', position: 0 });
      // We don't update backend status to 'recharging' as it's not a valid backend status usually.
      // We keep it as 'processing' in backend.
  };

  const handleCancelRecharging = (user) => {
      adminActions.updateUser(user.id, { status: 'waiting', position: 1 });
  };

  const handleCompleteClick = (user) => {
      setCompletingUser(user);
      setCompletionImage(null);
  };

  const handleFailClick = (user) => {
      setFailingUser(user);
      setFailureReason('');
  };

  const confirmComplete = async () => {
      if (!completingUser) return;
      
      try {
          // Extract order ID
          let targetOrderId = completingUser.orderId;
          if (!targetOrderId && String(completingUser.id).startsWith('order_')) {
              targetOrderId = String(completingUser.id).replace('order_', '');
          }
          
          if (targetOrderId) {
              const token = getCookie('site_admin_token');
              const res = await fetch(`/api/orders/${targetOrderId}`, {
                  method: 'PUT',
                  headers: { 
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({ 
                      status: 'success',
                      completionScreenshot: completionImage 
                  })
              });
              
              if (!res.ok) {
                  const errorData = await res.json().catch(() => ({}));
                  if (errorData.error === 'Token expired') {
                      toast.error('登录已过期，请重新登录');
                      setTimeout(() => {
                          document.cookie = 'site_admin_token=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;';
                          window.location.reload();
                      }, 1500);
                      return;
                  }
                  throw new Error(errorData.error || 'Failed to update order');
              }
              toast.success('订单已完成');
          } else {
              console.warn('No order ID found for user:', completingUser);
              toast.error('未找到关联订单ID，仅更新队列状态');
          }
          
          // Update Queue Status (Remove from queue or mark completed)
          adminActions.updateUser(completingUser.id, { status: 'completed', position: 0 });
          
      } catch (e) {
          console.error("Failed to complete order", e);
          toast.error(`操作失败: ${e.message}`);
      }
      setCompletingUser(null);
  };

  const confirmFail = async () => {
      if (!failingUser) return;
      
      try {
          let targetOrderId = failingUser.orderId;
          if (!targetOrderId && String(failingUser.id).startsWith('order_')) {
              targetOrderId = String(failingUser.id).replace('order_', '');
          }

          if (targetOrderId) {
              const token = getCookie('site_admin_token');
              const res = await fetch(`/api/orders/${targetOrderId}`, {
                  method: 'PUT',
                  headers: { 
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                  },
                  body: JSON.stringify({ 
                      status: 'failed',
                      rejectionReason: failureReason || '充值失败'
                  })
              });
               if (!res.ok) {
                   const errorData = await res.json().catch(() => ({}));
                   if (errorData.error === 'Token expired') {
                       toast.error('登录已过期，请重新登录');
                       setTimeout(() => {
                           document.cookie = 'site_admin_token=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;';
                           window.location.reload();
                       }, 1500);
                       return;
                   }
                   throw new Error(errorData.error || 'Failed to update order');
               }
               toast.success('订单已标记失败并退款');
          } else {
              console.warn('No order ID found for user:', failingUser);
              toast.error('未找到关联订单ID，仅更新队列状态');
          }

          // Update Queue Status
          adminActions.updateUser(failingUser.id, { status: 'failed', position: 0 });
      } catch (e) {
          console.error("Failed to fail order", e);
          toast.error(`操作失败: ${e.message}`);
      }
      setFailingUser(null);
  };

  const confirmDelete = () => {
      if (!deletingUser) return;
      adminActions.removeUser(deletingUser.id);
      setDeletingUser(null);
  };

  const handleImageUpload = (e) => {
      const file = e.target.files[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setCompletionImage(reader.result);
          };
          reader.readAsDataURL(file);
      }
  };

  const getEstimatedTimeText = (vipLevel) => {
      if (vipLevel === 'svip') return '秒到账';
      if (vipLevel === 'vip') return '1-3小时';
      return '24小时内';
  };

  const getEstimatedWaitTime = (minPos, maxPos) => {
      const decMin = simulationForm.decrementRange?.min || 1;
      const decMax = simulationForm.decrementRange?.max || 1;
      const intMin = simulationForm.intervalRange?.min || 1;
      const intMax = simulationForm.intervalRange?.max || 1;
      
      if (!minPos || !maxPos) return '...';
      
      // Min wait time: shortest queue / max decrement * min interval
      // Use max(1, ...) to avoid division by zero
      const minTimeSeconds = (minPos / Math.max(1, decMax)) * intMin;
      
      // Max wait time: longest queue / min decrement * max interval
      const maxTimeSeconds = (maxPos / Math.max(1, decMin)) * intMax;
      
      const formatDuration = (seconds) => {
          if (seconds < 60) return `${Math.ceil(seconds)}秒`;
          if (seconds < 3600) return `${Math.ceil(seconds / 60)}分钟`;
          return `${(seconds / 3600).toFixed(1)}小时`;
      };
      
      return `${formatDuration(minTimeSeconds)} - ${formatDuration(maxTimeSeconds)}`;
  };

  // Filter out completed/failed orders from queue display
  // Only show waiting or recharging
  const filteredUsers = state.users.filter(u => ['waiting', 'recharging'].includes(u.status)); 

  const totalPages = Math.ceil(filteredUsers.length / pageSize) || 1;
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {/* System Status Card */}
            <div className="glass-panel p-6 border border-[var(--glass-border-outer)] rounded-2xl flex flex-col justify-between relative overflow-hidden group h-full">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                    <RefreshCw size={48} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-1">充值系统状态</h3>
                    <p className="text-sm text-[var(--glass-text-secondary)]">控制充值系统的开启与维护</p>
                </div>
                
                <div className="mt-6 flex items-center justify-between">
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${state.config.active ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"}`}>
                        <div className={`w-2 h-2 rounded-full ${state.config.active ? "bg-green-500 animate-pulse" : "bg-red-500"}`}></div>
                        <span className="font-bold text-sm">{state.config.active ? "充值通道开启" : "系统维护中"}</span>
                    </div>
                    
                    <div className="flex gap-2">
                        <button 
                            onClick={() => setIsSettingsOpen(true)}
                            className="p-2 rounded-xl bg-[var(--glass-border-outer)] hover:bg-[var(--glass-border-inner)] text-[var(--glass-text-primary)] transition-all shadow-sm active:scale-95"
                            title="设置维护信息"
                        >
                            <Settings size={16} />
                        </button>
                        <button 
                        onClick={() => adminActions.updateConfig({ active: !state.config.active })}
                        className={`p-2 rounded-xl transition-all shadow-lg active:scale-95 flex items-center gap-2 px-4 font-bold text-sm ${
                            state.config.active 
                            ? "bg-[var(--glass-border-outer)] hover:bg-[var(--glass-border-inner)] text-[var(--glass-text-primary)]" 
                            : "bg-blue-500 hover:bg-blue-600 text-white shadow-blue-500/30"
                        }`}
                        >
                        {state.config.active ? <Pause size={16} /> : <Play size={16} />}
                        {state.config.active ? "开启维护" : "开启充值"}
                        </button>
                    </div>
                </div>
            </div>

            {/* Virtual Queue Simulation Settings */}
            <div className="glass-panel p-6 border border-[var(--glass-border-outer)] rounded-2xl flex flex-col justify-center relative overflow-hidden h-full">
                <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                    <Activity size={48} />
                </div>
                <div className="mb-4">
                    <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-1">排队模拟逻辑</h3>
                    <p className="text-sm text-[var(--glass-text-secondary)]">配置虚拟排位的自动递减规则</p>
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                    {/* Decrement Range */}
                    <div className="bg-[var(--glass-bg)]/30 rounded-xl p-4 border border-[var(--glass-border-outer)] flex flex-col transition-all hover:bg-[var(--glass-bg)]/50">
                        <span className="text-sm font-bold text-[var(--glass-text-tertiary)] uppercase mb-3 tracking-wider flex items-center gap-1">
                            每次减少排位数
                        </span>
                        <div className="flex items-center gap-3 w-full">
                            <input 
                                type="number" 
                                value={simulationForm.decrementRange?.min ?? ''}
                                onChange={(e) => handleSimChange('decrementRange', 'min', e.target.value)}
                                onBlur={handleSimBlur}
                                className="w-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-inner"
                                placeholder="Min"
                            />
                            <span className="text-[var(--glass-text-tertiary)] font-bold">-</span>
                            <input 
                                type="number" 
                                value={simulationForm.decrementRange?.max ?? ''}
                                onChange={(e) => handleSimChange('decrementRange', 'max', e.target.value)}
                                onBlur={handleSimBlur}
                                className="w-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-inner"
                                placeholder="Max"
                            />
                        </div>
                    </div>

                    {/* Interval Range */}
                    <div className="bg-[var(--glass-bg)]/30 rounded-xl p-4 border border-[var(--glass-border-outer)] flex flex-col transition-all hover:bg-[var(--glass-bg)]/50">
                        <span className="text-sm font-bold text-[var(--glass-text-tertiary)] uppercase mb-3 tracking-wider flex items-center gap-1">
                            更新时间间隔 (秒)
                        </span>
                        <div className="flex items-center gap-3 w-full">
                            <input 
                                type="number" 
                                value={simulationForm.intervalRange?.min ?? ''}
                                onChange={(e) => handleSimChange('intervalRange', 'min', e.target.value)}
                                onBlur={handleSimBlur}
                                className="w-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-inner"
                                placeholder="Min"
                            />
                            <span className="text-[var(--glass-text-tertiary)] font-bold">-</span>
                            <input 
                                type="number" 
                                value={simulationForm.intervalRange?.max ?? ''}
                                onChange={(e) => handleSimChange('intervalRange', 'max', e.target.value)}
                                onBlur={handleSimBlur}
                                className="w-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-inner"
                                placeholder="Max"
                            />
                        </div>
                    </div>
                </div>
            </div>

        {/* Maintenance Settings Modal */}
        {isSettingsOpen && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setIsSettingsOpen(false); }}>
                <div className="glass rounded-2xl p-6 w-full max-w-md border border-[var(--glass-border-outer)] shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                    <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                        <Settings size={20} />
                        维护信息配置
                    </h3>
                    
                    <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
                        {/* Active State Settings */}
                        <div className="bg-green-500/5 p-4 rounded-xl border border-green-500/10">
                            <h4 className="text-sm font-bold text-green-500 mb-3 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                正常运行状态配置
                            </h4>
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">主标题</label>
                                        <input 
                                            type="text" 
                                            value={activeMessageForm.title}
                                            onChange={(e) => setActiveMessageForm({...activeMessageForm, title: e.target.value})}
                                            className="w-full glass-input p-2 rounded-lg text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">副标题标签</label>
                                        <input 
                                            type="text" 
                                            value={activeMessageForm.subTitle}
                                            onChange={(e) => setActiveMessageForm({...activeMessageForm, subTitle: e.target.value})}
                                            className="w-full glass-input p-2 rounded-lg text-sm"
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">平均时间 (分钟)</label>
                                        <input 
                                            type="text" 
                                            value={activeMessageForm.avgTime}
                                            onChange={(e) => setActiveMessageForm({...activeMessageForm, avgTime: e.target.value})}
                                            className="w-full glass-input p-2 rounded-lg text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">系统负载</label>
                                        <input 
                                            type="text" 
                                            value={activeMessageForm.load}
                                            onChange={(e) => setActiveMessageForm({...activeMessageForm, load: e.target.value})}
                                            className="w-full glass-input p-2 rounded-lg text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">成功率 (%)</label>
                                        <input 
                                            type="text" 
                                            value={activeMessageForm.successRate}
                                            onChange={(e) => setActiveMessageForm({...activeMessageForm, successRate: e.target.value})}
                                            className="w-full glass-input p-2 rounded-lg text-sm"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Maintenance State Settings */}
                        <div className="bg-red-500/5 p-4 rounded-xl border border-red-500/10">
                            <h4 className="text-sm font-bold text-red-500 mb-3 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                维护状态配置
                            </h4>
                            <div className="space-y-3">
                                <div>
                                    <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">维护标题</label>
                                    <input 
                                        type="text" 
                                        value={maintenanceForm.title}
                                        onChange={(e) => setMaintenanceForm({...maintenanceForm, title: e.target.value})}
                                        className="w-full glass-input p-2 rounded-lg text-sm"
                                        placeholder="例如：充值系统维护中"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">维护公告内容</label>
                                    <textarea 
                                        value={maintenanceForm.message}
                                        onChange={(e) => setMaintenanceForm({...maintenanceForm, message: e.target.value})}
                                        className="w-full glass-input p-2 rounded-lg min-h-[80px] text-sm"
                                        placeholder="输入详细的维护说明..."
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-[var(--glass-text-secondary)] font-bold mb-1 block">预计恢复时间</label>
                                    <input 
                                        type="text" 
                                        value={maintenanceForm.estimatedTime}
                                        onChange={(e) => setMaintenanceForm({...maintenanceForm, estimatedTime: e.target.value})}
                                        className="w-full glass-input p-2 rounded-lg text-sm"
                                        placeholder="例如：待定通知"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3 mt-6 pt-4 border-t border-[var(--glass-border-outer)]">
                        <button 
                            onClick={() => setIsSettingsOpen(false)}
                            className="flex-1 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] font-bold transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={handleSaveSettings}
                            className="flex-1 py-2.5 rounded-xl bg-blue-500 text-white hover:bg-blue-600 font-bold shadow-lg shadow-blue-500/30 transition-colors"
                        >
                            保存配置
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* Virtual Queue Range Card */}
        <div className="glass-panel p-6 border border-[var(--glass-border-outer)] rounded-2xl col-span-1 md:col-span-2 lg:col-span-2 flex flex-col relative overflow-hidden min-h-[300px] h-full">
             <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                <UsersIcon size={80} />
            </div>
            <div className="mb-6 z-10">
                <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mb-1 flex items-center gap-2">
                    <UsersIcon size={20} className="text-blue-500"/>
                    虚拟排位范围配置
                </h3>
                <p className="text-sm text-[var(--glass-text-secondary)]">设置不同会员等级加入队列时的初始排位随机范围，数值越大排队越靠后</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 z-10">
                {/* Normal User */}
                <div className="group relative bg-[var(--glass-bg)]/40 hover:bg-[var(--glass-bg)]/60 border border-[var(--glass-border-outer)] rounded-xl p-4 flex flex-col items-center justify-center transition-all hover:-translate-y-1 hover:shadow-lg">
                    <div className="absolute top-2 right-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <UsersIcon size={40} />
                    </div>
                    <div className="w-10 h-10 rounded-full bg-gray-500/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <UsersIcon size={20} className="text-[var(--glass-text-secondary)]" />
                    </div>
                    <span className="text-sm font-bold text-[var(--glass-text-secondary)] uppercase mb-4 tracking-wider">普通会员</span>
                    <div className="flex items-center gap-3 w-full justify-center">
                        <input 
                            type="number" 
                            value={rangeForm.normal?.min ?? ''}
                            onChange={(e) => handleRangeChange('normal', 'min', e.target.value)}
                            onBlur={handleRangeBlur}
                            className="w-20 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-inner"
                            placeholder="Min"
                        />
                        <span className="text-[var(--glass-text-tertiary)] font-bold">-</span>
                        <input 
                            type="number" 
                            value={rangeForm.normal?.max ?? ''}
                            onChange={(e) => handleRangeChange('normal', 'max', e.target.value)}
                            onBlur={handleRangeBlur}
                            className="w-20 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all shadow-inner"
                            placeholder="Max"
                        />
                    </div>
                    <div className="mt-2 text-xs text-[var(--glass-text-tertiary)] flex flex-col items-center gap-1">
                        <span>排位范围</span>
                        <span className="font-bold text-blue-500">
                            预计等待: {getEstimatedWaitTime(rangeForm.normal?.min, rangeForm.normal?.max)}
                        </span>
                    </div>
                </div>

                {/* VIP User */}
                <div className="group relative bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex flex-col items-center justify-center transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-amber-500/5">
                    <div className="absolute top-2 right-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Gem size={40} className="text-amber-500" />
                    </div>
                    <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Gem size={20} className="text-amber-500" />
                    </div>
                    <span className="text-sm font-bold text-amber-500 uppercase mb-4 tracking-wider flex items-center gap-1">
                        VIP 会员
                    </span>
                    <div className="flex items-center gap-3 w-full justify-center">
                        <input 
                            type="number" 
                            value={rangeForm.vip?.min ?? ''}
                            onChange={(e) => handleRangeChange('vip', 'min', e.target.value)}
                            onBlur={handleRangeBlur}
                            className="w-20 bg-[var(--glass-bg)] border border-amber-500/30 rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all shadow-inner"
                            placeholder="Min"
                        />
                        <span className="text-amber-500/50 font-bold">-</span>
                        <input 
                            type="number" 
                            value={rangeForm.vip?.max ?? ''}
                            onChange={(e) => handleRangeChange('vip', 'max', e.target.value)}
                            onBlur={handleRangeBlur}
                            className="w-20 bg-[var(--glass-bg)] border border-amber-500/30 rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 outline-none transition-all shadow-inner"
                            placeholder="Max"
                        />
                    </div>
                    <div className="mt-2 text-xs text-amber-500/60 flex flex-col items-center gap-1">
                        <span>优先排位</span>
                        <span className="font-bold text-amber-500">
                            预计等待: {getEstimatedWaitTime(rangeForm.vip?.min, rangeForm.vip?.max)}
                        </span>
                    </div>
                </div>

                {/* SVIP User */}
                <div className="group relative bg-purple-500/5 hover:bg-purple-500/10 border border-purple-500/20 rounded-xl p-4 flex flex-col items-center justify-center transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-purple-500/5">
                    <div className="absolute top-2 right-2 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Crown size={40} className="text-purple-500" />
                    </div>
                    <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                        <Crown size={20} className="text-purple-500" />
                    </div>
                    <span className="text-sm font-bold text-purple-500 uppercase mb-4 tracking-wider flex items-center gap-1">
                        SVIP 至尊
                    </span>
                    <div className="flex items-center gap-3 w-full justify-center">
                        <input 
                            type="number" 
                            value={rangeForm.svip?.min ?? ''}
                            onChange={(e) => handleRangeChange('svip', 'min', e.target.value)}
                            onBlur={handleRangeBlur}
                            className="w-20 bg-[var(--glass-bg)] border border-purple-500/30 rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all shadow-inner"
                            placeholder="Min"
                        />
                        <span className="text-purple-500/50 font-bold">-</span>
                        <input 
                            type="number" 
                            value={rangeForm.svip?.max ?? ''}
                            onChange={(e) => handleRangeChange('svip', 'max', e.target.value)}
                            onBlur={handleRangeBlur}
                            className="w-20 bg-[var(--glass-bg)] border border-purple-500/30 rounded-lg px-2 py-2 text-center font-mono text-[var(--glass-text-primary)] font-bold focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all shadow-inner"
                            placeholder="Max"
                        />
                    </div>
                    <div className="mt-2 text-xs text-purple-500/60 flex flex-col items-center gap-1">
                        <span>极速排位</span>
                        <span className="font-bold text-purple-500">
                            预计等待: {getEstimatedWaitTime(rangeForm.svip?.min, rangeForm.svip?.max)}
                        </span>
                    </div>
                </div>
            </div>
        </div>
      </div>

      <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-visible shadow-lg">
        <div className="p-4 border-b border-[var(--glass-border-outer)] bg-[var(--glass-border-outer)]/30 flex justify-between items-center backdrop-blur-sm rounded-t-2xl">
          <h3 className="font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
            <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
            真实用户队列 ({filteredUsers.length})
            <span className="text-xs text-[var(--glass-text-tertiary)] font-normal ml-2 flex items-center gap-1">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                实时监控中
            </span>
          </h3>
          <button onClick={() => window.location.reload()} className="p-2 text-[var(--glass-text-secondary)] hover:text-blue-400 transition-colors">
            <RefreshCw size={16} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] font-bold border-b border-[var(--glass-border-outer)]">
              <tr>
                <th className="px-4 py-4 w-[10%]">订单ID</th>
                <th className="px-4 py-4 w-[8%]">用户ID</th>
                <th className="px-4 py-4 w-[10%]">用户名</th>
                <th className="px-4 py-4 w-[12%]">充值账号</th>
                <th className="px-4 py-4 w-[15%]">商品名称</th>
                <th className="px-4 py-4 w-[10%]">排位</th>
                <th className="px-4 py-4 w-[15%]">加入时间</th>
                <th className="px-4 py-4 w-[20%] text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border-outer)]">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12">
                    <div className="flex flex-col items-center justify-center text-center text-[var(--glass-text-tertiary)]">
                        <div className="w-16 h-16 bg-[var(--glass-border-outer)] rounded-full flex items-center justify-center mb-3">
                            <Play size={24} className="ml-1 opacity-50"/>
                        </div>
                        <p className="font-bold text-[var(--glass-text-secondary)]">当前没有真实用户在排队</p>
                        <p className="text-xs mt-2 max-w-xs mx-auto opacity-70">
                            所有用户（包括VIP会员及购买会员的订单）都会在此列表显示。
                        </p>
                        <p className="text-xs mt-1">VIP会员及会员订单将享有优先排位</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-[var(--glass-border-outer)] transition-colors group">
                    <td className="px-4 py-4 w-[10%] font-mono text-sm text-[var(--glass-text-secondary)] whitespace-nowrap overflow-hidden text-ellipsis">
                        {user.orderId ? (
                            <div className="text-blue-400 font-bold truncate">#{user.orderId}</div>
                        ) : (
                             // Fallback to extract from ID if it follows order_ pattern
                            user.id && String(user.id).startsWith('order_') ? (
                                <div className="text-blue-400 font-bold truncate">#{String(user.id).replace('order_', '')}</div>
                            ) : (
                                <div className="opacity-50 truncate">#{user.id}</div>
                            )
                        )}
                    </td>
                    <td className="px-4 py-4 w-[8%] font-mono text-sm text-[var(--glass-text-secondary)] whitespace-nowrap overflow-hidden text-ellipsis">
                        {(() => {
                            const order = allOrders.find(o => String(o.id) === String(user.orderId));
                            const realUserId = order?.userId || user.userId || '-';
                            return (
                                <div className="text-xs font-bold font-mono bg-[var(--glass-border-outer)]/50 px-2 py-1 rounded text-[var(--glass-text-primary)] inline-block" title={realUserId}>
                                    {realUserId}
                                </div>
                            );
                        })()}
                    </td>
                    <td className="px-4 py-4 w-[10%]">
                        <div className="flex items-center gap-2 max-w-full">
                            {user.vipLevel === 'svip' ? <Crown size={14} className="text-purple-400 shrink-0" /> : 
                             user.vipLevel === 'vip' ? <Gem size={14} className="text-yellow-400 shrink-0" /> : null}
                            <span className={`font-bold truncate ${
                                user.vipLevel === 'svip' ? 'text-purple-400' :
                                user.vipLevel === 'vip' ? 'text-yellow-400' : 'text-[var(--glass-text-primary)]'
                            }`}>{user.name}</span>
                        </div>
                    </td>
                    <td className="px-4 py-4 w-[12%] font-mono text-sm text-[var(--glass-text-primary)] font-bold whitespace-nowrap overflow-hidden text-ellipsis">
                         {editingUser === user.id ? (
                            <input 
                                type="text" 
                                value={editForm.accountId || ''}
                                onChange={(e) => setEditForm({ ...editForm, accountId: e.target.value })}
                                className="w-full glass-input py-1 px-2 text-sm font-mono"
                                placeholder="充值账号"
                            />
                         ) : (
                            (() => {
                            // Try to get accountId from Queue API first (backend updated)
                            let accountId = user.accountId;
                            let productName = user.productName;
                            
                            // Fallback to Order Context
                            const order = allOrders.find(o => String(o.id) === String(user.orderId));
                            if (!accountId && order) {
                                accountId = order.account_id || order.accountId;
                            }
                            if (!productName && order) {
                                productName = order.productName;
                            }
                            
                            if (!accountId) return '-';
                            
                            // Try to get label from product name
                            let accountLabel = '充值';
                            if (productName) {
                                // Simple extraction if product name contains platform
                                if (productName.includes('抖音')) accountLabel = '抖音';
                                else if (productName.includes('快手')) accountLabel = '快手';
                                else accountLabel = productName;
                            }
                            
                            return (
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-xs text-[var(--glass-text-secondary)] font-bold opacity-80">{accountLabel}账号</span>
                                    <div className="flex flex-col gap-1">
                                        {accountId.includes(';') ? (
                                            accountId.split(';').map((acc, idx) => (
                                                <span key={idx} className="text-xs font-black tracking-wide truncate" title={acc.trim()}>{acc.trim()}</span>
                                            ))
                                        ) : (
                                            <span className="text-lg font-black tracking-wide truncate" title={accountId}>{accountId}</span>
                                        )}
                                    </div>
                                </div>
                            );
                         })()
                         )}
                    </td>
                    <td className="px-4 py-4 w-[15%]">
                        {(() => {
                            // Use direct productName from Queue API if available
                            let productName = user.productName;
                            const order = allOrders.find(o => String(o.id) === String(user.orderId));
                            
                            if (!productName && order) {
                                productName = order.productName || user.productName || '-';
                            }
                            if (!productName) productName = '-';
                            
                            const product = products?.find(p => p.id === order?.productId || p.name === productName);
                            const category = product && categories?.find(c => c.id === product.categoryId);
                            
                            let displayIcon = <span className="text-lg shrink-0">📦</span>;
                            if (category && category.icon) {
                                displayIcon = <img src={category.icon} alt={category.name} className="w-6 h-6 rounded-md object-cover bg-white/5 shrink-0" />;
                            } else if (product && (product.icon || product.iconUrl)) {
                                displayIcon = <img src={product.icon || product.iconUrl} alt={product.name} className="w-6 h-6 rounded-md object-cover bg-white/5 shrink-0" />;
                            } else {
                                if (productName.includes('SVIP') || productName.includes('至尊')) {
                                    displayIcon = <span className="text-lg shrink-0">👑</span>;
                                } else if (productName.includes('VIP') || productName.includes('会员')) {
                                    displayIcon = <span className="text-lg shrink-0">💎</span>;
                                }
                            }
                            
                            // Check for merged order items (fallback to order context)
                            let orderItems = [];
                            try {
                                if (order?.items) {
                                    orderItems = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
                                }
                            } catch (e) { console.error('Failed to parse order items', e); }
                            
                            const isMergedOrder = Array.isArray(orderItems) && orderItems.length > 0;
                            
                            return (
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-center gap-2 max-w-full">
                                        {isMergedOrder && orderItems[0]?.displayImage ? (
                                             <img src={orderItems[0].displayImage} alt="Product" className="w-6 h-6 rounded-md object-cover bg-white/5 shrink-0" />
                                        ) : (
                                             displayIcon
                                        )}
                                        <div className="text-sm font-bold text-[var(--glass-text-primary)] truncate" title={productName}>
                                            {productName}
                                        </div>
                                    </div>
                                    {isMergedOrder && (
                                        <div className="flex flex-col gap-0.5 ml-8">
                                            {orderItems.map((item, idx) => (
                                                <div key={idx} className="text-[10px] text-[var(--glass-text-secondary)] flex items-center gap-1 opacity-80">
                                                    <span className="w-1 h-1 rounded-full bg-[var(--glass-text-tertiary)]"></span>
                                                    <span>{item.name} x{item.quantity}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })()}
                    </td>
                    <td className="px-4 py-4 w-[10%]">
                      {editingUser === user.id ? (
                        <input 
                          type="number" 
                          value={editForm.position}
                          onChange={(e) => setEditForm({ ...editForm, position: e.target.value })}
                          className="w-full glass-input py-1 px-2 text-center"
                          autoFocus
                        />
                      ) : (
                        <div className="flex flex-col">
                            {user.status === 'recharging' ? (
                                <span className="font-black text-sm text-green-500 animate-pulse flex items-center gap-1">
                                    <Loader2 size={14} className="animate-spin" />
                                    充值中
                                </span>
                            ) : (
                                <span className={`font-black text-lg ${
                                    (user.displayPosition || user.position) <= 5 ? 'text-red-600 animate-pulse drop-shadow-[0_0_8px_rgba(220,38,38,0.5)]' :
                                    (user.displayPosition || user.position) <= 20 ? 'text-orange-500' :
                                    (user.displayPosition || user.position) <= 50 ? 'text-yellow-500' : 'text-blue-500'
                                }`}>#{user.displayPosition !== undefined ? user.displayPosition : user.position}</span>
                            )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 w-[15%] text-[var(--glass-text-secondary)] font-mono text-sm whitespace-nowrap">
                      <div className="text-sm font-mono font-bold text-[var(--glass-text-primary)]">
                        {new Date(user.joinTime).toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-')}
                      </div>
                    </td>
                    <td className="px-4 py-4 w-[20%] text-right">
                      <div className="flex justify-end gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                      {editingUser === user.id ? (
                        <button onClick={() => handleSave(user.id)} className="p-2 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white rounded-lg transition-colors shadow-sm">
                          <Save size={16} />
                        </button>
                      ) : (
                        <button onClick={() => handleEdit(user)} className="p-2 bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white rounded-lg transition-colors shadow-sm" title="修改位置">
                          <Edit size={16} />
                        </button>
                      )}
                      {user.status === 'recharging' ? (
                          <>
                            <button 
                                onClick={() => handleCompleteClick(user)}
                                className="p-2 bg-green-500/10 text-green-500 hover:bg-green-500 hover:text-white rounded-lg transition-colors shadow-sm"
                                title="完成订单"
                            >
                                <CheckCircle size={16} />
                            </button>
                            <button 
                                onClick={() => handleFailClick(user)}
                                className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors shadow-sm"
                                title="充值失败"
                            >
                                <AlertCircle size={16} />
                            </button>
                            <button 
                                onClick={() => handleCancelRecharging(user)}
                                className="p-2 bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500 hover:text-white rounded-lg transition-colors shadow-sm"
                                title="取消充值状态"
                            >
                                <X size={16} />
                            </button>
                          </>
                      ) : (
                          <button 
                            onClick={() => handleStartRecharging(user)}
                            className="p-2 bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white rounded-lg transition-colors shadow-sm"
                            title="开始充值"
                          >
                            <Play size={16} />
                          </button>
                      )}
                      <button 
                        onClick={() => setDeletingUser(user)}
                        className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors shadow-sm"
                        title="踢出队列"
                      >
                        <Trash2 size={16} />
                      </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row justify-end items-center gap-8 px-4 py-4 border-t border-[var(--glass-border-outer)] relative z-50">
            <div className="flex items-center gap-3">
                <span className="text-sm text-[var(--glass-text-secondary)] whitespace-nowrap">每页显示</span>
                <div className="w-20">
                    <CustomSelect 
                        value={pageSize}
                        onChange={(e) => {
                            setPageSize(Number(e.target.value));
                            setCurrentPage(1);
                        }}
                        options={[
                            { value: 10, label: '10' },
                            { value: 20, label: '20' },
                            { value: 50, label: '50' }
                        ]}
                        size="compact"
                    />
                </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-[var(--glass-text-secondary)]">
                <span>第</span>
                <input
                    type="text"
                    value={currentPage}
                    onChange={(e) => {
                        const val = e.target.value;
                        if (val === '') {
                            setCurrentPage('');
                            return;
                        }
                        const num = Number(val);
                        if (!isNaN(num)) {
                            const maxPage = totalPages;
                            if (num > maxPage) {
                                setCurrentPage(maxPage);
                            } else {
                                setCurrentPage(num);
                            }
                        }
                    }}
                    onBlur={() => {
                        if (currentPage === '' || currentPage === 0) {
                            setCurrentPage(1);
                        }
                    }}
                    className="h-9 w-9 text-center bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-lg font-bold text-[var(--glass-text-primary)] shadow-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all select-all cursor-text"
                />
                <span>页，共 {totalPages} 页</span>
            </div>

            <div className="flex items-center gap-2">
                <button 
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                    title="首页"
                >
                    <ChevronsLeft size={16} />
                </button>
                <button 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                    title="上一页"
                >
                    <ChevronLeft size={16} />
                </button>
                
                <button 
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                    title="下一页"
                >
                    <ChevronRight size={16} />
                </button>
                <button 
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages || totalPages === 0}
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-[var(--glass-text-primary)] disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm"
                    title="末页"
                >
                    <ChevronsRight size={16} />
                </button>
            </div>
        </div>
      </div>

        {/* Completion Modal */}
        {completingUser && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setCompletingUser(null); }}>
                <div className="glass rounded-2xl p-6 w-full max-w-md border border-[var(--glass-border-outer)] shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                    <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                        <CheckCircle size={20} className="text-green-500" />
                        完成订单充值
                    </h3>
                    <p className="text-sm text-[var(--glass-text-secondary)] mb-4">
                        您可以上传充值完成的截图证明，供用户查看（可选）。
                    </p>
                    
                    <div className="mb-6">
                        <label className="block text-sm font-bold text-[var(--glass-text-secondary)] mb-2">充值截图 (可选)</label>
                        <div className="w-full aspect-video rounded-xl border-2 border-dashed border-[var(--glass-border-outer)] flex flex-col items-center justify-center relative overflow-hidden group hover:border-blue-500/50 transition-colors bg-[var(--glass-bg)]/30">
                            {completionImage ? (
                                <>
                                    <img src={completionImage} alt="Preview" className="w-full h-full object-contain" />
                                    <button 
                                        onClick={() => setCompletionImage(null)}
                                        className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                                    >
                                        <X size={16} />
                                    </button>
                                </>
                            ) : (
                                <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center text-[var(--glass-text-tertiary)] hover:text-blue-500 transition-colors">
                                    <Upload size={32} className="mb-2" />
                                    <span className="text-sm font-bold">点击上传截图</span>
                                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                </label>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-3 pt-2 border-t border-[var(--glass-border-outer)]">
                        <button 
                            onClick={() => setCompletingUser(null)}
                            className="flex-1 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] font-bold transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={confirmComplete}
                            className="flex-1 py-2.5 rounded-xl bg-green-500 text-white hover:bg-green-600 font-bold shadow-lg shadow-green-500/30 transition-colors flex items-center justify-center gap-2"
                        >
                            <CheckCircle size={18} />
                            确认完成
                        </button>
                    </div>
                </div>
            </div>
        )}

        {/* Failure Modal */}
        {failingUser && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setFailingUser(null); }}>
                <div className="glass rounded-2xl p-6 w-full max-w-md border border-[var(--glass-border-outer)] shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                    <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                        <AlertCircle size={20} className="text-red-500" />
                        标记充值失败
                    </h3>
                    
                    <div className="mb-6">
                        <label className="block text-sm font-bold text-[var(--glass-text-secondary)] mb-2">失败原因</label>
                        <textarea 
                            value={failureReason}
                            onChange={(e) => setFailureReason(e.target.value)}
                            className="w-full glass-input p-3 rounded-xl min-h-[100px] text-sm"
                            placeholder="请输入充值失败的具体原因（如：账号错误、无法充值等）..."
                            autoFocus
                        />
                    </div>

                    <div className="flex gap-3 pt-2 border-t border-[var(--glass-border-outer)]">
                        <button 
                            onClick={() => setFailingUser(null)}
                            className="flex-1 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] font-bold transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={confirmFail}
                            disabled={!failureReason.trim()}
                            className="flex-1 py-2.5 rounded-xl bg-red-500 text-white hover:bg-red-600 font-bold shadow-lg shadow-red-500/30 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            <AlertCircle size={18} />
                            确认失败
                        </button>
                    </div>
                </div>
            </div>
        )}
        {/* Delete Confirmation Modal */}
        {deletingUser && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setDeletingUser(null); }}>
                <div className="glass rounded-2xl p-6 w-full max-w-sm border border-[var(--glass-border-outer)] shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                    <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                        <Trash2 size={20} className="text-red-500" />
                        确认踢出队列
                    </h3>
                    <p className="text-sm text-[var(--glass-text-secondary)] mb-6">
                        您确定要将用户 <span className="font-bold text-[var(--glass-text-primary)]">{deletingUser.name}</span> (ID: {deletingUser.id}) 移出等待队列吗？此操作无法撤销。
                    </p>
                    
                    <div className="flex gap-3">
                        <button 
                            onClick={() => setDeletingUser(null)}
                            className="flex-1 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] font-bold transition-colors"
                        >
                            取消
                        </button>
                        <button 
                            onClick={confirmDelete}
                            className="flex-1 py-2.5 rounded-xl bg-red-500 text-white hover:bg-red-600 font-bold shadow-lg shadow-red-500/30 transition-colors"
                        >
                            确认踢出
                        </button>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default QueueManagementTab;
