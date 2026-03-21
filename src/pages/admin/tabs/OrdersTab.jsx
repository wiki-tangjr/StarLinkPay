import React, { useState } from 'react';
import { 
    Search, CheckCircle, Clock, XCircle, Image as ImageIcon,
    ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw,
    SlidersHorizontal, ChevronDown, Check, Trash2, RotateCcw, Loader2, Package
} from 'lucide-react';
import CustomSelect from '../components/CustomSelect';
import { useUI } from '../../../context/UIContext';

const OrdersTab = ({ ordersDb, setOrdersDb, usersDb, setUsersDb, logAdminAction, products, categories, readOnly = false }) => {
    const { toast } = useUI();

    // Helper to safely parse items
    const safeParseItems = (items) => {
        if (!items) return [];
        if (Array.isArray(items)) return items;
        if (typeof items === 'string') {
            try {
                return JSON.parse(items);
            } catch (e) {
                return [];
            }
        }
        return [];
    };


    // Local State
    const [orderSearchTerm, setOrderSearchTerm] = useState('');
    const [filters, setFilters] = useState({ status: 'all', type: 'all' });
    const [viewingImage, setViewingImage] = useState(null);
    const [viewingItems, setViewingItems] = useState(null); // State for viewing order items
    const [rejectingOrder, setRejectingOrder] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [isRefreshing, setIsRefreshing] = useState(false);
    
    // UI State
    const [showFilterMenu, setShowFilterMenu] = useState(false);
    const [selectedOrderIds, setSelectedOrderIds] = useState(new Set());
    const [showActionMenu, setShowActionMenu] = useState(false);

    // Pagination State
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);

    // Helper to get token
    const getToken = () => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; site_admin_token=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            const token = getToken();
            const res = await fetch('/api/orders', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const latestOrders = await res.json();
                setOrdersDb(latestOrders);
                toast.success('刷新成功');
            } else {
                throw new Error('Failed to fetch');
            }
        } catch(e) {
            console.error('Refresh failed', e);
            toast.error('刷新失败');
        }
        setTimeout(() => setIsRefreshing(false), 500);
    };

    const handleUpdateOrderStatus = async (orderId, newStatus, reason = '') => {
        console.log(`[OrdersTab] Updating order ${orderId} to ${newStatus}`);
        const order = ordersDb.find(o => o.id === orderId);
        if (!order) {
            console.error(`[OrdersTab] Order ${orderId} not found in local DB`);
            return;
        }
    
        if (order.status === newStatus && newStatus !== 'failed') return;
    
        const updatedOrderData = { ...order, status: newStatus };
        if (newStatus === 'failed' && reason) {
            updatedOrderData.rejectionReason = reason;
        }

        try {
            const token = getToken();
            console.log(`[OrdersTab] Token found:`, !!token);
            
            // 1. Update Order in Backend
            const res = await fetch(`/api/orders/${orderId}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updatedOrderData)
            });

            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Failed to update order');
            }

            // 2. Update Local State
            const newOrdersDb = ordersDb.map(o => o.id === orderId ? updatedOrderData : o);
            setOrdersDb(newOrdersDb);
            
            logAdminAction('update', 'order', `更新订单 #${orderId} 状态为 ${newStatus} ${reason ? `(原因: ${reason})` : ''}`);
        
            // If Approved (success), backend handles balance recharge and VIP upgrade automatically.
            // We just notify success here.

            toast.success('订单状态更新成功');
        } catch (e) {
            console.error('[OrdersTab] Update failed:', e);
            toast.error(`操作失败: ${e.message}`);
        }
    };

    const confirmRejection = () => {
        if (!rejectingOrder) return;
        handleUpdateOrderStatus(rejectingOrder.id, 'failed', rejectionReason || '管理员拒绝');
        setRejectingOrder(null);
        setRejectionReason('');
    };

    // --- Batch Actions ---
    const handleSelectAll = (e, filteredOrders) => {
        if (e.target.checked) {
            setSelectedOrderIds(new Set(filteredOrders.map(o => o.id)));
        } else {
            setSelectedOrderIds(new Set());
        }
    };

    const handleSelectOrder = (id) => {
        const newSelected = new Set(selectedOrderIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedOrderIds(newSelected);
    };

    const handleBatchStatusChange = async (status) => {
        if (selectedOrderIds.size === 0) return toast.warning('请先选择订单');
        if (!window.confirm(`确定将选中的 ${selectedOrderIds.size} 个订单标记为${status === 'success' ? '通过' : '拒绝'}吗？`)) return;

        // Process one by one to trigger side effects
        for (const id of selectedOrderIds) {
            await handleUpdateOrderStatus(id, status, status === 'failed' ? '批量拒绝' : '');
        }

        setSelectedOrderIds(new Set());
        setShowActionMenu(false);
        toast.success('批量操作完成');
    };

    const handleBatchDelete = async () => {
        if (selectedOrderIds.size === 0) return toast.warning('请先选择订单');
        if (!window.confirm(`确定删除选中的 ${selectedOrderIds.size} 个订单吗？此操作不可恢复！`)) return;

        try {
            const token = getToken();
            await Promise.all(Array.from(selectedOrderIds).map(id => fetch(`/api/orders/${id}`, { 
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            })));
            
            const newOrdersDb = ordersDb.filter(o => !selectedOrderIds.has(o.id));
            setOrdersDb(newOrdersDb);
            
            setSelectedOrderIds(new Set());
            setShowActionMenu(false);
            toast.success('批量删除成功');
        } catch (e) {
            console.error(e);
            toast.error('删除失败');
        }
    };

    // --- Render Logic ---
    const filteredOrders = (Array.isArray(ordersDb) ? ordersDb : []).filter(o => {
        const matchesStatus = filters.status === 'all' || o.status === filters.status;
        
        let matchesType = true;
        if (filters.type !== 'all') {
            if (filters.type === 'product') {
                // Not balance recharge and not VIP
                const isRecharge = String(o.productId).startsWith('recharge-') || o.productName === '在线充值余额';
                const isVip = o.productName && (o.productName.includes('VIP') || o.productName.includes('会员'));
                matchesType = !isRecharge && !isVip;
            } else if (filters.type === 'balance') {
                matchesType = String(o.productId).startsWith('recharge-') || o.productName === '在线充值余额';
            } else if (filters.type === 'vip') {
                matchesType = o.productName && (o.productName.includes('VIP') || o.productName.includes('会员'));
            }
        }

        // Add optional chaining and default empty string to prevent crash
        const matchesSearch = (o.id?.toString() || '').includes(orderSearchTerm) || 
                              (o.username || '').toLowerCase().includes(orderSearchTerm.toLowerCase());
        return matchesStatus && matchesType && matchesSearch;
    });

    // Sort by created time descending (newest first)
    const sortedOrders = [...filteredOrders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Reset page when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [orderSearchTerm, filters, pageSize]);

    const totalPages = Math.ceil(sortedOrders.length / pageSize) || 1;
    const paginatedOrders = sortedOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    return (
        <div className="space-y-6 animate-fade-in relative" onClick={() => { setShowFilterMenu(false); setShowActionMenu(false); }}>
            <div>
                <h2 className="text-3xl font-bold text-[var(--glass-text-primary)]">订单管理</h2>
                <p className="text-[var(--glass-text-secondary)] mt-1">查看和管理所有充值订单</p>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="p-1.5 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-full flex items-center shadow-sm gap-2">
                    <button 
                        onClick={handleRefresh} 
                        className={`flex-none flex items-center justify-center w-10 h-10 rounded-full bg-white text-[var(--glass-text-secondary)] hover:text-blue-500 transition-all shadow-[0_4px_14px_0_rgba(0,0,0,0.05)] hover:shadow-[0_6px_20px_0_rgba(0,118,255,0.1)] hover:-translate-y-0.5 active:translate-y-0 border border-transparent hover:border-blue-100`}
                        title="刷新列表"
                    >
                        <RefreshCw size={20} className={isRefreshing ? 'animate-spin' : ''} strokeWidth={2.5} />
                    </button>
                    
                    <div className="h-6 w-px bg-[var(--glass-border-outer)] mx-1"></div>

                    <div className="relative w-64 mr-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--glass-text-tertiary)] pointer-events-none" size={16} />
                        <input 
                        type="text" 
                        placeholder="搜索订单号/用户..." 
                        className="w-full bg-transparent border-none h-9 pl-9 pr-4 text-sm focus:ring-0 focus:outline-none placeholder-[var(--glass-text-tertiary)] text-[var(--glass-text-primary)]"
                        value={orderSearchTerm}
                        onChange={(e) => setOrderSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className="h-6 w-px bg-[var(--glass-border-outer)] mx-1"></div>

                    <div className="relative">
                        <button 
                            onClick={(e) => { e.stopPropagation(); setShowFilterMenu(!showFilterMenu); setShowActionMenu(false); }}
                            className={`flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-bold transition-all ${showFilterMenu ? 'text-blue-500 bg-blue-50' : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--glass-border-outer)]/50'}`}
                        >
                            <SlidersHorizontal size={16} strokeWidth={2.5} /> <span className="hidden sm:inline">筛选</span>
                        </button>
                        {/* Filter Menu Dropdown */}
                        {showFilterMenu && (
                            <div 
                                onClick={(e) => e.stopPropagation()} 
                                className="absolute top-full right-0 mt-4 w-56 glass-panel border border-[var(--glass-border-outer)] rounded-xl shadow-[var(--glass-shadow-lg)] z-50 py-1 animate-fade-in-up overflow-visible bg-white dark:bg-[#1e1e24]"
                            >
                                <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--glass-border-outer)] mb-1">
                                    <span className="text-sm font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">筛选条件</span>
                                    <button onClick={() => {
                                        setFilters({ status: 'all', type: 'all' });
                                        setOrderSearchTerm('');
                                        setShowFilterMenu(false);
                                    }} className="text-sm font-medium text-blue-500 hover:text-blue-400 transition-colors">重置</button>
                                </div>
                                
                                <div className="space-y-1 p-1">
                                    <div className="px-2 py-1">
                                        <label className="block text-xs font-bold text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wide">状态</label>
                                        <div className="relative z-20">
                                            <CustomSelect 
                                                value={filters.status}
                                                onChange={(e) => setFilters({...filters, status: e.target.value})}
                                                options={[
                                                    { value: "all", label: "全部状态" },
                                                    { value: "review", label: "待审核" },
                                                    { value: "pending", label: "待审核" },
                                                    { value: "processing", label: "处理中" },
                                                    { value: "recharging", label: "充值中" },
                                                    { value: "success", label: "已完成" },
                                                    { value: "failed", label: "失败" }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                    <div className="px-2 py-1">
                                        <label className="block text-xs font-bold text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wide">类型</label>
                                        <div className="relative z-10">
                                            <CustomSelect 
                                                value={filters.type}
                                                onChange={(e) => setFilters({...filters, type: e.target.value})}
                                                options={[
                                                    { value: "all", label: "全部类型" },
                                                    { value: "product", label: "商品订单" },
                                                    { value: "balance", label: "余额充值" },
                                                    { value: "vip", label: "会员开通" }
                                                ]}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {!readOnly && (
                        <>
                            <div className="h-6 w-px bg-[var(--glass-border-outer)] mx-1"></div>
                            <div className="relative mr-1">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setShowActionMenu(!showActionMenu); setShowFilterMenu(false); }}
                                    className={`flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-bold transition-all ${showActionMenu ? 'text-blue-500 bg-blue-50' : 'text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] hover:bg-[var(--glass-border-outer)]/50'}`}
                                >
                                    <span className="hidden sm:inline">批量操作</span> <ChevronDown size={16} strokeWidth={2.5} className={`transition-transform duration-200 ${showActionMenu ? 'rotate-180' : ''}`} />
                                </button>
                                {showActionMenu && (
                                    <div 
                                        onClick={(e) => e.stopPropagation()} 
                                        className="absolute top-full right-0 mt-4 w-48 glass-panel border border-[var(--glass-border-outer)] rounded-xl shadow-[var(--glass-shadow-lg)] z-50 py-1 animate-fade-in-up overflow-hidden bg-white dark:bg-[#1e1e24]"
                                    >
                                        <div className="px-3 py-2 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider border-b border-[var(--glass-border-outer)] mb-1">
                                            选中 {selectedOrderIds.size} 项
                                        </div>
                                        <button onClick={() => handleBatchStatusChange('success')} disabled={selectedOrderIds.size === 0} className="w-full text-left px-4 py-2.5 text-sm text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-green-400 flex items-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                            <CheckCircle size={16} /> 批量通过
                                        </button>
                                        <button onClick={() => handleBatchStatusChange('failed')} disabled={selectedOrderIds.size === 0} className="w-full text-left px-4 py-2.5 text-sm text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)] hover:text-red-400 flex items-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                            <XCircle size={16} /> 批量拒绝
                                        </button>
                                        <div className="h-px bg-[var(--glass-border-outer)] my-1"></div>
                                        <button onClick={handleBatchDelete} disabled={selectedOrderIds.size === 0} className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                            <Trash2 size={16} /> 删除订单
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-[var(--glass-bg-color)]/50 backdrop-blur-sm border-b border-[var(--glass-border-outer)]">
                    <tr>
                    <th className="p-4 w-10">
                        <div className="relative flex items-center justify-center">
                            <input 
                                type="checkbox" 
                                className="peer appearance-none w-4 h-4 border border-[var(--glass-border-outer)] rounded bg-[var(--glass-bg)] checked:bg-blue-500 checked:border-blue-500 transition-all cursor-pointer"
                                onChange={(e) => {
                                    handleSelectAll(e, filteredOrders);
                                }}
                                checked={selectedOrderIds.size > 0 && selectedOrderIds.size === filteredOrders.length}
                            />
                            <Check size={10} className="absolute text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={4} />
                        </div>
                    </th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">订单号</th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">用户</th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">商品详情</th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">支付金额</th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">状态</th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">凭证</th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">提交时间</th>
                    <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider text-right">操作</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[var(--glass-border-outer)] bg-[var(--glass-card-bg)]">
                    {paginatedOrders.map(o => (
                    <tr key={o.id} className={`hover:bg-[var(--glass-border-outer)]/50 transition-all duration-200 group ${selectedOrderIds.has(o.id) ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`}>
                        <td className="p-4">
                            <div className="relative flex items-center justify-center">
                                <input 
                                    type="checkbox" 
                                    className="peer appearance-none w-4 h-4 border border-[var(--glass-border-outer)] rounded bg-[var(--glass-bg)] checked:bg-blue-500 checked:border-blue-500 transition-all cursor-pointer"
                                    checked={selectedOrderIds.has(o.id)}
                                    onChange={() => handleSelectOrder(o.id)}
                                />
                                <Check size={10} className="absolute text-white pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" strokeWidth={4} />
                            </div>
                        </td>
                        <td className="p-4">
                            <span className="font-mono text-[var(--glass-text-primary)] font-bold text-sm tracking-tight">#{o.id}</span>
                        </td>
                        <td className="p-4">
                            <div className="flex flex-col">
                                <span className="font-bold text-[var(--glass-text-primary)] text-sm">{o.username}</span>
                                <span className="text-[10px] text-[var(--glass-text-tertiary)] font-mono mt-0.5">ID: {o.userId}</span>
                            </div>
                        </td>
                        <td className="p-4">
                            {(() => {
                                const product = products?.find(p => p.id === o.productId || p.name === o.productName);
                                const category = product && categories?.find(c => c.id === product.categoryId);
                                return (
                                    <div className="flex items-start gap-3">
                                        <div className="w-9 h-9 rounded-lg bg-[var(--glass-border-outer)] flex items-center justify-center text-[var(--glass-text-tertiary)] overflow-hidden shrink-0 shadow-sm border border-white/10 p-0.5">
                                            {(() => {
                                                const item = o.items && o.items[0];
                                                let displayIcon = null;
                                                
                                                // 1. 尝试使用订单项图片
                                                if (item && item.displayImage) {
                                                    displayIcon = item.displayImage;
                                                } 
                                                // 2. 尝试使用商品图片
                                                else if (product && (product.iconUrl || product.icon)) {
                                                    displayIcon = product.iconUrl || product.icon;
                                                }
                                                // 3. 尝试使用类目图片
                                                else if (category && category.icon) {
                                                    displayIcon = category.icon;
                                                }

                                                if (displayIcon && (displayIcon.startsWith('http') || displayIcon.startsWith('data:image') || displayIcon.startsWith('/'))) {
                                                    const normalizedIcon = displayIcon.replace('http://localhost:3001', '');
                                                    return <img src={normalizedIcon} alt="Product" className="w-full h-full object-contain" />;
                                                } else if (displayIcon) {
                                                    return <span className="text-lg">{displayIcon}</span>;
                                                } else {
                                                    return <Package size={16} />;
                                                }
                                            })()}
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="font-bold text-[var(--glass-text-primary)] text-sm">{o.productName}</span>
                                            {(o.account_id || o.accountId) && (
                                                <div className="flex items-center gap-1.5 mt-1">
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] font-mono border border-[var(--glass-border-outer)]/50">
                                                        {o.account_id || o.accountId}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })()}
                        </td>
                        <td className="p-4">
                            <span className="font-mono text-[var(--glass-text-primary)] font-bold text-base">{parseFloat(o.amount).toFixed(2)} <span className="text-xs text-[var(--glass-text-tertiary)] font-normal">USDT</span></span>
                        </td>
                        <td className="p-4">
                        <div className="flex flex-col items-start gap-1">
                            <span className={`inline-flex items-center pl-2 pr-2.5 py-1 rounded-full text-xs font-bold border shadow-sm ${
                                o.status === 'success' ? 'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : 
                                o.status === 'review' ? 'bg-purple-50 text-purple-600 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20' :
                                o.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' :
                                o.status === 'processing' ? 'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20' :
                                o.status === 'recharging' ? 'bg-cyan-50 text-cyan-600 border-cyan-100 dark:bg-cyan-500/10 dark:text-cyan-400 dark:border-cyan-500/20' :
                                'bg-red-50 text-red-600 border-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
                            }`}>
                                <span className={`w-1.5 h-1.5 rounded-full mr-2 ${
                                     o.status === 'success' ? 'bg-emerald-500' : 
                                     o.status === 'review' ? 'bg-purple-500' :
                                     o.status === 'pending' ? 'bg-amber-500 animate-pulse' :
                                     o.status === 'processing' ? 'bg-blue-500' :
                                     o.status === 'recharging' ? 'bg-cyan-500' :
                                     'bg-red-500'
                                }`}></span>
                                {o.status === 'success' ? '已完成' : o.status === 'review' ? '待审核' : o.status === 'pending' ? '待审核' : o.status === 'processing' ? '处理中' : o.status === 'recharging' ? '充值中' : o.status === 'failed' ? '失败' : o.status}
                            </span>
                            {o.status === 'failed' && o.rejectionReason && (
                                <span className="text-[10px] text-red-500/80 max-w-[140px] truncate pl-1" title={o.rejectionReason}>{o.rejectionReason}</span>
                            )}
                        </div>
                        </td>
                        <td className="p-4">
                            {o.paymentScreenshot || o.proof_img ? (
                                <button 
                                onClick={() => setViewingImage(o.paymentScreenshot || o.proof_img)}
                                className="group/btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-xs font-medium text-[var(--glass-text-secondary)] hover:text-blue-600"
                                >
                                    <div className="w-4 h-4 rounded bg-blue-100 text-blue-500 flex items-center justify-center group-hover/btn:scale-110 transition-transform">
                                        <ImageIcon size={10} />
                                    </div>
                                    查看
                                </button>
                            ) : (
                                <span className="text-[var(--glass-text-tertiary)] text-xs flex items-center gap-1.5 opacity-50 px-2">
                                    -
                                </span>
                            )}
                        </td>
                        <td className="p-4">
                            <div className="flex flex-col">
                                <span className="text-[var(--glass-text-primary)] text-xs font-bold">{new Date(o.createdAt).toLocaleDateString()}</span>
                                <span className="text-[var(--glass-text-tertiary)] text-[10px] font-mono">{new Date(o.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            </div>
                        </td>
                        <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                                {(o.status === 'review' || o.status === 'pending') && (
                                    <>
                                        <button 
                                            onClick={() => handleUpdateOrderStatus(o.id, 'success')}
                                            className="group/action p-2 rounded-xl bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 dark:hover:bg-emerald-500 transition-all shadow-sm"
                                            title="通过"
                                        >
                                            <Check size={16} strokeWidth={3} className="group-hover/action:scale-110 transition-transform" />
                                        </button>
                                        <button 
                                            onClick={() => setRejectingOrder(o)}
                                            className="group/action p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-500 hover:text-white border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20 dark:hover:bg-red-500 transition-all shadow-sm"
                                            title="拒绝"
                                        >
                                            <XCircle size={16} strokeWidth={2.5} className="group-hover/action:scale-110 transition-transform" />
                                        </button>
                                    </>
                                )}
                                {o.status === 'success' && (
                                    <span className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg text-xs font-bold border border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
                                        <CheckCircle size={12} /> 已完成
                                    </span>
                                )}
                                {o.status === 'failed' && (
                                    <span className="inline-flex items-center gap-1 text-red-500 bg-red-50 px-2 py-1 rounded-lg text-xs font-bold border border-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">
                                        <XCircle size={12} /> 已拒绝
                                    </span>
                                )}
                            </div>
                        </td>
                    </tr>
                    ))}
                </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex flex-col sm:flex-row justify-end items-center gap-8 mt-6 px-4 pr-24 pb-4 relative z-50">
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
                                { value: 20, label: '20' },
                                { value: 50, label: '50' },
                                { value: 100, label: '100' }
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

            {/* Image Preview Modal */}
            {viewingImage && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => e.target === e.currentTarget && setViewingImage(null)}>
                    <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-xl shadow-2xl border border-white/10" onClick={(e) => e.stopPropagation()}>
                        <img 
                            src={(() => {
                                const url = viewingImage.replace('http://localhost:3001', '').replace('http://localhost:3000', '');
                                console.log('[OrdersTab] Preview Image URL:', url);
                                return url;
                            })()}
                            alt="Payment Proof" 
                            className="w-full h-full object-contain" 
                            onError={(e) => {
                                console.error('[OrdersTab] Image load failed:', e.target.src);
                                e.target.src = 'https://placehold.co/600x400/1e1e24/ffffff?text=Image+Load+Error';
                            }}
                        />
                        <button 
                            onClick={() => setViewingImage(null)}
                            className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
                        >
                            <XCircle size={24} />
                        </button>
                    </div>
                </div>
            )}

            {/* Items Detail Modal */}
            {viewingItems && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewingItems(null); }}>
                    <div className="glass rounded-2xl p-6 w-full max-w-lg border border-[var(--glass-border-outer)] shadow-2xl animate-scale-in" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between mb-4 pb-4 border-b border-[var(--glass-border-outer)]">
                            <h3 className="text-xl font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
                                <Package size={20} className="text-blue-500" />
                                订单商品详情
                            </h3>
                            <button 
                                onClick={() => setViewingItems(null)}
                                className="p-1 rounded-lg hover:bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] transition-colors"
                            >
                                <XCircle size={20} />
                            </button>
                        </div>
                        
                        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                            <div className="flex items-center justify-between text-sm text-[var(--glass-text-secondary)] mb-2 px-2">
                                <span>商品名称</span>
                                <span>数量</span>
                            </div>
                            {safeParseItems(viewingItems.items).map((item, idx) => (
                                <div key={idx} className="bg-[var(--glass-bg)]/50 rounded-xl p-3 border border-[var(--glass-border-outer)] flex items-center justify-between hover:bg-[var(--glass-border-outer)]/30 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-[var(--glass-border-outer)] flex items-center justify-center text-lg overflow-hidden shrink-0">
                                            {item.displayImage && (item.displayImage.startsWith('http') || item.displayImage.startsWith('data:image') || item.displayImage.startsWith('/')) ? (
                                                <img src={item.displayImage.replace('http://localhost:3001', '')} alt={item.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <span>{item.displayImage || '📦'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-bold text-[var(--glass-text-primary)] text-sm">{item.name}</div>
                                            {item.price && (
                                                <div className="text-xs text-[var(--glass-text-tertiary)]">{parseFloat(item.price).toFixed(2)} USDT</div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="font-mono font-bold text-[var(--glass-text-primary)] bg-[var(--glass-border-outer)] px-2 py-1 rounded text-sm">
                                        x{item.quantity}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-6 pt-4 border-t border-[var(--glass-border-outer)] flex justify-between items-center text-sm">
                            <span className="text-[var(--glass-text-secondary)]">共 {safeParseItems(viewingItems.items).length} 种商品</span>
                            <div className="flex items-center gap-2">
                                <span className="text-[var(--glass-text-secondary)]">总计:</span>
                                <span className="font-bold text-blue-500 text-lg">{parseFloat(viewingItems.amount).toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Rejection Modal */}
            {rejectingOrder && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => { if (e.target === e.currentTarget) { setRejectingOrder(null); setRejectionReason(''); } }}>
                    <div className="glass rounded-2xl p-6 w-full max-w-md border border-[var(--glass-border-outer)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-bold text-[var(--glass-text-primary)] mb-4">拒绝订单 #{rejectingOrder.id}</h3>
                        <p className="text-[var(--glass-text-secondary)] text-sm mb-4">请填写拒绝原因，以便用户了解情况并重新提交。</p>
                        
                        <div className="mb-4">
                            <label className="block text-sm text-[var(--glass-text-secondary)] mb-2">拒绝原因</label>
                            <textarea 
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                className="glass-input min-h-[100px]"
                                placeholder="例如: 支付截图模糊 / 金额不符 / 账号错误"
                                autoFocus
                            />
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={() => { setRejectingOrder(null); setRejectionReason(''); }} 
                                className="flex-1 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:bg-[var(--glass-border-outer)]"
                            >
                                取消
                            </button>
                            <button 
                                onClick={confirmRejection} 
                                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold shadow-lg shadow-red-500/20"
                            >
                                确认拒绝
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OrdersTab;