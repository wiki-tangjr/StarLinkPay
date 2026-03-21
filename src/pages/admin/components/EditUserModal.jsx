import React, { useState, useEffect } from 'react';
import CustomSelect from './CustomSelect';
import CustomDatePicker from './CustomDatePicker';
import { Trash2, AlertTriangle } from 'lucide-react';

const getRemainingTime = (expiryDate) => {
        if (!expiryDate) return '';
        const now = new Date();
        const expiry = new Date(expiryDate);
        const diff = expiry - now;
        
        if (diff <= 0) return '0';
        
        // Use Math.round to handle slight time drift (e.g. 2.9999 days should be 3 days)
        const days = Math.round(diff / (1000 * 60 * 60 * 24));
        return days;
    };

const EditUserModal = ({ user, onClose, onSave, onDelete, usersDb }) => {
    const [formData, setFormData] = useState(user);
    const [durationInputValue, setDurationInputValue] = useState('');
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    useEffect(() => {
        if (!user) return;

        let updatedUser = { ...user };
        
        // Ensure VIP dates are populated if missing but user is VIP
        if (updatedUser.vipLevel !== 'normal') {
            // Validate and Fix Start Time
            let start = updatedUser.vipStartTime;
            if (!start || isNaN(new Date(start).getTime())) {
                start = updatedUser.createdAt || new Date().toISOString();
                updatedUser.vipStartTime = start;
            }

            // Validate and Fix Expiry Time
            let expiry = updatedUser.vipExpiry;
            if (!expiry || isNaN(new Date(expiry).getTime())) {
                const startDate = new Date(start);
                const defaultExpiry = new Date(startDate);
                defaultExpiry.setFullYear(defaultExpiry.getFullYear() + 1);
                updatedUser.vipExpiry = defaultExpiry.toISOString();
            }
        }

        setFormData(updatedUser);
    }, [user]);

    const referrer = usersDb?.find(u => u.id === formData.referrerId);

    if (!user) return null;

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = () => {
        onSave(formData);
    };


    const handleDurationChange = (daysStr) => {
        const days = parseInt(daysStr);
        if (isNaN(days)) return;

        const now = new Date();
        const newExpiry = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        
        handleChange('vipExpiry', newExpiry.toISOString());
    };

    // Sync input with formData
    useEffect(() => {
        if (formData.vipExpiry) {
             setDurationInputValue(getRemainingTime(formData.vipExpiry).toString());
        }
    }, [formData.vipExpiry]);

    const handleDurationInputBlur = () => {
        const val = parseInt(durationInputValue);
        if (!durationInputValue || isNaN(val) || val <= 0) {
             setDurationInputValue(getRemainingTime(formData.vipExpiry).toString());
        }
    };

    const handleDurationInputChangeWrapper = (e) => {
        const val = e.target.value;
        setDurationInputValue(val);
        
        const days = parseInt(val);
        if (!isNaN(days) && days > 0) {
            handleDurationChange(val);
        }
    };

    const handleVipChange = (level) => {
        const updates = { vipLevel: level };
        
        if (level !== 'normal' && formData.vipLevel === 'normal') {
            // If switching from normal to VIP/SVIP, set default 1 year duration if no dates exist
            const now = new Date();
            const nextYear = new Date(now);
            nextYear.setFullYear(nextYear.getFullYear() + 1);
            
            if (!formData.vipStartTime) updates.vipStartTime = now.toISOString();
            if (!formData.vipExpiry) updates.vipExpiry = nextYear.toISOString();
        }
        
        setFormData(prev => ({ ...prev, ...updates }));
    };

    const roleOptions = [
        { value: 'user', label: '普通用户' },
        { value: 'agent', label: '代理商' },
        { value: 'admin', label: '管理员' }
    ];

    const agentDurationOptions = [
        { value: '', label: '选择时长 (默认当前/1年)' },
        { value: '1w', label: '一周' },
        { value: '1m', label: '一个月' },
        { value: '3m', label: '三个月' },
        { value: '6m', label: '半年' },
        { value: '1y', label: '一年' },
        { value: 'forever', label: '永久' }
    ];

    const vipOptions = [
        { value: 'normal', label: '普通会员' },
        { value: 'vip', label: 'VIP' },
        { value: 'svip', label: 'SVIP' }
    ];

    const handleDelete = (e) => {
        // Stop propagation to prevent any parent click handlers
        e.preventDefault();
        e.stopPropagation();
        setShowDeleteConfirm(true);
    };

    const confirmDelete = (e) => {
        if (e) {
            e.stopPropagation();
            e.preventDefault();
        }
        if (onDelete) {
            onDelete(formData.id);
        }
        setShowDeleteConfirm(false);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm" onMouseDown={(e) => {
            // Only close if clicking the backdrop, not the modal content
            if (e.target === e.currentTarget && !showDeleteConfirm) {
                onClose();
            }
        }}>
           <div className="glass rounded-2xl p-0 w-full max-w-2xl border border-[var(--glass-border-inner)] animate-scale-in max-h-[85vh] flex flex-col shadow-2xl overflow-hidden relative" onClick={(e) => e.stopPropagation()}>
              
              {/* Delete Confirmation Overlay */}
              {showDeleteConfirm && (
                  <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={(e) => {
                      e.stopPropagation();
                      setShowDeleteConfirm(false);
                  }}>
                      <div className="bg-white border border-red-100 shadow-2xl rounded-2xl p-6 max-w-sm w-full mx-4 text-center transform scale-100 animate-scale-in" onClick={(e) => e.stopPropagation()}>
                          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
                              <AlertTriangle size={24} />
                          </div>
                          <h4 className="text-lg font-bold text-gray-900 mb-2">确认删除用户？</h4>
                          <p className="text-sm text-gray-500 mb-6">
                              您确定要删除用户 <span className="font-bold text-gray-700">{formData.username}</span> (ID: {formData.id}) 吗？此操作无法撤销。
                          </p>
                          <div className="flex gap-3">
                              <button 
                                  onClick={(e) => {
                                      e.stopPropagation();
                                      setShowDeleteConfirm(false);
                                  }}
                                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition-colors"
                              >
                                  取消
                              </button>
                              <button 
                                  onClick={confirmDelete}
                                  className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 shadow-lg shadow-red-500/30 transition-colors"
                              >
                                  确认删除
                              </button>
                          </div>
                      </div>
                  </div>
              )}

              <div className="p-5 border-b border-[var(--glass-border-outer)] flex justify-between items-center bg-[var(--glass-bg)] backdrop-blur-md z-10">
                  <div>
                      <h3 className="text-xl font-bold text-[var(--glass-text-primary)]">编辑用户</h3>
                      <p className="text-xs text-[var(--glass-text-secondary)] mt-0.5">ID: {formData.id} · {formData.username}</p>
                  </div>
                  <button 
                      onClick={handleDelete}
                      className="p-2 rounded-xl text-red-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                      title="删除用户"
                  >
                      <Trash2 size={18} />
                  </button>
              </div>
              
              <div className="overflow-y-auto custom-scrollbar p-6 space-y-8 bg-[var(--glass-bg)]/50">
                 
                 {/* 基础信息 */}
                 <section className="relative z-30">
                     <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                         <span className="w-1 h-4 bg-blue-500 rounded-full"></span>
                         基础信息
                     </h4>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">用户名</label>
                            <input 
                              type="text" 
                              value={formData.username} 
                              onChange={(e) => handleChange('username', e.target.value)}
                              className="glass-input w-full"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">登录密码</label>
                            <input 
                              type="text" 
                              value={formData.password} 
                              onChange={(e) => handleChange('password', e.target.value)}
                              className="glass-input w-full"
                            />
                        </div>
                        <div>
                            <CustomSelect 
                                label="会员等级"
                                value={formData.vipLevel || 'normal'}
                                onChange={(e) => handleVipChange(e.target.value)}
                                options={vipOptions}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">注册时间</label>
                            <CustomDatePicker 
                                value={formData.createdAt}
                                onChange={(val) => handleChange('createdAt', val)}
                            />
                        </div>
                     </div>
                 </section>

                 {/* 权限设置 */}
                 <section className="relative z-20">
                     <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                         <span className="w-1 h-4 bg-purple-500 rounded-full"></span>
                         权限设置
                     </h4>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <CustomSelect 
                                label="角色身份"
                                value={formData.role}
                                onChange={(e) => handleChange('role', e.target.value)}
                                options={roleOptions}
                            />
                            {/* Admin can also be Agent */}
                            {formData.role === 'admin' && (
                                <div className="mt-3 ml-1">
                                    <label className="flex items-center gap-3 p-3 rounded-xl border border-[var(--glass-border-outer)] bg-[var(--glass-bg)]/50 cursor-pointer hover:bg-[var(--glass-border-outer)]/50 transition-all group">
                                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${formData.isAgent ? 'bg-blue-500 border-blue-500' : 'border-gray-400 bg-transparent'}`}>
                                            {formData.isAgent && (
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                                                    <polyline points="20 6 9 17 4 12"></polyline>
                                                </svg>
                                            )}
                                        </div>
                                        <input 
                                            type="checkbox" 
                                            id="isAgent"
                                            checked={formData.isAgent || false}
                                            onChange={(e) => handleChange('isAgent', e.target.checked)}
                                            className="hidden"
                                        />
                                        <span className="text-xs font-bold text-[var(--glass-text-secondary)] group-hover:text-[var(--glass-text-primary)] transition-colors select-none">同时开启代理商权限</span>
                                    </label>
                                </div>
                            )}
                        </div>
                        
                        {(formData.role === 'agent' || (formData.role === 'admin' && formData.isAgent)) && (
                            <div className="animate-fade-in-up">
                                <CustomSelect 
                                    label="代理有效期"
                                    value={formData.agentDuration || ''}
                                    onChange={(e) => handleChange('agentDuration', e.target.value)}
                                    options={agentDurationOptions}
                                    placeholder="选择时长 (默认当前/1个月)"
                                />
                                {formData.agentExpiry && (
                                    <p className="text-[10px] text-[var(--glass-accent)] mt-1.5 ml-1">当前到期: {new Date(formData.agentExpiry).toLocaleString()}</p>
                                )}
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">专属折扣 <span className="font-normal text-[var(--glass-text-tertiary)]">(0.1-1.0)</span></label>
                            <input 
                              type="number" 
                              step="0.01"
                              min="0.1"
                              max="1.0"
                              placeholder="留空则跟随等级"
                              value={formData.customDiscount || ''} 
                              onChange={(e) => handleChange('customDiscount', e.target.value === '' ? null : parseFloat(e.target.value))}
                              className="glass-input w-full"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">上级用户 ID</label>
                            <input 
                              type="number" 
                              value={formData.referrerId || ''} 
                              onChange={(e) => handleChange('referrerId', e.target.value ? parseInt(e.target.value) : null)}
                              className="glass-input w-full"
                              placeholder="留空表示无上级"
                            />
                            {formData.referrerId && (
                                <p className={`text-[10px] mt-1.5 ml-1 ${referrer ? 'text-green-500' : 'text-red-500'}`}>
                                    {referrer ? `✓ 上级: ${referrer.username}` : '✗ 用户不存在'}
                                </p>
                            )}
                        </div>
                        
                        {/* VIP Information Integrated */}
                        {formData.vipLevel !== 'normal' && (
                            <div className="col-span-1 md:col-span-2 pt-4 mt-2 border-t border-[var(--glass-border-outer)] animate-fade-in-up">
                                <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                                    <span className="w-1 h-4 bg-amber-500 rounded-full"></span>
                                    VIP 信息
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">VIP 开通时间</label>
                                        <CustomDatePicker 
                                            value={formData.vipStartTime}
                                            onChange={(val) => handleChange('vipStartTime', val)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">VIP 到期时间</label>
                                        <CustomDatePicker 
                                            value={formData.vipExpiry}
                                            onChange={(val) => handleChange('vipExpiry', val)}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-1.5 ml-1">剩余时长 (天)</label>
                                        <div className="flex items-center gap-2">
                                            <input 
                                                type="number" 
                                                min="0"
                                                className="glass-input w-full font-mono text-blue-500 font-bold"
                                                value={durationInputValue}
                                                onChange={handleDurationInputChangeWrapper}
                                                onBlur={handleDurationInputBlur}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                     </div>
                 </section>

                 {/* 资金管理 */}
                 <section className="relative z-10">
                     <h4 className="text-sm font-bold text-[var(--glass-text-primary)] mb-4 flex items-center gap-2">
                         <span className="w-1 h-4 bg-green-500 rounded-full"></span>
                         资金管理
                     </h4>
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-[var(--glass-border-outer)]/30 p-3 rounded-xl border border-[var(--glass-border-outer)]">
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-2">可用余额</label>
                            <div className="relative group">
                                <input 
                                  type="number" 
                                  value={formData.balance === undefined ? '' : formData.balance} 
                                  onChange={(e) => handleChange('balance', e.target.value)}
                                  className="bg-transparent border-none w-full p-0 text-xl font-mono font-bold text-[var(--glass-text-primary)] focus:ring-0 outline-none focus:outline-none placeholder-gray-300"
                                  placeholder="0.00"
                                />
                                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left"></div>
                            </div>
                            <span className="text-[10px] text-[var(--glass-text-tertiary)] mt-1 block">USDT</span>
                        </div>
                        <div className="bg-[var(--glass-border-outer)]/30 p-3 rounded-xl border border-[var(--glass-border-outer)]">
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-2">冻结余额</label>
                            <div className="relative group">
                                <input 
                                  type="number" 
                                  value={formData.frozenBalance === undefined ? '' : formData.frozenBalance} 
                                  onChange={(e) => handleChange('frozenBalance', e.target.value)}
                                  className="bg-transparent border-none w-full p-0 text-xl font-mono font-bold text-[var(--glass-text-primary)] focus:ring-0 outline-none focus:outline-none placeholder-gray-300"
                                  placeholder="0.00"
                                />
                                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left"></div>
                            </div>
                            <span className="text-[10px] text-[var(--glass-text-tertiary)] mt-1 block">USDT</span>
                        </div>
                        <div className="bg-[var(--glass-border-outer)]/30 p-3 rounded-xl border border-[var(--glass-border-outer)]">
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-2">返利余额</label>
                            <div className="relative group">
                                <input 
                                  type="number" 
                                  value={formData.rebateBalance === undefined ? '' : formData.rebateBalance} 
                                  onChange={(e) => handleChange('rebateBalance', e.target.value)}
                                  className="bg-transparent border-none w-full p-0 text-xl font-mono font-bold text-[var(--glass-text-primary)] focus:ring-0 outline-none focus:outline-none placeholder-gray-300"
                                  placeholder="0.00"
                                />
                                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left"></div>
                            </div>
                            <span className="text-[10px] text-[var(--glass-text-tertiary)] mt-1 block">USDT</span>
                        </div>
                        <div className="bg-[var(--glass-border-outer)]/30 p-3 rounded-xl border border-[var(--glass-border-outer)]">
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-2">累计充值</label>
                            <div className="relative group">
                                <input 
                                  type="number" 
                                  value={formData.totalRecharge === undefined ? '' : formData.totalRecharge} 
                                  onChange={(e) => handleChange('totalRecharge', e.target.value)}
                                  className="bg-transparent border-none w-full p-0 text-xl font-mono font-bold text-[var(--glass-text-primary)] focus:ring-0 outline-none focus:outline-none placeholder-gray-300"
                                  placeholder="0.00"
                                />
                                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left"></div>
                            </div>
                            <span className="text-[10px] text-[var(--glass-text-tertiary)] mt-1 block">USDT</span>
                        </div>
                        <div className="bg-[var(--glass-border-outer)]/30 p-3 rounded-xl border border-[var(--glass-border-outer)]">
                            <label className="block text-xs font-bold text-[var(--glass-text-secondary)] mb-2">累计消费</label>
                            <div className="relative group">
                                <input 
                                  type="number" 
                                  value={formData.totalConsume === undefined ? '' : formData.totalConsume} 
                                  onChange={(e) => handleChange('totalConsume', e.target.value)}
                                  className="bg-transparent border-none w-full p-0 text-xl font-mono font-bold text-[var(--glass-text-primary)] focus:ring-0 outline-none focus:outline-none placeholder-gray-300"
                                  placeholder="0.00"
                                />
                                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-purple-500 scale-x-0 group-focus-within:scale-x-100 transition-transform origin-left"></div>
                            </div>
                            <span className="text-[10px] text-[var(--glass-text-tertiary)] mt-1 block">USDT</span>
                        </div>
                     </div>
                 </section>
              </div>
              
              <div className="p-4 border-t border-[var(--glass-border-outer)] bg-[var(--glass-bg)] flex justify-end gap-3 z-10">
                 <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-[var(--glass-border-outer)] text-[var(--glass-text-secondary)] font-medium hover:bg-black/5 transition-colors text-sm">取消</button>
                 <button onClick={handleSave} className="px-5 py-2.5 rounded-xl bg-[var(--glass-accent)] text-white font-bold hover:brightness-110 transition-all shadow-lg shadow-[var(--glass-accent)]/20 active:scale-95 text-sm">保存更改</button>
              </div>
           </div>
        </div>
    );
};

export default EditUserModal;
