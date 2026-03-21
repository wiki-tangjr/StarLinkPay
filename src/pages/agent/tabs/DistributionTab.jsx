import React, { useState, useMemo } from 'react';
import { 
  Search, Filter, ChevronDown, User, DollarSign, Calendar, 
  ArrowUpRight, TrendingUp, Users, Wallet, Clock, CheckCircle
} from 'lucide-react';
import { getAvatarUrl } from '../../../utils/adminUtils';

const DistributionTab = ({ myUsers, myOrders, commissionRate = 0.8 }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('commission'); // 'commission', 'recharge', 'date'

  // Calculate stats per user
  const userStats = useMemo(() => {
    return myUsers.map(user => {
      const userOrders = myOrders.filter(o => o.userId === user.id && o.status === 'success');
      const totalRecharge = userOrders.reduce((sum, o) => sum + (parseFloat(o.amount || 0)), 0);
      const totalCommission = totalRecharge * commissionRate;
      
      return {
        ...user,
        totalRecharge,
        totalCommission,
        orderCount: userOrders.length,
        lastActive: user.lastActiveTime || user.createdAt
      };
    });
  }, [myUsers, myOrders, commissionRate]);

  // Filter and Sort
  const filteredUsers = useMemo(() => {
    let result = [...userStats];

    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(u => 
        u.username.toLowerCase().includes(lower) || 
        String(u.id).includes(lower)
      );
    }

    result.sort((a, b) => {
      if (sortBy === 'commission') return b.totalCommission - a.totalCommission;
      if (sortBy === 'recharge') return b.totalRecharge - a.totalRecharge;
      if (sortBy === 'date') return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });

    return result;
  }, [userStats, searchTerm, sortBy]);

  const totalCommissionGenerated = userStats.reduce((sum, u) => sum + u.totalCommission, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel p-5 border border-[var(--glass-border-outer)] rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <Users size={80} />
          </div>
          <div className="relative z-10">
            <p className="text-sm text-[var(--glass-text-secondary)] font-medium mb-1">下级总人数</p>
            <h3 className="text-2xl font-bold text-[var(--glass-text-primary)] font-mono">{myUsers.length}</h3>
          </div>
        </div>

        <div className="glass-panel p-5 border border-[var(--glass-border-outer)] rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <DollarSign size={80} />
          </div>
          <div className="relative z-10">
            <p className="text-sm text-[var(--glass-text-secondary)] font-medium mb-1">累计分销佣金</p>
            <h3 className="text-2xl font-bold text-green-500 font-mono">
              ${totalCommissionGenerated.toFixed(2)}
            </h3>
          </div>
        </div>

        <div className="glass-panel p-5 border border-[var(--glass-border-outer)] rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
            <TrendingUp size={80} />
          </div>
          <div className="relative z-10">
            <p className="text-sm text-[var(--glass-text-secondary)] font-medium mb-1">活跃分销员</p>
            <h3 className="text-2xl font-bold text-blue-500 font-mono">
              {userStats.filter(u => u.totalRecharge > 0).length}
            </h3>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl overflow-hidden shadow-[var(--glass-shadow-lg)]">
        {/* Toolbar */}
        <div className="p-4 border-b border-[var(--glass-border-outer)] flex flex-col sm:flex-row gap-4 justify-between items-center bg-[var(--glass-bg)]/30">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <h3 className="font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
              <Users size={18} className="text-blue-500" />
              下级贡献明细
            </h3>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--glass-text-tertiary)]" size={16} />
              <input 
                type="text" 
                placeholder="搜索用户名/ID..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-primary)] text-sm rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder-[var(--glass-text-tertiary)]"
              />
            </div>
            
            <div className="relative group">
              <button className="flex items-center gap-2 px-3 py-2 bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] rounded-xl text-sm font-medium text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] transition-colors">
                <Filter size={16} />
                <span className="hidden sm:inline">排序: {sortBy === 'commission' ? '贡献佣金' : sortBy === 'recharge' ? '累计充值' : '加入时间'}</span>
                <ChevronDown size={14} />
              </button>
              <div className="absolute right-0 mt-2 w-40 glass-panel border border-[var(--glass-border-outer)] rounded-xl shadow-xl overflow-hidden hidden group-hover:block z-20 animate-fade-in-up bg-[var(--glass-bg-base)]">
                <button onClick={() => setSortBy('commission')} className={`w-full text-left px-4 py-2 text-sm hover:bg-[var(--glass-border-outer)] transition-colors ${sortBy === 'commission' ? 'text-blue-500 font-bold bg-blue-500/5' : 'text-[var(--glass-text-secondary)]'}`}>
                  按贡献佣金
                </button>
                <button onClick={() => setSortBy('recharge')} className={`w-full text-left px-4 py-2 text-sm hover:bg-[var(--glass-border-outer)] transition-colors ${sortBy === 'recharge' ? 'text-blue-500 font-bold bg-blue-500/5' : 'text-[var(--glass-text-secondary)]'}`}>
                  按累计充值
                </button>
                <button onClick={() => setSortBy('date')} className={`w-full text-left px-4 py-2 text-sm hover:bg-[var(--glass-border-outer)] transition-colors ${sortBy === 'date' ? 'text-blue-500 font-bold bg-blue-500/5' : 'text-[var(--glass-text-secondary)]'}`}>
                  按加入时间
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--glass-border-outer)] bg-[var(--glass-bg)]/50 text-left">
                <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider">用户</th>
                <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider text-right">累计充值</th>
                <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider text-right">贡献佣金 ({Math.round(commissionRate * 100)}%)</th>
                <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider text-center">订单数</th>
                <th className="p-4 text-xs font-bold text-[var(--glass-text-tertiary)] uppercase tracking-wider text-right">加入时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border-outer)]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-8 text-center text-[var(--glass-text-tertiary)]">
                    未找到匹配的用户
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-[var(--glass-border-outer)]/30 transition-colors group">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border border-[var(--glass-border-outer)] shrink-0">
                          {user.avatar ? (
                            <img src={getAvatarUrl(user.avatar, user.username)} alt={user.username} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-full h-full p-2 text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--glass-text-primary)] truncate max-w-[120px] sm:max-w-xs">{user.username}</div>
                          <div className="text-xs text-[var(--glass-text-tertiary)] font-mono">ID: {user.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-mono font-bold text-[var(--glass-text-primary)]">
                        {user.totalRecharge.toFixed(2)}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-mono font-bold text-green-500 flex items-center justify-end gap-1">
                        +{user.totalCommission.toFixed(2)}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--glass-bg)] border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)]">
                        {user.orderCount}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="text-sm text-[var(--glass-text-secondary)]">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-[var(--glass-text-tertiary)]">
                        {new Date(user.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DistributionTab;
