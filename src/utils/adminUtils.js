
export const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${y}-${m}-${d} ${h}:${min}:${s}`;
};

export const getMockLocation = (ip) => {
    if (!ip) return '未知地区';
    if (ip === '::1' || ip === '127.0.0.1' || ip === 'localhost') return '本地开发环境';
    
    // Simple hash to get consistent location for same IP
    let sum = 0;
    if (ip.includes('.')) {
        sum = ip.split('.').reduce((acc, part) => acc + (parseInt(part) || 0), 0);
    } else {
        sum = ip.length;
    }
    
    const locations = [
        '中国北京', '中国上海', '中国广州', '中国深圳', '中国成都', 
        '中国杭州', '中国武汉', '中国西安', '中国南京', '中国重庆',
        '中国香港', '中国台湾'
    ];
    return locations[sum % locations.length];
};

export const isUserOnline = (lastActiveTime) => {
    if (!lastActiveTime) return false;
    const diff = new Date() - new Date(lastActiveTime);
    return diff < 5 * 60 * 1000; // < 5 mins considered online
};

export const formatAmount = (amount) => {
    const val = parseFloat(amount);
    if (isNaN(val)) return '0.00';
    // Use floor to truncate to 2 decimal places without rounding up if desired,
    // or just toFixed(2) for standard rounding.
    // User asked "preserve 2 decimal places" (保留小数点后2位), usually implies standard formatting.
    // However, for finance, sometimes floor is preferred to avoid over-displaying.
    // But standard UI display usually uses toFixed(2).
    // Let's stick to toFixed(2) as it's the standard interpretation unless "truncate" is specified.
    return val.toFixed(2);
};

export const getAvatarUrl = (avatar, username = '') => {
    if (!avatar) {
        return `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
    }
    // If avatar is a local path (starts with /), return as-is (relative URL works fine with proxy)
    // Otherwise return as-is (already a full URL)
    return avatar;
};
