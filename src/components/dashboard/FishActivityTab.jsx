import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, Search, Smartphone, Monitor, Globe, MapPin, Clock, 
  Crown, Gem, CheckCircle, Zap, Info 
} from 'lucide-react';
import { getMockLocation, getAvatarUrl } from '../../utils/adminUtils'; // Assuming this exists or I'll mock it
import CustomSelect from '../../pages/admin/components/CustomSelect'; // Adjust path as needed

const FishActivityTab = ({ role = 'admin', currentUser }) => {
  const [fishActivities, setFishActivities] = useState([]);
  const [fishPageSize, setFishPageSize] = useState(10);
  const [currentFishPage, setCurrentFishPage] = useState(1);
  
  // Settings
  const [timeFilter, setTimeFilter] = useState(0); // Default: All (Forever)
  const [excludedIds, setExcludedIds] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Load settings from localStorage
  useEffect(() => {
    const savedTimeFilter = localStorage.getItem(`${role}_fish_time_filter`);
    if (savedTimeFilter) setTimeFilter(Number(savedTimeFilter));
    
    const savedExcludedIds = localStorage.getItem(`${role}_fish_excluded_ids`);
    if (savedExcludedIds) setExcludedIds(savedExcludedIds);
  }, [role]);

  // Save settings
  const handleSaveSettings = () => {
    localStorage.setItem(`${role}_fish_time_filter`, timeFilter);
    localStorage.setItem(`${role}_fish_excluded_ids`, excludedIds);
    setShowSettings(false);
  };

  const getDeviceName = (userAgent) => {
    if (!userAgent) return '未知设备';
    if (userAgent.includes('Win')) return 'Windows PC';
    if (userAgent.includes('Mac')) return 'Mac OS';
    if (userAgent.includes('Android')) return 'Android';
    if (userAgent.includes('iPhone')) return 'iPhone';
    if (userAgent.includes('iPad')) return 'iPad';
    if (userAgent.includes('Linux')) return 'Linux';
    return 'Other Device';
  };

  useEffect(() => {
    const fetchFish = async () => {
      try {
        const res = await fetch('/api/activity/list');
        if (!res.ok) return;
        
        let fish = await res.json();
        const now = Date.now();
        
        // Parse excluded IDs
        const excludedIdList = excludedIds.split(',').map(id => id.trim()).filter(id => id);

        // Filter Logic
        fish = fish.filter(data => {
            // Basic validity check
            if (!data || !data.lastActive) return false;

            // CLEANUP: If user is admin or agent, hide
            if (data.user?.role === 'admin' || data.user?.role === 'agent') return false;

            // 1. Time Filter
            let timeLimit = 30 * 24 * 60 * 60 * 1000; 
            if (timeFilter > 0) {
                 timeLimit = timeFilter * 60 * 1000;
            }
            if (now - data.lastActive > timeLimit) return false;

            // 2. ID Filter
            if (excludedIdList.includes(String(data.user?.id)) || excludedIdList.includes(String(data.visitorId))) return false;

            // 3. Role Filter (Agent)
            if (role === 'agent') {
                if (!data.user || String(data.user.referrerId) !== String(currentUser?.id)) {
                    return false;
                }
            }
            return true;
        });
      
        setFishActivities(fish);
      } catch (e) {
        console.error("Fetch fish activity failed", e);
      }
    };

    fetchFish();
    const interval = setInterval(fetchFish, 2000); // Continuous monitoring
    return () => clearInterval(interval);
  }, [role, currentUser, timeFilter, excludedIds]);

  // Calculate stats
  const onlineCount = fishActivities.filter(f => (Date.now() - f.lastActive < 5 * 60 * 1000)).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-[var(--glass-text-primary)] flex items-center gap-3">
            <Activity className="text-blue-400" /> 鱼儿活动
          </h2>
          <p className="text-[var(--glass-text-secondary)] mt-1">实时监控正在访问的用户行为轨迹</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
             {/* Settings Toggle */}
             <button 
                onClick={() => setShowSettings(!showSettings)}
                className={`p-2 rounded-xl transition-all ${showSettings ? 'bg-blue-500 text-white' : 'bg-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)]'}`}
                title="设置过滤"
             >
                <Clock size={20} />
             </button>

            <div className="w-32">
                <CustomSelect 
                    value={fishPageSize}
                    onChange={(e) => {
                        setFishPageSize(Number(e.target.value));
                        setCurrentFishPage(1);
                    }}
                    options={[
                        { value: 5, label: '5条/页' },
                        { value: 10, label: '10条/页' },
                        { value: 20, label: '20条/页' },
                        { value: 50, label: '50条/页' }
                    ]}
                />
            </div>
            <div className="glass-panel px-4 py-2 text-sm text-[var(--glass-text-secondary)] shadow-lg flex items-center gap-3">
              <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-[var(--glass-text-secondary)] font-bold">当前在线:</span> 
                  <span className="text-green-400 font-bold text-xl">{onlineCount}</span> 
                  <span className="text-[var(--glass-text-secondary)] font-bold">人</span>
              </div>
            </div>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="glass-panel p-4 border border-[var(--glass-border-outer)] rounded-xl animate-fade-in-down mb-4">
            <h3 className="font-bold text-[var(--glass-text-primary)] mb-3 flex items-center gap-2">
                <Clock size={16} /> 监控设置
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="text-xs text-[var(--glass-text-secondary)] mb-1.5 block font-medium">显示最近活动时间</label>
                    <CustomSelect 
                        value={timeFilter}
                        onChange={(e) => setTimeFilter(Number(e.target.value))}
                        options={[
                            { value: 0, label: '全部记录 (显示所有离线用户)' },
                            { value: 5, label: '最近 5 分钟' },
                            { value: 30, label: '最近 30 分钟' },
                            { value: 60, label: '最近 1 小时' },
                            { value: 1440, label: '最近 24 小时' },
                            { value: 43200, label: '最近 30 天' }
                        ]}
                    />
                </div>
                <div>
                    <label className="text-xs text-[var(--glass-text-secondary)] mb-1.5 block font-medium">屏蔽用户ID (逗号分隔)</label>
                    <input 
                        type="text" 
                        value={excludedIds} 
                        onChange={(e) => setExcludedIds(e.target.value)}
                        placeholder="例如: 1001, 1002"
                        className="w-full glass-input px-3 py-2 rounded-xl text-sm border border-[var(--glass-border-outer)] bg-[var(--glass-bg)] text-[var(--glass-text-primary)] focus:border-blue-500 outline-none"
                    />
                </div>
            </div>
            <div className="mt-4 flex justify-end">
                <button 
                    onClick={handleSaveSettings}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-bold hover:bg-blue-600 transition-colors"
                >
                    保存设置
                </button>
            </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {fishActivities
            .slice((currentFishPage - 1) * fishPageSize, currentFishPage * fishPageSize).map(fish => {
          const isOnline = Date.now() - fish.lastActive < 2 * 60 * 1000;
          const statusColor = isOnline ? 'bg-green-500' : 'bg-gray-500';
          const user = fish.user || {};
          
          return (
          <div key={fish.visitorId} className="glass-panel p-6 relative overflow-hidden group hover:border-blue-500/20 transition-all shadow-[var(--glass-shadow-lg)] hover:shadow-blue-500/5">
            {/* Background Accents */}
            <div className="absolute top-0 right-0 p-32 bg-blue-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
            
            <div className="flex flex-col lg:flex-row gap-6 relative z-10">
              
              {/* Left: User Profile & Stats */}
              <div className="w-full lg:w-[280px] space-y-4 lg:border-r border-[var(--glass-border-outer)] lg:pr-6 flex-shrink-0">
                <div className="flex items-center gap-4">
                  <div className="relative group-hover:scale-105 transition-transform duration-300">
                    <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-blue-500 to-blue-500 shadow-lg shadow-blue-500/20">
                       {user.avatar ? (
                           <img src={getAvatarUrl(user.avatar, user.username)} className="w-full h-full rounded-full bg-[var(--glass-bg)] object-cover" alt={user.username || 'Visitor'} />
                       ) : (
                           <img 
                             src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username || fish.visitorId}&backgroundColor=b6e3f4,c0aede,d1d4f9`} 
                             className="w-full h-full rounded-full bg-[var(--glass-bg)] object-cover"
                             alt="Avatar" 
                           />
                       )}
                    </div>
                    <div className="absolute -bottom-1 -right-1 bg-[var(--glass-bg)] rounded-full p-0.5 shadow-md">
                       {user.vipLevel === 'svip' ? <Crown size={16} className="text-purple-400 fill-purple-400/20" /> :
                        user.vipLevel === 'vip' ? <Gem size={16} className="text-yellow-400 fill-yellow-400/20" /> :
                        <div className={`w-3.5 h-3.5 ${statusColor} rounded-full border-2 border-[var(--glass-bg)]`}></div>}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                       <h3 className="font-bold text-[var(--glass-text-primary)] text-lg truncate" title={user.username || '未登录访客'}>
                           {user.username || '未登录访客'}
                       </h3>
                       {user.vipLevel && user.vipLevel !== 'normal' && (
                           <span className={`text-[10px] px-1.5 py-0.5 rounded border uppercase font-bold tracking-wider ${
                               user.vipLevel === 'svip' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                               'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                           }`}>
                               {user.vipLevel.toUpperCase()}
                           </span>
                       )}
                    </div>
                    <div className="text-base text-blue-500 font-bold font-mono bg-[var(--glass-border-outer)] px-3 py-1 rounded-md inline-block border border-[var(--glass-border-outer)] shadow-inner mt-1">
                        ID: {user.id || 'Guest'}
                    </div>
                  </div>
                </div>

                {user.id && (
                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-[var(--glass-border-outer)] rounded-xl p-2.5 text-center border border-[var(--glass-border-outer)] group-hover:border-blue-500/10 transition-colors">
                        <div className="text-xs text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wider font-bold">余额</div>
                        <div className="text-blue-500 font-mono font-bold text-lg">
                            {(parseFloat(user.balance) || 0).toFixed(2)}
                        </div>
                    </div>
                    <div className="bg-[var(--glass-border-outer)] rounded-xl p-2.5 text-center border border-[var(--glass-border-outer)] group-hover:border-[var(--glass-border-inner)] transition-colors">
                        <div className="text-xs text-[var(--glass-text-tertiary)] mb-1 uppercase tracking-wider font-bold">累计充值</div>
                        <div className="text-[var(--glass-text-primary)] font-mono font-bold text-lg">
                            {(parseFloat(user.totalRecharge) || 0).toFixed(2)}
                        </div>
                    </div>
                </div>
                )}

                <div className="space-y-1.5 pt-2 border-t border-[var(--glass-border-outer)]">
                   <div className="flex items-center gap-2 text-xs text-[var(--glass-text-secondary)]" title="设备信息">
                      {(getDeviceName(fish.device).includes('iPhone') || getDeviceName(fish.device).includes('Android')) ? <Smartphone size={12} className="text-[var(--glass-text-tertiary)]" /> : <Monitor size={12} className="text-[var(--glass-text-tertiary)]" />}
                      <span className="truncate">{getDeviceName(fish.device)}</span>
                   </div>
                   <div className="flex items-center gap-2 text-xs text-[var(--glass-text-secondary)]" title="IP地址">
                      <Globe size={12} className="text-[var(--glass-text-tertiary)]" />
                      <span className="font-mono">{fish.ip}</span>
                      <span className="text-[var(--glass-text-tertiary)] mx-1">|</span>
                      <span>{fish.location || '未知位置'}</span>
                   </div>
                </div>
              </div>

              {/* Middle: Current Status & Action */}
              <div className="w-full lg:flex-1 flex flex-col justify-center space-y-4">
                 <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r from-blue-500/5 to-transparent border border-blue-500/10">
                    <div className="p-3 bg-blue-500/10 rounded-xl border border-blue-500/20 shadow-[0_0_15px_rgba(59, 130, 246,0.15)] flex-shrink-0">
                       <Activity size={24} className="text-blue-400 animate-pulse-slow" />
                    </div>
                    <div className="flex-1 min-w-0">
                       <div className="text-xs text-blue-500 uppercase tracking-wider font-bold mb-1 flex items-center gap-1">
                           <span className={`w-1.5 h-1.5 rounded-full ${statusColor} animate-pulse`}></span>
                           当前状态
                       </div>
                       <div className="text-[var(--glass-text-primary)] font-bold text-lg leading-tight mb-1 truncate">
                           {fish.currentAction && fish.currentAction.includes('访问') ? '正在浏览页面' : 
                            fish.currentAction && fish.currentAction.includes('点击') ? '正在进行操作' : fish.currentAction || '未知操作'}
                       </div>
                       <div className="text-sm text-[var(--glass-text-secondary)] font-mono mb-2 truncate bg-[var(--glass-border-outer)] px-2 py-1 rounded inline-block max-w-full">
                           {fish.currentAction ? fish.currentAction.replace('访问了页面: ', '').replace('点击了: ', '') : '无详细信息'}
                       </div>
                       <div className="flex items-center gap-3 text-base text-[var(--glass-text-secondary)]">
                          <div className="flex items-center gap-1.5">
                            <Clock size={16} />
                            <span className="font-bold font-mono text-lg">{new Date(fish.lastActive).toLocaleTimeString()}</span>
                          </div>
                          <span className="text-[var(--glass-text-tertiary)]">|</span>
                          <span className="text-blue-400 font-medium">
                            {Math.floor((Date.now() - fish.lastActive)/1000)}秒前更新
                          </span>
                       </div>
                    </div>
                 </div>
              </div>

              {/* Right: History Timeline (Simplified) */}
              <div className="w-full lg:w-[260px] flex flex-col border-t lg:border-t-0 lg:border-l border-[var(--glass-border-outer)] pt-4 lg:pt-0 lg:pl-6">
                 <div className="flex justify-between items-center mb-3">
                    <div className="text-xs text-[var(--glass-text-secondary)] uppercase tracking-wider font-bold">最近轨迹</div>
                    <span className="text-sm bg-blue-500/20 px-3 py-1 rounded-full text-blue-500 font-bold">
                        实时
                    </span>
                 </div>
                 
                 <div className="flex-1 relative space-y-4 pl-2 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[1px] before:bg-gradient-to-b before:from-[var(--glass-border-outer)] before:to-transparent max-h-[160px] overflow-y-auto custom-scrollbar pr-1">
                        {fish.history && fish.history.slice(0, 5).map((h, idx) => (
                            <div key={idx} className="relative pl-6">
                               <div className="absolute left-[8px] top-1.5 w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]"></div>
                               <div className="flex justify-between items-start text-xs mb-0.5">
                                  <span className="text-[var(--glass-text-primary)] font-medium truncate w-32" title={h.action}>{h.action}</span>
                                  <span className="text-[var(--glass-text-secondary)] font-mono text-[10px] font-bold">
                                      {new Date(h.time).toLocaleTimeString()}
                                  </span>
                               </div>
                            </div>
                        ))}
                 </div>
              </div>

            </div>
          </div>
          );
        })}

        {fishActivities.length === 0 && (
          <div className="glass-panel border border-[var(--glass-border-outer)] rounded-2xl p-20 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:20px_20px] pointer-events-none opacity-10"></div>
            <div className="relative z-10">
                <div className="w-24 h-24 bg-[var(--glass-bg)] rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse ring-4 ring-[var(--glass-border-outer)]">
                   <Activity size={40} className="text-[var(--glass-text-tertiary)]" />
                </div>
                <h3 className="text-2xl font-bold text-[var(--glass-text-primary)] mb-2">暂无活跃鱼儿</h3>
                <p className="text-[var(--glass-text-secondary)] max-w-md mx-auto text-base">
                    {role === 'agent' ? '暂无您邀请的活跃用户。' : '系统正在实时监控中，当有用户访问或进行操作时将自动显示在此处。'}
                </p>
            </div>
          </div>
        )}

        {/* Pagination Controls */}
        {fishActivities.length > fishPageSize && (
            <div className="flex justify-center items-center gap-4 mt-4">
                <button 
                    onClick={() => setCurrentFishPage(p => Math.max(1, p - 1))}
                    disabled={currentFishPage === 1}
                    className="px-4 py-2 rounded-lg glass-btn border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    上一页
                </button>
                <span className="text-[var(--glass-text-secondary)] text-sm">
                    第 {currentFishPage} 页 / 共 {Math.ceil(fishActivities.length / fishPageSize)} 页
                </span>
                <button 
                    onClick={() => setCurrentFishPage(p => Math.min(Math.ceil(fishActivities.length / fishPageSize), p + 1))}
                    disabled={currentFishPage === Math.ceil(fishActivities.length / fishPageSize)}
                    className="px-4 py-2 rounded-lg glass-btn border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] hover:text-[var(--glass-text-primary)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    下一页
                </button>
            </div>
        )}
      </div>
    </div>
  );
};

export default FishActivityTab;
