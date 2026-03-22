const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
require('dotenv').config();

// 从 ConfigContext.jsx 迁移默认配置
const defaultUsdtConfig = {
    paymentMode: 'round_robin',
    rotationInterval: 10,
    wallets: [{ id: 1, address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', network: 'TRC20', label: '默认钱包' }],
    exchangeRate: 1,
    minRecharge: 100,
    minWithdrawal: 100,
    instructions: '请务必使用TRC20网络转账，转账后请联系客服查收。'
};

const defaultAdminPath = 'tannel12478';

const defaultBannerConfig = {
    tag: "2026 限时大促进行中",
    title1: "全平台直播充值",
    title2: "安全 · 极速 · 低价",
    description: "支持抖音、快手、B站等主流平台。USDT支付安全无忧，24小时自动发货，百万用户的信赖之选。",
    cardTitle: "限时特惠",
    cardDate: "1月1日 - 12月31日",
    cardTag: "HOT"
};

const defaultFaqConfig = [
    { q: '在平台上充值有风险吗？', a: '风险极低。我们的货源均为官方正规渠道，资金来源透明。平台运营多年，拥有完善的风控体系，您可以放心充值。' },
    { q: '为什么充值价格这么便宜？', a: '我们拥有特殊的官方合作渠道和批量采购优势，因此可以将价格压到最低回馈用户。您可以放心购买，所有充值均为官方直充。' },
    { q: '为什么只支持USDT虚拟货币支付？', a: '为了保障用户和平台的资金安全与隐私，我们目前主要支持USDT支付。这种方式不仅安全，而且无国界限制，手续费低，到账速度快。' },
    { q: '我不懂如何使用虚拟货币支付怎么办？', a: '您可以查看我们提供的详细教程，或者联系24小时在线客服。我们会一步步指导您完成支付，其实非常简单，一学就会。' },
    { q: '支付后没有到账怎么办？', a: '正常情况下，支付后1-5分钟内即可到账。如果超过24小时未到账，请立即联系我们的在线客服，我们将第一时间为您核查处理，承诺超时赔付。' }
];

const defaultFooterConfig = {
    brandName1: "StarLink",
    brandName2: "Pay",
    description: "全球领先的数字娱乐充值平台，提供安全、极速、低价的充值服务。",
    copyright: "© 2025 StarLinkPay. All rights reserved.",
    links: { twitter: "#", facebook: "#", instagram: "#", github: "#" }
};

const defaultFeedConfig = { enabled: true, minDelay: 800, maxDelay: 2500, nicknames: [] };
const defaultRegisterConfig = { invitationCodeRequired: true };
const defaultContactConfig = {
    telegram: "https://t.me/StarLinkPaySupport",
    contacts: [
      { id: 1, name: '客服1', link: 'https://t.me/StarLinkPaySupport' }
    ]
};
const defaultBasicConfig = {
    siteTitle: "StarLink Pay | 全球数字娱乐充值平台",
    favicon: "/favicon.ico"
};
const defaultTags = [
    { id: 1, name: '热门', color: 'from-pink-500 to-rose-500' },
    { id: 2, name: '推荐', color: 'from-purple-500 to-indigo-500' },
    { id: 3, name: '特惠', color: 'from-orange-500 to-red-500' },
    { id: 4, name: '限时', color: 'from-blue-500 to-blue-500' },
    { id: 5, name: '新品', color: 'from-green-500 to-emerald-500' }
];
const defaultTutorials = [
    { id: 1, title: '如何充值抖币？', type: 'video', content: 'https://www.youtube.com/embed/dQw4w9WgXcQ', thumbnail: 'https://placehold.co/600x400/2563EB/ffffff?text=Douyin+Tutorial', description: '3分钟学会使用 USDT 充值抖币，安全极速。', views: 1258, isFeatured: true, date: '2024-03-15' },
    { id: 2, title: '什么是 USDT？', type: 'article', content: '...', thumbnail: 'https://placehold.co/600x400/10B981/ffffff?text=What+is+USDT', description: '新手必读：了解加密货币的基础知识，开启数字支付之旅。', views: 3420, isFeatured: true, date: '2024-05-22' },
    { id: 3, title: '充值未到账怎么办？', type: 'article', content: '...', thumbnail: 'https://placehold.co/600x400/EF4444/ffffff?text=Help+Center', description: '资金安全保障：遇到问题不要慌，官方客服帮您解决。', views: 890, isFeatured: true, date: '2024-08-10' }
];

const defaultQueueConfig = {
    active: true,
    ranges: {
        normal: { min: 100, max: 300 },
        vip: { min: 20, max: 50 },
        svip: { min: 1, max: 5 }
    },
    simulation: {
        decrementRange: { min: 1, max: 3 },
        intervalRange: { min: 2, max: 5 }
    },
    maintenance: {
        title: '充值系统维护中',
        message: '为提供更优质、稳定的充值服务，系统正在进行计划内的临时维护升级。在此期间，所有新订单将被暂停接收，已有订单处理可能会稍有延迟。',
        estimatedTime: '待定通知'
    },
    activeMessage: {
        title: '充值系统正常运行',
        subTitle: '通道畅通',
        avgTime: '1-3',
        load: '正常',
        successRate: '99.9'
    }
};

// --- Avatar Generator (DiceBear Avataaars) with Local Storage ---
const fs = require('fs');
const https = require('https');

// 创建头像存储目录
const avatarDir = path.join(__dirname, 'uploads', 'avatars');
if (!fs.existsSync(avatarDir)) {
    fs.mkdirSync(avatarDir, { recursive: true });
}

const downloadAvatar = (seed) => {
    return new Promise((resolve, reject) => {
        const avatarUrl = `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}`;
        const filename = `avatar_${seed}.svg`;
        const filepath = path.join(avatarDir, filename);

        // 如果文件已存在，直接返回
        if (fs.existsSync(filepath)) {
            resolve(`/uploads/avatars/${filename}`);
            return;
        }

        https.get(avatarUrl, (response) => {
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to download avatar: ${response.statusCode}`));
                return;
            }

            const fileStream = fs.createWriteStream(filepath);
            response.pipe(fileStream);

            fileStream.on('finish', () => {
                fileStream.close();
                resolve(`/uploads/avatars/${filename}`);
            });

            fileStream.on('error', (err) => {
                fs.unlink(filepath, () => {}); // 删除不完整的文件
                reject(err);
            });
        }).on('error', (err) => {
            reject(err);
        });
    });
};

const generateRandomAvatar = async () => {
    // 生成一个随机的 seed
    const seed = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

    try {
        // 下载头像到本地
        const localPath = await downloadAvatar(seed);

        return {
            url: localPath,
            components: { seed },
            style: 'avataaars',
            version: '9.x'
        };
    } catch (error) {
        console.error('Error downloading avatar:', error.message);
        // 如果下载失败，返回一个备用的 API URL
        return {
            url: `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}`,
            components: { seed },
            style: 'avataaars',
            version: '9.x'
        };
    }
};

const sequelize = new Sequelize(
    process.env.DB_NAME || 'douyin_recharge',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || 'root',
    {
        host: process.env.DB_HOST || '127.0.0.1',
        port: process.env.DB_PORT || 3306,
        dialect: 'mysql',
        logging: false,
        pool: { max: 5, min: 0, acquire: 30000, idle: 10000 },
        timezone: '+08:00',
        dialectOptions: {
            charset: 'utf8mb4',
            collate: 'utf8mb4_unicode_ci'
        },
        define: {
            freezeTableName: true, // [CRITICAL] Linux MySQL case sensitivity fix: force table names to match model names exactly
            underscored: false,    // Maintain camelCase for column names
            timestamps: false       // Disabled to match existing schema if it lacks them
        }
    }
);

// --- Models ---

// Helper: Ensure JSON fields are handled correctly (fallback to string if driver fails)
const handleJson = (val) => {
    if (typeof val === 'string') {
        try { return JSON.parse(val); } catch (e) { return []; }
    }
    return val || [];
};

// 1. Levels (等级/权益表)
const Level = sequelize.define('levels', { // [MODIFIED] Force lowercase 'levels'
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false }, // 普通/VIP/SVIP
    discount_rate: { type: DataTypes.DECIMAL(16, 4), defaultValue: 1.0000 }, 
    threshold: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 }, // 升级消费额
    buy_price: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 }, // 直接购买价
    duration: { type: DataTypes.INTEGER, defaultValue: 0 }, // 有效天数, 0 = permanent
});

// 2. Users (用户/代理表)
const User = sequelize.define('users', { // [MODIFIED] Force lowercase 'users'
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(191), allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    
    // Balance Fields (DECIMAL)
    balance: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    frozen_balance: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    
    // Agent & Hierarchy
    level_id: { type: DataTypes.INTEGER, allowNull: true }, 
    parent_id: { type: DataTypes.INTEGER, allowNull: true }, // 邀请人
    invite_code: { type: DataTypes.STRING(191), unique: true },
    is_agent: { type: DataTypes.BOOLEAN, defaultValue: false },
    custom_rate: { type: DataTypes.DECIMAL(16, 4), allowNull: true }, // 专属返佣率
    agent_note: { type: DataTypes.STRING, allowNull: true }, // 内部分享备注
    
    // Status
    status: { type: DataTypes.INTEGER, defaultValue: 1 }, // 1正常, 0封禁
    role: { type: DataTypes.ENUM('user', 'admin', 'agent'), defaultValue: 'user' },
    
    // Legacy / Compat
    avatar: { type: DataTypes.TEXT, allowNull: true }, // Changed to TEXT to store full DiceBear URLs
    avatarComponents: { type: DataTypes.JSON, allowNull: true }, // Store DiceBear avatar components
    avatarStyle: { type: DataTypes.STRING, defaultValue: 'avataaars' }, // Avatar style (e.g., avataaars)
    vipLevel: { type: DataTypes.STRING, defaultValue: 'normal' }, // Keep for compat until migration
    vipExpiry: { type: DataTypes.DATE, allowNull: true },
    vipStartTime: { type: DataTypes.DATE, allowNull: true },

    // Registration & Timestamps
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }, // User registration time
    
    // Stats
    total_recharge: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    total_consume: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    rebate_balance: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    commission_rate: { type: DataTypes.DECIMAL(16, 4), defaultValue: 30.0000 },
    
    // Others
    agentExpiry: { type: DataTypes.DATE, allowNull: true },
    agentDuration: { type: DataTypes.STRING, allowNull: true },
    referralCode: { type: DataTypes.STRING(191), unique: true }, // Old referral code, maybe migrate to invite_code
    referrerId: { type: DataTypes.INTEGER, allowNull: true } // Old referrer ID
});

// 3. RechargeOrders (充值审核单)
const RechargeOrder = sequelize.define('rechargeorders', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.STRING, primaryKey: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    amount: { type: DataTypes.DECIMAL(16, 4), allowNull: false },
    txid: { type: DataTypes.STRING(191), unique: true, allowNull: true },
    proof_img: { type: DataTypes.TEXT, allowNull: true },
    completionScreenshot: { type: DataTypes.TEXT, allowNull: true }, // Admin proof
    status: { type: DataTypes.ENUM('pending', 'review', 'success', 'rejected'), defaultValue: 'pending' },
    is_real: { type: DataTypes.BOOLEAN, defaultValue: true },
    rejection_reason: { type: DataTypes.STRING, allowNull: true },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'created_at' }
}, { timestamps: false });

// 4. ConsumeOrders (消费/上分订单 - Maps to 'Orders' table)
const Order = sequelize.define('orders', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.STRING, primaryKey: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    
    // Product
    productId: { type: DataTypes.INTEGER, allowNull: true },
    productName: { type: DataTypes.STRING, allowNull: false },
    amount: { type: DataTypes.DECIMAL(16, 4), allowNull: false }, // User paid
    
    // Consume Details
    platform: { type: DataTypes.STRING, allowNull: true },
    account_id: { type: DataTypes.STRING, allowNull: true },
    
    // Profit Snapshots
    cost_price: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    agent_profit: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    admin_profit: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    
    status: { type: DataTypes.ENUM('pending', 'review', 'paid', 'processing', 'success', 'failed', 'cancelled'), defaultValue: 'pending' },
    operator_id: { type: DataTypes.INTEGER, allowNull: true },
    
    // Legacy / Meta
    items: { type: DataTypes.JSON, allowNull: true },
    accountInfo: { type: DataTypes.JSON, allowNull: true },
    paymentMethod: { type: DataTypes.STRING, defaultValue: 'USDT' },
    paymentScreenshot: { type: DataTypes.TEXT, allowNull: true }, // Keep for compatibility if mixed
    completionScreenshot: { type: DataTypes.TEXT, allowNull: true }, // Admin proof
    rejectionReason: { type: DataTypes.STRING, allowNull: true },
    commissionDistributed: { type: DataTypes.BOOLEAN, defaultValue: false },
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// 5. UserActivities (鱼儿活动监控)
const UserActivity = sequelize.define('useractivities', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: true },
    url: { type: DataTypes.STRING, allowNull: true },
    action_name: { type: DataTypes.STRING, allowNull: true },
    duration: { type: DataTypes.INTEGER, defaultValue: 0 },
    ip: { type: DataTypes.STRING, allowNull: true },
    location: { type: DataTypes.STRING, allowNull: true },
    user_agent: { type: DataTypes.STRING, allowNull: true },
    is_impersonated: { type: DataTypes.BOOLEAN, defaultValue: false },
    timestamp: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// 6. ImpersonationLogs
const ImpersonationLog = sequelize.define('impersonationlogs', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    actor_id: { type: DataTypes.INTEGER, allowNull: false },
    target_id: { type: DataTypes.INTEGER, allowNull: false },
    login_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    ip: { type: DataTypes.STRING, allowNull: true }
});

// 7. Wallets
const Wallet = sequelize.define('wallets', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    address: { type: DataTypes.STRING, allowNull: false },
    label: { type: DataTypes.STRING, allowNull: true },
    weight: { type: DataTypes.INTEGER, defaultValue: 1 },
    total_received: { type: DataTypes.DECIMAL(16, 4), defaultValue: 0.0000 },
    network: { type: DataTypes.STRING, defaultValue: 'TRC20' }
});

// 8. Categories
const Category = sequelize.define('categories', { // [MODIFIED] Force lowercase name matching SQL dump
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
    icon: { type: DataTypes.STRING, allowNull: true },
    description: { type: DataTypes.STRING, allowNull: true },
    originalPrice: DataTypes.INTEGER,
    usdtPrice: DataTypes.INTEGER,
    rating: DataTypes.FLOAT,
    reviewCount: DataTypes.STRING,
    soldCount: DataTypes.STRING,
     productDetails: DataTypes.TEXT,
    notices: DataTypes.TEXT,
    productNotes: DataTypes.TEXT,
    tag: DataTypes.STRING,
    reviews: DataTypes.TEXT,
    images: DataTypes.TEXT
});

// 8.5 Category Carousels (轮播图表)
const CategoryCarousel = sequelize.define('category_carousels', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    categoryId: { type: DataTypes.INTEGER, allowNull: false },
    imageUrl: { type: DataTypes.STRING, allowNull: false },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 }
});

// 8.6 Nicknames (用户昵称表)
const Nickname = sequelize.define('nicknames', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(191), allowNull: false, unique: true },
    isUsed: { type: DataTypes.BOOLEAN, defaultValue: false },
    usedBy: { type: DataTypes.INTEGER, allowNull: true }, // 使用该昵称的用户 ID
    createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// 9. Products
const Product = sequelize.define('products', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    usdtPrice: { type: DataTypes.INTEGER, allowNull: false },
    originalPrice: { type: DataTypes.INTEGER, allowNull: true },
    amount: { type: DataTypes.INTEGER, defaultValue: 1 },
    currency: { type: DataTypes.STRING, defaultValue: '抖币' },
    categoryId: { type: DataTypes.INTEGER, allowNull: true },
    platform: { type: DataTypes.STRING, allowNull: true },
    tag: { type: DataTypes.STRING, allowNull: true },
    icon: { type: DataTypes.STRING, allowNull: true },
    iconUrl: { type: DataTypes.STRING, allowNull: true },
    isDisplayPrice: { type: DataTypes.BOOLEAN, defaultValue: false },
    isVisible: { type: DataTypes.BOOLEAN, defaultValue: true },
    description: { type: DataTypes.STRING, allowNull: true },
    images: { type: DataTypes.TEXT, allowNull: true }
});

// 10. Configs
const Config = sequelize.define('configs', { // [MODIFIED] Force lowercase
    key: { type: DataTypes.STRING, primaryKey: true },
    value: { type: DataTypes.TEXT, allowNull: false }
});

// 11. Withdraw
const Withdraw = sequelize.define('withdraws', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    amount: { type: DataTypes.DECIMAL(16, 4), allowNull: false },
    status: { type: DataTypes.ENUM('pending', 'approved', 'rejected'), defaultValue: 'pending' },
    address: { type: DataTypes.STRING, allowNull: false },
    network: { type: DataTypes.STRING, defaultValue: 'TRC20' },
    remark: { type: DataTypes.STRING, allowNull: true }
});

// 12. QueueEntry (排单中心)
const QueueEntry = sequelize.define('queueentries', { // [MODIFIED] Force lowercase
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.STRING, allowNull: false, unique: true },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    displayPosition: { type: DataTypes.INTEGER, defaultValue: 0 },
    status: { type: DataTypes.ENUM('waiting', 'recharging', 'completed', 'cancelled', 'failed'), defaultValue: 'waiting' },
    joinTime: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    passedCount: { type: DataTypes.INTEGER, defaultValue: 0 },
    is_virtual: { type: DataTypes.BOOLEAN, defaultValue: false } // To distinguish real vs fake queue items if needed
});

// Relations
Category.hasMany(Product, { foreignKey: 'categoryId' });
Product.belongsTo(Category, { foreignKey: 'categoryId' });

Category.hasMany(CategoryCarousel, { foreignKey: 'categoryId', as: 'carousels' });
CategoryCarousel.belongsTo(Category, { foreignKey: 'categoryId' });

User.hasMany(Order, { foreignKey: 'userId' });
Order.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(RechargeOrder, { foreignKey: 'userId' });
RechargeOrder.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(Withdraw, { foreignKey: 'userId' });
Withdraw.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(UserActivity, { foreignKey: 'userId' });
UserActivity.belongsTo(User, { foreignKey: 'userId' });

User.hasMany(QueueEntry, { foreignKey: 'userId' });
QueueEntry.belongsTo(User, { foreignKey: 'userId' });

// QueueEntry links to Order (Polymorphic-ish, but usually Order table)
// We won't set strict FK to Order table because ID might come from RechargeOrder too? 
// But currently RechargeOrder is for balance topup, Order is for products. 
// Queue usually handles Product Orders.
// Let's set a loose relationship or just keep orderId as string.
// For better query, let's try to belongTo Order if possible, but Order ID is String.
QueueEntry.belongsTo(Order, { foreignKey: 'orderId', targetKey: 'id', constraints: false });

User.belongsTo(Level, { foreignKey: 'level_id' });
User.belongsTo(User, { as: 'Parent', foreignKey: 'parent_id' });
User.hasMany(User, { as: 'Children', foreignKey: 'parent_id' });

module.exports = {
  sequelize,
  User, Category, CategoryCarousel, Product, Order, Config, Withdraw,
  Level, RechargeOrder, UserActivity, ImpersonationLog, Wallet, QueueEntry, Nickname,
  defaultUsdtConfig, defaultAdminPath, defaultBannerConfig, defaultFaqConfig,
  defaultFooterConfig, defaultFeedConfig, defaultRegisterConfig, defaultContactConfig,
  defaultBasicConfig, defaultTags, defaultTutorials, defaultQueueConfig,
  generateRandomAvatar
};
