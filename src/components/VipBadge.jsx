import React from 'react';
import { Crown, Gem, User } from 'lucide-react';

const VipBadge = ({ level, className = '' }) => {
  const getBadgeConfig = (lvl) => {
    switch (lvl) {
      case 'svip':
        return {
          text: 'SVIP至尊会员',
          classes: 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md border border-purple-400/20 whitespace-nowrap',
          icon: <Gem size={13} className="mr-1.5 text-purple-100 shrink-0" />
        };
      case 'vip':
        return {
          text: 'VIP会员',
          classes: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md border border-orange-400/20 whitespace-nowrap',
          icon: <Crown size={13} className="mr-1.5 text-amber-100 shrink-0" />
        };
      default:
        return {
          text: '普通会员',
          classes: 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md border border-blue-400/20 whitespace-nowrap',
          icon: <User size={13} className="mr-1.5 text-blue-100 shrink-0" />
        };
    }
  };

  const config = getBadgeConfig(level);

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center w-fit ${config.classes} ${className}`} style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      {config.icon}
      {config.text}
    </span>
  );
};

export default VipBadge;