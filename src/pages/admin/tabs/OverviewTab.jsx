import React, { useState, useMemo } from 'react';
import { 
    Clock, DollarSign, Zap, ShoppingBag, Users, Briefcase, Package, 
    CheckCircle, Activity, ChevronRight, User, XCircle 
} from 'lucide-react';
import { 
    ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, 
    Tooltip, BarChart, Bar 
} from 'recharts';
import StatCard from '../components/StatCard';
import DateRangePicker from '../components/DateRangePicker';
import { getAvatarUrl } from '../../../utils/adminUtils';

const OverviewTab = ({ stats, ordersDb, usersDb, products, categories, setActiveTab, incomeCalculator, isAgent = false }) => {
    // Chart Date Range State
    const [incomeRange, setIncomeRange] = useState({ type: '7', start: null, end: null });
    const [userRange, setUserRange] = useState({ type: '7', start: null, end: null });
    const [showIncomePicker, setShowIncomePicker] = useState(false);
    const [showUserPicker, setShowUserPicker] = useState(false);
    const [viewingItems, setViewingItems] = useState(null);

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

    // Helper to get date range
    const getDateRange = (rangeState) => {
        const end = new Date();
        const start = new Date();
        
        if (rangeState.type === 'custom' && rangeState.start && rangeState.end) {
            return { start: rangeState.start, end: rangeState.end };
        }
        
        const days = parseInt(rangeState.type);
        start.setDate(end.getDate() - (days - 1));
        return { start, end };
    };

    // Helper to generate chart data
    const generateChartData = (start, end) => {
        const data = [];
        const curr = new Date(start);
        const last = new Date(end);
        last.setHours(23, 59, 59, 999);

        while (curr <= last) {
            data.push(new Date(curr));
            curr.setDate(curr.getDate() + 1);
        }
        return data;
    };

    const incomeChartData = useMemo(() => {
        const { start, end } = getDateRange(incomeRange);
        const dates = generateChartData(start, end);
        
        return dates.map(date => {
            const dateStr = date.toLocaleDateString('zh-CN', {month: '2-digit', day: '2-digit'}).replace(/\//g, '-');
            const dayStart = new Date(date).setHours(0,0,0,0);
            const dayEnd = new Date(date).setHours(23,59,59,999);

            const dayIncome = ordersDb
                .filter(o => o.status === 'success' && new Date(o.createdAt).getTime() >= dayStart && new Date(o.createdAt).getTime() <= dayEnd)
                .reduce((sum, o) => sum + (incomeCalculator ? incomeCalculator(o) : parseFloat(o.amount || 0)), 0);
            
            return { date: dateStr, fullDate: date.toLocaleDateString(), income: dayIncome };
        });
    }, [incomeRange, ordersDb]);

    const userChartData = useMemo(() => {
        const { start, end } = getDateRange(userRange);
        const dates = generateChartData(start, end);
        
        return dates.map(date => {
            const dateStr = date.toLocaleDateString('zh-CN', {month: '2-digit', day: '2-digit'}).replace(/\//g, '-');
            const dayStart = new Date(date).setHours(0,0,0,0);
            const dayEnd = new Date(date).setHours(23,59,59,999);

            const dayUsers = usersDb.filter(u => {
                const d = new Date(u.createdAt);
                return d.getTime() >= dayStart && d.getTime() <= dayEnd;
            }).length;
            
            return { date: dateStr, fullDate: date.toLocaleDateString(), users: dayUsers };
        });
    }, [userRange, usersDb]);

    return (
        <div className="space-y-6 md:space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h2 className="text-2xl md:text-3xl font-bold text-[var(--glass-text-primary)]">仪表盘</h2>
                <p className="text-[var(--glass-text-secondary)] mt-1 text-sm md:text-base">今日概况与核心指标监控</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-[var(--glass-text-secondary)] glass-panel px-3 py-1.5 rounded-lg border border-[var(--glass-border-outer)]">
                <Clock size={14} />
                <span>数据更新于: {new Date().toLocaleTimeString()}</span>
            </div>
            </div>

            {/* Primary Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            <StatCard 
                title={isAgent ? "总收益 (累计佣金)" : "总收入 (累计充值)"}
                value={stats.totalIncome.toFixed(2)} 
                icon={DollarSign} 
                color="green" 
                trend="历史累计" 
                subLabel="Total Income"
            />
            <StatCard 
                title="累计消费 (USDT)" 
                value={stats.accumulatedConsumption ? stats.accumulatedConsumption.toFixed(2) : "0.00"} 
                icon={ShoppingBag} 
                color="blue" 
                trend="包含会员与商品" 
                subLabel="Total Consumption"
            />
            <StatCard 
                title="当前冻结 (USDT)" 
                value={stats.currentFrozen ? stats.currentFrozen.toFixed(2) : "0.00"} 
                icon={Clock} 
                color="yellow" 
                trend="订单处理中" 
                subLabel="Frozen Balance"
            />
            <StatCard 
                title={isAgent ? "今日收益 (USDT)" : "今日收入 (USDT)"}
                value={stats.todayIncome.toFixed(2)} 
                icon={Zap} 
                color="purple" 
                trend="今日实时" 
                subLabel="Today's Revenue"
            />
            </div>

            {/* Agent & Rebate Stats Grid - Only for Admin */}
            {!isAgent && (
                <>
                    <h3 className="text-lg font-bold text-[var(--glass-text-primary)] mt-8 mb-4 flex items-center gap-2">
                        <Briefcase size={20} className="text-blue-400" />
                        代理商数据监控
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                    <StatCard 
                        title="代理商总数" 
                        value={stats.totalAgents} 
                        icon={Briefcase} 
                        color="blue" 
                        trend="活跃代理" 
                        subLabel="Total Agents"
                    />
                    <StatCard 
                        title="代理商订单" 
                        value={stats.agentOrders} 
                        icon={Package} 
                        color="blue" 
                        trend="推广订单" 
                        subLabel="Agent Orders"
                    />
                    <StatCard 
                        title="累计已返利 (USDT)" 
                        value={stats.totalAgentRebate.toFixed(2)} 
                        icon={CheckCircle} 
                        color="green" 
                        trend="已发放" 
                        subLabel="Total Rebates"
                    />
                    <StatCard 
                        title="待提现返利 (USDT)" 
                        value={stats.pendingRebateWithdrawal.toFixed(2)} 
                        icon={Clock} 
                        color="red" 
                        trend="待处理提现" 
                        subLabel="Pending Withdrawals"
                    />
                    </div>
                </>
            )}

            {/* Charts & Orders Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
                {/* Charts Column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Income Chart */}
                    <div 
                        className={`glass-panel p-6 relative group shadow-[var(--glass-shadow-lg)] hover:border-blue-500/20 transition-all duration-500`}
                        style={{ zIndex: showIncomePicker ? 50 : 1 }}
                    >
                        <div className="flex justify-between items-center mb-2">
                            <div>
                                <h3 className="text-lg font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
                                    <Activity size={18} className="text-blue-400" /> 收入趋势
                                </h3>
                                <p className="text-sm text-[var(--glass-text-secondary)] mt-1 font-mono">
                                {incomeRange.type === 'custom' 
                                    ? `${incomeRange.start ? incomeRange.start.toLocaleDateString() : ''} - ${incomeRange.end ? incomeRange.end.toLocaleDateString() : ''}`
                                    : `近 ${incomeRange.type} 天财务状况`
                                }
                                </p>
                            </div>
                            <div className="flex bg-gray-200/80 rounded-lg p-1 border border-white/20 relative z-20 backdrop-blur-sm shadow-inner">
                                <button 
                                    onClick={() => setIncomeRange({ type: '7', start: null, end: null })}
                                    className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${incomeRange.type === '7' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    7天
                                </button>
                                <button 
                                    onClick={() => setIncomeRange({ type: '30', start: null, end: null })}
                                    className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${incomeRange.type === '30' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    30天
                                </button>
                                <button 
                                    onClick={() => setShowIncomePicker(!showIncomePicker)}
                                    className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${incomeRange.type === 'custom' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    自定义
                                </button>
                                {showIncomePicker && (
                                    <DateRangePicker 
                                        startDate={incomeRange.start} 
                                        endDate={incomeRange.end}
                                        onClose={() => setShowIncomePicker(false)}
                                        onChange={(start, end) => setIncomeRange({ type: 'custom', start, end })}
                                    />
                                )}
                            </div>
                        </div>
                        <div className="h-[360px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={incomeChartData} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#007AFF" stopOpacity={0.4}/>
                                            <stop offset="95%" stopColor="#007AFF" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                                    <XAxis 
                                        dataKey="date" 
                                        stroke="#8E8E93" 
                                        fontSize={12} 
                                        tickLine={false} 
                                        axisLine={false}
                                        tickMargin={10}
                                    />
                                    <YAxis 
                                        stroke="#8E8E93" 
                                        fontSize={12} 
                                        tickLine={false} 
                                        axisLine={false}
                                        tickFormatter={(value) => `${value}`}
                                    />
                                    <Tooltip 
                                        contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', borderColor: 'rgba(0,0,0,0.05)', color: '#000', borderRadius: '12px', backdropFilter: 'blur(12px)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                        itemStyle={{ color: '#007AFF', fontSize: '12px', fontWeight: '600' }}
                                        labelStyle={{ color: '#8E8E93', marginBottom: '4px', fontSize: '12px' }}
                                        labelFormatter={(label, payload) => payload[0]?.payload?.fullDate || label}
                                        formatter={(value) => [`${value}`, '收入']}
                                        cursor={{ stroke: '#007AFF', strokeWidth: 1, strokeDasharray: '4 4' }}
                                    />
                                    <Area 
                                        type="monotone" 
                                        dataKey="income" 
                                        stroke="#007AFF" 
                                        strokeWidth={3}
                                        fillOpacity={1} 
                                        fill="url(#colorIncome)" 
                                        activeDot={{ r: 6, fill: '#007AFF', stroke: '#fff', strokeWidth: 2 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* User Growth Chart */}
                    <div 
                        className={`glass-panel p-6 relative group shadow-[var(--glass-shadow-lg)] hover:border-purple-500/20 transition-all duration-500`}
                        style={{ zIndex: showUserPicker ? 50 : 1 }}
                    >
                        <div className="flex justify-between items-center mb-2">
                            <div>
                                <h3 className="text-lg font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
                                    <Users size={18} className="text-purple-400" /> 用户增长
                                </h3>
                                <p className="text-sm text-[var(--glass-text-secondary)] mt-1 font-mono">
                                {userRange.type === 'custom' 
                                    ? `${userRange.start ? userRange.start.toLocaleDateString() : ''} - ${userRange.end ? userRange.end.toLocaleDateString() : ''}`
                                    : `近 ${userRange.type} 天注册趋势`
                                }
                                </p>
                            </div>
                            <div className="flex bg-gray-200/80 rounded-lg p-1 border border-white/20 relative z-20 backdrop-blur-sm shadow-inner">
                                <button 
                                    onClick={() => setUserRange({ type: '7', start: null, end: null })}
                                    className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${userRange.type === '7' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    7天
                                </button>
                                <button 
                                    onClick={() => setUserRange({ type: '30', start: null, end: null })}
                                    className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${userRange.type === '30' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    30天
                                </button>
                                <button 
                                    onClick={() => setShowUserPicker(!showUserPicker)}
                                    className={`px-3 py-1.5 text-xs rounded-md transition-all font-medium ${userRange.type === 'custom' ? 'bg-white text-black shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    自定义
                                </button>
                                {showUserPicker && (
                                    <DateRangePicker 
                                        startDate={userRange.start} 
                                        endDate={userRange.end}
                                        onClose={() => setShowUserPicker(false)}
                                        onChange={(start, end) => setUserRange({ type: 'custom', start, end })}
                                    />
                                )}
                            </div>
                        </div>
                        <div className="h-[320px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={userChartData} margin={{ top: 20, right: 10, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
                                    <XAxis 
                                        dataKey="date" 
                                        stroke="#8E8E93" 
                                        fontSize={12} 
                                        tickLine={false} 
                                        axisLine={false}
                                        tickMargin={10}
                                    />
                                    <YAxis 
                                        stroke="#8E8E93" 
                                        fontSize={12} 
                                        tickLine={false} 
                                        axisLine={false}
                                        allowDecimals={false}
                                    />
                                    <Tooltip 
                                        cursor={{fill: 'rgba(0,0,0,0.02)'}}
                                        contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.8)', borderColor: 'rgba(0,0,0,0.05)', color: '#000', borderRadius: '12px', backdropFilter: 'blur(12px)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                        itemStyle={{ color: '#AF52DE', fontSize: '12px', fontWeight: '600' }}
                                        labelStyle={{ color: '#8E8E93', marginBottom: '4px', fontSize: '12px' }}
                                        labelFormatter={(label, payload) => payload[0]?.payload?.fullDate || label}
                                        formatter={(value) => [value, '新增用户']}
                                    />
                                    <Bar 
                                        dataKey="users" 
                                        fill="#AF52DE" 
                                        radius={[4, 4, 0, 0]}
                                        barSize={12}
                                        fillOpacity={0.8}
                                        activeBar={{ fill: '#BF5AF2', fillOpacity: 1 }}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Right Column: Orders & Users */}
                <div className="lg:col-span-1 flex flex-col gap-6">
                    
                    {/* Recent Orders (Compact) */}
                    <div className="glass-panel overflow-hidden flex flex-col h-[468px] shadow-[var(--glass-shadow-lg)] hover:border-[var(--glass-border-inner)] transition-colors">
                        <div className="p-4 border-b border-[var(--glass-border-outer)] flex justify-between items-center shrink-0 bg-[var(--glass-panel-bg)] backdrop-blur-sm">
                            <h3 className="text-base font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
                                <ShoppingBag size={16} className="text-blue-400" /> 最新订单
                            </h3>
                            <button onClick={() => setActiveTab('orders')} className="text-xs text-[var(--glass-text-secondary)] hover:text-blue-400 flex items-center transition-colors group">
                            全部 <ChevronRight size={12} className="ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                        </div>
                        <div className="overflow-y-auto custom-scrollbar flex-1 p-3">
                            <div className="space-y-2.5">
                                {ordersDb.slice(0, 10).map(order => (
                                <div key={order.id} className="hover:bg-[var(--glass-border-outer)] rounded-xl p-3 transition-all border border-[var(--glass-border-outer)] hover:border-blue-500/30 group relative">
                                    <div className="flex justify-between items-start mb-2.5">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-9 h-9 rounded-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] flex items-center justify-center text-xs font-bold text-[var(--glass-text-secondary)] shrink-0 shadow-inner group-hover:text-[var(--glass-text-primary)] group-hover:border-blue-500/30 transition-colors overflow-hidden">
                                                {(() => {
                                                    const orderUser = usersDb.find(u => u.id === order.userId);
                                                    if (orderUser && orderUser.avatar) {
                                                        return <img src={getAvatarUrl(orderUser.avatar, orderUser.username)} alt={order.username} className="w-full h-full object-cover" />;
                                                    }
                                                    return order.username ? order.username[0].toUpperCase() : 'U';
                                                })()}
                                            </div>
                                            <div className="min-w-0 flex flex-col justify-center">
                                                <div className="text-sm font-bold text-[var(--glass-text-primary)] truncate group-hover:text-blue-400 transition-colors">{order.username}</div>
                                                <div className="text-xs text-[var(--glass-text-secondary)] font-mono truncate">ID: {order.userId}</div>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0 ml-2">
                                            <div className="text-sm font-black text-[var(--glass-text-primary)] font-mono tracking-tight">{order.amount}</div>
                                            <div className="text-xs text-[var(--glass-text-tertiary)] mt-0.5">{(() => {
                                                const d = new Date(order.createdAt);
                                                return `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}:${d.getSeconds().toString().padStart(2,'0')}`;
                                            })()}</div>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center pt-2.5 border-t border-dashed border-[var(--glass-border-outer)]">
                                        <div className="text-xs text-[var(--glass-text-secondary)] truncate max-w-[120px] flex items-center gap-1.5">
                                            {(() => {
                                                const product = products.find(p => p.id === order.productId || p.name === order.productName);
                                                const category = product && categories ? categories.find(c => c.id === product.categoryId) : null;
                                                
                                                if (order.items && order.items[0] && (order.items[0].displayImage?.startsWith('http') || order.items[0].displayImage?.startsWith('data:image'))) {
                                                    return <img src={order.items[0].displayImage} alt="Product" className="w-4 h-4 rounded-sm object-cover" />;
                                                }
                                                if (category && category.icon) {
                                                    return <img src={category.icon} alt={category.name} className="w-4 h-4 rounded-sm object-cover" />;
                                                }
                                                if (product && (product.icon || product.iconUrl)) {
                                                    return <img src={product.icon || product.iconUrl} alt="" className="w-4 h-4 rounded-sm object-cover" />;
                                                }
                                                return <Package size={12} />;
                                            })()}
                                            <span title={order.productName}>{order.productName}</span>
                                        </div>
                                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${
                                        order.status === 'success' ? 'bg-green-500/20 text-green-500 border-green-500/50 shadow-[0_0_10px_rgba(34,197,94,0.2)]' : 
                                        order.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/50 shadow-[0_0_10px_rgba(234,179,8,0.2)]' : 
                                        'bg-red-500/20 text-red-500 border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.2)]'
                                        }`}>
                                        {order.status === 'success' && <CheckCircle size={12} strokeWidth={3} />}
                                        {order.status === 'pending' && <Clock size={12} strokeWidth={3} />}
                                        {order.status === 'failed' && <XCircle size={12} strokeWidth={3} />}
                                        {order.status === 'success' ? '成功' : order.status === 'pending' ? '待处理' : '失败'}
                                        </span>
                                    </div>
                                </div>
                                ))}
                                {ordersDb.length === 0 && (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-500 text-sm gap-2 opacity-50">
                                        <Package size={24} />
                                        暂无订单数据
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Recent Users (Compact) */}
                    <div className="glass-panel overflow-hidden flex flex-col h-[428px] shadow-[var(--glass-shadow-lg)] hover:border-[var(--glass-border-inner)] transition-colors">
                        <div className="p-4 border-b border-[var(--glass-border-outer)] flex justify-between items-center shrink-0 bg-[var(--glass-panel-bg)] backdrop-blur-sm">
                            <h3 className="text-base font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
                                <User size={16} className="text-purple-400" /> 最新注册
                            </h3>
                            <button onClick={() => setActiveTab('users-list')} className="text-xs text-[var(--glass-text-secondary)] hover:text-purple-400 flex items-center transition-colors group">
                            全部 <ChevronRight size={12} className="ml-0.5 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                        </div>
                        <div className="overflow-y-auto custom-scrollbar flex-1 p-3">
                            <div className="space-y-2.5">
                                {[...usersDb].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 10).map(u => (
                                <div key={u.id} className="hover:bg-[var(--glass-border-outer)] rounded-xl p-3 transition-all border border-[var(--glass-border-outer)] hover:border-purple-500/30 group flex items-center justify-between relative">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-lg border border-white/10 overflow-hidden ${
                                            u.role === 'admin' ? 'bg-gradient-to-br from-red-500 to-orange-600' : 
                                            u.role === 'agent' ? 'bg-gradient-to-br from-blue-500 to-indigo-600' : 
                                            'bg-gradient-to-br from-purple-500 to-indigo-600'
                                        }`}>
                                            {u.avatar ? (
                                                <img src={getAvatarUrl(u.avatar, u.username)} alt={u.username} className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-xs font-bold text-white">{u.username ? u.username[0].toUpperCase() : 'U'}</span>
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-bold text-[var(--glass-text-primary)] truncate flex items-center gap-1.5 group-hover:text-purple-400 transition-colors">
                                                {u.username}
                                                {u.role === 'agent' && <span className="text-[10px] font-bold bg-blue-600 text-white px-1.5 py-0.5 rounded shadow-sm scale-90 origin-left">代理</span>}
                                                {u.role === 'admin' && <span className="text-[10px] font-bold bg-red-600 text-white px-1.5 py-0.5 rounded shadow-sm scale-90 origin-left">管理员</span>}
                                            </div>
                                            <div className="text-xs text-[var(--glass-text-secondary)] font-mono truncate">ID: {u.id}</div>
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0 flex flex-col items-end">
                                        <div className="text-xs font-bold text-[var(--glass-text-secondary)] font-mono">
                                            {(() => {
                                                const d = new Date(u.createdAt);
                                                return `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}:${d.getSeconds().toString().padStart(2,'0')}`;
                                            })()}
                                        </div>
                                    </div>
                                </div>
                                ))}
                                {usersDb.length === 0 && (
                                    <div className="h-full flex flex-col items-center justify-center text-gray-500 text-sm gap-2 opacity-50">
                                        <Users size={24} />
                                        暂无用户数据
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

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
                                            {item.displayImage && (item.displayImage.startsWith('http') || item.displayImage.startsWith('data:image')) ? (
                                                <img src={item.displayImage} alt={item.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <span>{item.displayImage || '📦'}</span>
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-bold text-[var(--glass-text-primary)] text-sm">{item.name}</div>
                                            {item.price && (
                                                <div className="text-xs text-[var(--glass-text-tertiary)]">{item.price} USDT</div>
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
                                <span className="font-bold text-blue-500 text-lg">{viewingItems.amount}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default OverviewTab;