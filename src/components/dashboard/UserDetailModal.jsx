import React from 'react';
import { X, User, Calendar, DollarSign, Lock, Shield, Clock, MapPin } from 'lucide-react';
import { formatDate, getAvatarUrl } from '../../utils/adminUtils';

const UserDetailModal = ({ user, onClose }) => {
  if (!user) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="glass rounded-2xl w-full max-w-lg overflow-hidden border border-[var(--glass-border-outer)] shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="relative h-24 bg-gradient-to-r from-blue-600 to-indigo-600">
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-black/20 hover:bg-black/40 text-white rounded-full transition-colors z-10"
          >
            <X size={20} />
          </button>
          <div className="absolute -bottom-10 left-8">
            <div className="w-20 h-20 rounded-full bg-white p-1 shadow-lg">
              <img
                src={getAvatarUrl(user.avatar, user.username)}
                alt={user.username}
                className="w-full h-full rounded-full object-cover bg-gray-100"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="pt-12 px-8 pb-8 bg-white">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-[var(--glass-text-primary)] flex items-center gap-2">
                {user.username}
                <span className={`text-xs px-2 py-0.5 rounded-full border ${
                  user.role === 'agent' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' : 
                  'bg-gray-500/10 text-gray-500 border-gray-500/20'
                }`}>
                  {user.role === 'agent' ? '代理商' : '用户'}
                </span>
              </h2>
              <p className="text-sm text-[var(--glass-text-secondary)] font-mono mt-1">ID: {user.id}</p>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1.5 ${
              user.status === 'banned' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'
            }`}>
              {user.status === 'banned' ? <Lock size={14} /> : <Shield size={14} />}
              {user.status === 'banned' ? '已封禁' : '正常'}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-3 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border-outer)]">
              <div className="text-xs text-[var(--glass-text-secondary)] mb-1 flex items-center gap-1">
                <DollarSign size={12} /> 账户余额
              </div>
              <div className="text-lg font-bold text-blue-500 font-mono">
                {(parseFloat(user.balance) || 0).toFixed(2)} <span className="text-xs">USDT</span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--glass-bg)] border border-[var(--glass-border-outer)]">
              <div className="text-xs text-[var(--glass-text-secondary)] mb-1 flex items-center gap-1">
                <DollarSign size={12} /> 累计充值
              </div>
              <div className="text-lg font-bold text-green-500 font-mono">
                {(parseFloat(user.totalRecharge) || 0).toFixed(2)} <span className="text-xs">USDT</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-[var(--glass-border-outer)]">
              <span className="text-[var(--glass-text-secondary)] flex items-center gap-2">
                <Calendar size={14} /> 注册时间
              </span>
              <span className="font-mono text-[var(--glass-text-primary)]">
                {formatDate(user.createdAt)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--glass-border-outer)]">
              <span className="text-[var(--glass-text-secondary)] flex items-center gap-2">
                <Clock size={14} /> 最近登录
              </span>
              <span className="font-mono text-[var(--glass-text-primary)]">
                {formatDate(user.lastLoginTime)}
              </span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-[var(--glass-border-outer)]">
              <span className="text-[var(--glass-text-secondary)] flex items-center gap-2">
                <MapPin size={14} /> 登录 IP
              </span>
              <div className="text-right">
                <div className="font-mono text-[var(--glass-text-primary)]">{user.lastLoginIp || '-'}</div>
                {user.lastLoginLocation && (
                  <div className="text-xs text-[var(--glass-text-tertiary)]">{user.lastLoginLocation}</div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[var(--glass-border-outer)]">
             <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 shadow-sm">
                <div className="p-1.5 bg-amber-100 rounded-full text-amber-600 shrink-0 mt-0.5">
                    <Shield size={14} strokeWidth={2.5} />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-amber-800 mb-1">权限说明</h4>
                    <p className="text-xs text-amber-700/80 leading-relaxed">
                        作为代理商，您拥有查看下级用户基本信息的权限。若需修改用户状态、余额或进行其他敏感操作，请联系系统管理员处理。
                    </p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetailModal;
