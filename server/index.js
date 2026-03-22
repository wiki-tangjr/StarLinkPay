const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const crypto = require('crypto');
const https = require('https'); // For Telegram
const { Op } = require('sequelize');
const {
    sequelize, User, Category, CategoryCarousel, Product, Order, Config, Withdraw,
    Level, RechargeOrder, UserActivity, ImpersonationLog, Wallet, QueueEntry, Nickname,
    defaultUsdtConfig, defaultAdminPath, defaultBannerConfig, defaultFaqConfig,
    defaultFooterConfig, defaultFeedConfig, defaultRegisterConfig, defaultContactConfig,
    defaultBasicConfig, defaultTags, defaultTutorials, defaultQueueConfig, generateRandomAvatar
} = require('./db');

const path = require('path');
const fs = require('fs');
const multer = require('multer');
const pinyin = require('pinyin');

const SECRET_KEY = process.env.SECRET_KEY || 'douyin_recharge_secret_key_change_me_in_prod'; 
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '';

// --- Feed Logic (Server-Side) ---
let feedBuffer = [];

const generateFakeFeedItem = async () => {
    try {
        const feedConfig = (await Config.findByPk('site_feed_config'))?.value || defaultFeedConfig;
        if (!feedConfig.enabled) return;

        const nicknames = feedConfig.nicknames && feedConfig.nicknames.length > 0 
            ? feedConfig.nicknames 
            : ['User_888', 'User_666', 'Alice', 'Bob', 'Chen', 'David'];
            
        const randomUser = nicknames[Math.floor(Math.random() * nicknames.length)];
        let maskedUser = randomUser;
        if (randomUser.length > 4) {
            maskedUser = `${randomUser.substring(0, 2)}***${randomUser.substring(randomUser.length - 2)}`;
        } else {
            maskedUser = `${randomUser.substring(0, 1)}**`;
        }

        const amounts = feedConfig.amounts || ['115', '230', '411', '550'];
        const baseAmount = amounts[Math.floor(Math.random() * amounts.length)];
        
        // VIP Logic
        const rand = Math.random();
        let vipLevel = 'normal';
        let discount = 1;
        if (rand > 0.9) { vipLevel = 'svip'; discount = 0.8; }
        else if (rand > 0.6) { vipLevel = 'vip'; discount = 0.9; }

        const finalAmountValue = Math.floor(parseInt(baseAmount) * discount);
        
        // Fetch products with Category to get the icon
        const products = await Product.findAll({ include: [Category] });
        let randomProduct = { name: '抖币充值', icon: '💎' };
        let productIcon = '💎';

        if (products.length > 0) {
            randomProduct = products[Math.floor(Math.random() * products.length)];
            // Priority: Category Icon -> Product Icon -> Default
            if (randomProduct.Category && randomProduct.Category.icon) {
                productIcon = randomProduct.Category.icon;
            } else if (randomProduct.icon) {
                productIcon = randomProduct.icon;
            }
        }

        const newItem = {
            id: Date.now() + Math.random(),
            user: maskedUser,
            product: randomProduct.name,
            productIcon: productIcon,
            amount: `${finalAmountValue} USDT`,
            amountValue: finalAmountValue,
            originalAmount: `${baseAmount} USDT`,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}&backgroundColor=b6e3f4,c0aede,d1d4f9`,
            time: '刚刚',
            timestamp: Date.now(),
            vipLevel,
            isFake: true
        };

        feedBuffer.unshift(newItem);
        if (feedBuffer.length > 20) feedBuffer.pop();
    } catch (e) {
        console.error('Feed generation error:', e);
    }
};

const scheduleNextFeedItem = () => {
    // 3 minutes (180000ms) to 20 minutes (1200000ms)
    const minDelay = 3 * 60 * 1000;
    const maxDelay = 20 * 60 * 1000;
    const delay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
    
    console.log(`[FEED] Next fake feed item scheduled in ${(delay/1000/60).toFixed(1)} minutes`);

    setTimeout(async () => {
        await generateFakeFeedItem();
        scheduleNextFeedItem();
    }, delay);
};

// Start the loop
scheduleNextFeedItem();

const addToFeed = async (order, user) => {
    let productIcon = '💎';
    
    // Try to fetch icon from DB if productId is present
    try {
        if (order.productId) {
            const product = await Product.findByPk(order.productId, { include: [Category] });
            if (product) {
                if (product.Category && product.Category.icon) {
                    productIcon = product.Category.icon;
                } else if (product.icon) {
                    productIcon = product.icon;
                }
            }
        } else if (order.productName === '在线充值余额') {
             // Optional: Set specific icon for balance recharge if needed
             productIcon = '💰'; 
        }
    } catch (e) {
        console.error('Error fetching product icon for feed:', e);
    }

    const newItem = {
        id: Date.now(),
        user: user.username.substring(0, 2) + '***' + user.username.substring(user.username.length - 2),
        product: order.productName || '在线充值',
        productIcon: productIcon, 
        amount: `${parseFloat(order.amount).toFixed(2)} USDT`,
        amountValue: parseFloat(order.amount),
        originalAmount: `${parseFloat(order.amount).toFixed(2)} USDT`,
        avatar: user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`,
        time: '刚刚',
        timestamp: Date.now(),
        vipLevel: user.vipLevel || 'normal',
        isFake: false
    };
    feedBuffer.unshift(newItem);
    if (feedBuffer.length > 20) feedBuffer.pop();
};

const sendTelegramNotification = (message, photoUrl = null) => {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
        console.log('[TELEGRAM MOCK]', message);
        return;
    }
    
    const text = encodeURIComponent(message);
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage?chat_id=${TELEGRAM_CHAT_ID}&text=${text}&parse_mode=HTML`;
    
    https.get(url, (res) => {
        // Handle response if needed
    }).on('error', (e) => {
        console.error('Telegram Notification Error:', e);
    });
};

const generateToken = (user) => {
    // Set expiration based on role or just a longer default
    // Using 30 days to match the "Remember Me" cookie capability
    const expirationTime = 30 * 24 * 60 * 60 * 1000; 
    
    const payload = JSON.stringify({ 
        id: user.id, 
        role: user.role, 
        username: user.username,
        exp: Date.now() + expirationTime
    });
    const base64Payload = Buffer.from(payload).toString('base64');
    const signature = crypto.createHmac('sha256', SECRET_KEY).update(base64Payload).digest('hex');
    return `${base64Payload}.${signature}`;
};

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access denied: No token provided' });

    if (token.startsWith('user_')) {
        return res.status(403).json({ error: 'Legacy token expired, please login again' });
    }

    const parts = token.split('.');
    if (parts.length !== 2) return res.status(403).json({ error: 'Invalid token format' });

    const [base64Payload, signature] = parts;
    const expectedSignature = crypto.createHmac('sha256', SECRET_KEY).update(base64Payload).digest('hex');

    if (signature !== expectedSignature) {
        return res.status(403).json({ error: 'Invalid token signature' });
    }

    try {
        const payload = JSON.parse(Buffer.from(base64Payload, 'base64').toString());
        if (Date.now() > payload.exp) {
            return res.status(403).json({ error: 'Token expired' });
        }
        req.user = payload; 
        next();
    } catch (e) {
        return res.status(403).json({ error: 'Invalid token payload' });
    }
};

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
};

// Activity Buffer (In-Memory)
const activityBuffer = [];
const MAX_ACTIVITY_LOGS = 1000;

// Activity Logger Middleware
const activityLogger = async (req, res, next) => {
    if (req.method === 'OPTIONS') return next();
    
    const start = Date.now();
    res.on('finish', async () => {
        try {
            if (req.originalUrl.startsWith('/uploads') || req.originalUrl.startsWith('/favicon') || req.originalUrl.includes('activity') || req.originalUrl.includes('feed')) return;
            
            const duration = Date.now() - start;
            let userId = req.user ? req.user.id : null;
            
            // [MODIFIED] Store in memory instead of DB
            const activity = {
                id: Date.now() + Math.random(), // Temporary ID
                userId,
                url: req.originalUrl,
                action_name: `${req.method} ${req.route ? req.route.path : req.path}`,
                duration,
                ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
                user_agent: req.headers['user-agent'],
                is_impersonated: false,
                timestamp: new Date()
            };

            activityBuffer.unshift(activity);
            if (activityBuffer.length > MAX_ACTIVITY_LOGS) {
                activityBuffer.pop();
            }
            
        } catch (e) { 
            // Silent fail for logs
        }
    });
    next();
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // 使用临时文件名，稍后在路由处理器中重命名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

const app = express();
const PORT = 8000;

app.use(cors());
app.use(bodyParser.json({ limit: '50mb', strict: false }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// 设置响应字符编码为 UTF-8
app.use((req, res, next) => {
    if (!req.path.startsWith('/uploads')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// POST /api/upload
app.post('/api/upload', upload.any(), (req, res) => {
    try {
        // 查找 image 文件
        const imageFile = req.files?.find(f => f.fieldname === 'image');
        if (!imageFile) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // 查找 customName 字段
        const customNameField = req.files?.find(f => f.fieldname === 'customName');
        let customName = customNameField?.originalname || req.body?.customName;
        const uploadType = req.body?.uploadType || 'default'; // default, carousel, icon

        console.log('[UPLOAD] imageFile:', imageFile.filename);
        console.log('[UPLOAD] customName:', customName);
        console.log('[UPLOAD] uploadType:', uploadType);

        let finalFilename = imageFile.filename;
        let finalPath = imageFile.path;
        let uploadDir = 'uploads';

        // 根据 uploadType 确定上传目录
        if (uploadType === 'carousel') {
            uploadDir = 'uploads/carousels';
        } else if (uploadType === 'icon') {
            uploadDir = 'uploads/products';
        } else if (uploadType === 'category') {
            uploadDir = 'uploads/categories';
        }

        // 如果提供了 customName，重命名文件
        if (customName) {
            try {
                const pinyin = require('pinyin');
                const namePinyin = pinyin(customName, {
                    style: pinyin.STYLE_NORMAL,
                    heteronym: false
                }).flat().join('').toLowerCase().replace(/\s+/g, '');
                const safeName = namePinyin.replace(/[^a-z0-9_-]/g, '');

                if (safeName) {
                    const ext = path.extname(imageFile.filename);
                    const newFilename = safeName + '_' + Date.now() + ext;
                    const newDir = path.join(__dirname, uploadDir);

                    // 确保目录存在
                    if (!fs.existsSync(newDir)) {
                        fs.mkdirSync(newDir, { recursive: true });
                    }

                    const newPath = path.join(newDir, newFilename);

                    // 移动文件到正确的目录
                    fs.renameSync(imageFile.path, newPath);
                    finalFilename = newFilename;
                    console.log('[UPLOAD] File moved to:', uploadDir, 'with name:', newFilename);
                }
            } catch (e) {
                console.error('[UPLOAD] Rename error:', e.message);
                // 如果重命名失败，使用原始文件名
                const ext = path.extname(imageFile.filename);
                const newDir = path.join(__dirname, uploadDir);
                if (!fs.existsSync(newDir)) {
                    fs.mkdirSync(newDir, { recursive: true });
                }
                const newPath = path.join(newDir, imageFile.filename);
                fs.renameSync(imageFile.path, newPath);
                finalFilename = imageFile.filename;
            }
        } else {
            // 没有 customName，直接移动到目标目录
            const newDir = path.join(__dirname, uploadDir);
            if (!fs.existsSync(newDir)) {
                fs.mkdirSync(newDir, { recursive: true });
            }
            const newPath = path.join(newDir, imageFile.filename);
            fs.renameSync(imageFile.path, newPath);
            finalFilename = imageFile.filename;
        }

        const relativePath = '/' + uploadDir + '/' + finalFilename;
        res.json({ success: true, url: relativePath });
    } catch (error) {
        console.error('[UPLOAD] Error:', error);
        res.status(500).json({ error: 'Upload failed' });
    }
});

// Multer 错误处理中间件
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        console.error('[MULTER ERROR]', err);
        return res.status(400).json({ error: 'File upload error: ' + err.message });
    } else if (err) {
        console.error('[UPLOAD MIDDLEWARE ERROR]', err);
        return res.status(500).json({ error: 'Upload error: ' + err.message });
    }
    next();
});

// --- Logic Helpers ---

const distributeCommission = async (orderId, transaction = null) => {
    try {
        const order = await Order.findByPk(orderId, { transaction });
        if (!order || order.commissionDistributed || order.status !== 'success') return;

        const user = await User.findByPk(order.userId, { transaction });
        if (!user || !user.referrerId) return;

        const referrer = await User.findByPk(user.referrerId, { transaction });
        if (!referrer) return;

        // Default 30% or custom
        const rate = (referrer.commissionRate !== undefined ? referrer.commissionRate : 30) / 100;
        const commission = parseFloat((parseFloat(order.amount) * rate).toFixed(4)); // DECIMAL(16,4)

        if (commission > 0) {
            // Update using Sequelize increment for safety, but here we are in transaction
            referrer.balance = (parseFloat(referrer.balance) || 0) + commission;
            referrer.rebateBalance = (parseFloat(referrer.rebateBalance) || 0) + commission;
            
            await referrer.save({ transaction });
            console.log(`[COMMISSION] Distributed ${commission} to Agent ${referrer.id} for Order ${orderId}`);
        }

        order.commissionDistributed = true;
        // Snapshot profits
        order.agent_profit = commission;
        order.admin_profit = parseFloat(order.amount) - commission; // Simplified
        await order.save({ transaction });

    } catch (e) {
        console.error('[COMMISSION ERROR]', e);
        if (transaction) throw e; 
    }
};

const checkAndUpgradeVip = async (userId, transaction = null) => {
    try {
        const user = await User.findByPk(userId, { transaction });
        if (!user) return;

        // Calculate total RECHARGE (from RechargeOrder) + Consumption (if needed, but usually Recharge)
        const successRecharges = await RechargeOrder.findAll({ 
            where: { userId, status: 'success' },
            transaction
        });
        
        const totalRecharge = successRecharges.reduce((sum, o) => sum + parseFloat(o.amount), 0);

        // Update User Stats
        user.total_recharge = totalRecharge;

        // Find Level
        const levels = await Level.findAll({ order: [['threshold', 'DESC']], transaction });
        let newLevelId = user.level_id;
        
        for (const level of levels) {
            if (totalRecharge >= parseFloat(level.threshold)) {
                newLevelId = level.id;
                break; // Found highest qualifying level
            }
        }
        
        if (newLevelId !== user.level_id) {
            user.level_id = newLevelId;
            // Also update legacy vipLevel string for frontend compat
            const levelObj = levels.find(l => l.id === newLevelId);
            if (levelObj) user.vipLevel = levelObj.name === 'SVIP' ? 'svip' : (levelObj.name === 'VIP' ? 'vip' : 'normal');
            
            console.log(`[VIP UPGRADE] User ${userId} upgraded to Level ID ${newLevelId}`);
        }
        
        await user.save({ transaction });

    } catch (e) {
        console.error('[VIP UPGRADE ERROR]', e);
        if (transaction) throw e;
    }
};

// --- Routes ---

// GET /api/feed
app.get('/api/feed', async (req, res) => {
    res.json(feedBuffer);
});

// GET /api/activity/list
app.get('/api/activity/list', authenticateToken, async (req, res) => {
    try {
        // [MODIFIED] Read from memory buffer
        const activities = activityBuffer.slice(0, 100);
        
        // Enrich with User info (if userId exists)
        const enrichedActivities = await Promise.all(activities.map(async (a) => {
            let user = null;
            if (a.userId) {
                user = await User.findByPk(a.userId, {
                    attributes: ['id', 'username', 'avatar', 'vipLevel', 'balance', 'total_recharge', 'role', 'referrerId']
                });
            }
            return {
                ...a,
                User: user
            };
        }));
        
        // Map to frontend friendly format
        const mapped = enrichedActivities.map(a => ({
            visitorId: a.id,
            user: a.User,
            lastActive: a.timestamp,
            currentAction: a.action_name,
            ip: a.ip,
            location: a.location,
            device: a.user_agent,
            history: [{ action: a.action_name, time: a.timestamp }] // Simplified history
        }));
        
        res.json(mapped);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET /api/agent/:id/dashboard-data
app.get('/api/agent/:id/dashboard-data', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        if (req.user.role !== 'admin' && String(req.user.id) !== id) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        // Get Subordinates
        const users = await User.findAll({ where: { referrerId: id } });
        const userIds = users.map(u => u.id);
        
        // Get Orders of Subordinates
        const rechargeOrders = await RechargeOrder.findAll({ where: { userId: userIds } });
        const consumeOrders = await Order.findAll({ where: { userId: userIds } });
        
        const combinedOrders = [
            ...rechargeOrders.map(r => ({ 
                ...r.toJSON(), 
                type: 'recharge', 
                productName: '在线充值余额', 
                productId: 'recharge-balance',
                paymentScreenshot: r.proof_img // Map proof_img to paymentScreenshot for frontend
            })),
            ...consumeOrders.map(c => ({ ...c.toJSON(), type: 'consume' }))
        ];
        
        combinedOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        res.json({ users, orders: combinedOrders });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Public API: Get recent successful orders for Feed display
app.get('/api/feed/recent-orders', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 3;

        // Get recent successful orders
        const orders = await Order.findAll({
            where: { status: 'success' },
            include: [
                { model: User, attributes: ['id', 'username', 'avatar', 'vipLevel'] },
                { model: Product, attributes: ['name', 'icon'] }
            ],
            order: [['createdAt', 'DESC']],
            limit: limit
        });

        res.json(orders);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// REFACTOR: GET /api/orders (Unified)
app.get('/api/orders', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const isAdmin = req.user.role === 'admin';
        const where = isAdmin ? {} : { userId };
        
        const recharges = await RechargeOrder.findAll({ where });
        const consumes = await Order.findAll({ where });
        
        // Normalize and merge
        const combined = [
            ...recharges.map(r => ({ 
                ...r.toJSON(), 
                type: 'recharge', 
                productName: '在线充值余额', // Frontend display
                productId: 'recharge-balance',
                paymentScreenshot: r.proof_img // Map proof_img to paymentScreenshot
            })),
            ...consumes.map(c => ({ 
                ...c.toJSON(), 
                type: 'consume' 
            }))
        ];
        
        // Sort DESC
        combined.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        res.json(combined);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// REFACTOR: POST /api/orders (Split logic)
app.post('/api/orders', authenticateToken, async (req, res) => {
    const t = await sequelize.transaction();
    try {
        let { productId, amount, paymentMethod, items, accountInfo, accountId } = req.body;
        const userId = req.user.id;
        const user = await User.findByPk(userId);
        
        // Preprocess items
        let orderItems = items;
        let finalProductName = '';
        let finalAmount = amount;

        if (!orderItems || orderItems.length === 0) {
             if (productId && productId !== 'recharge-balance') {
                const product = await Product.findByPk(productId);
                if (product) {
                    orderItems = [{
                        id: product.id,
                        name: product.name,
                        price: product.usdtPrice,
                        quantity: 1
                    }];
                    finalProductName = product.name;
                    finalAmount = product.usdtPrice;
                }
            }
        } else {
            finalProductName = orderItems.map(i => i.name).join(', ');
            if (!finalAmount) {
                 finalAmount = orderItems.reduce((sum, item) => sum + (parseFloat(item.price) * (item.quantity || 1)), 0);
            }
        }

        // Validate Amount
        finalAmount = parseFloat(parseFloat(finalAmount).toFixed(4));

        // Detect Type
        const isRecharge = productId === 'recharge-balance' || 
                           (items && items.some(i => i.name === '在线充值余额')) ||
                           (!productId && !items); // Fallback assumption
                           
        const timestamp = Date.now();
        
        if (isRecharge) {
            // --- RECHARGE ORDER ---
            const newOrderId = `R${timestamp}`;
            const order = await RechargeOrder.create({
                id: String(newOrderId),
                userId,
                amount: finalAmount,
                status: 'pending',
                is_real: true
            }, { transaction: t });
            
            await t.commit();
            
            // Telegram Notification
            sendTelegramNotification(`🔔 <b>新充值订单</b>\nUID: ${userId}\n金额: ${finalAmount} USDT\n订单号: ${newOrderId}`);
            
            return res.status(201).json({ success: true, order: { ...order.toJSON(), type: 'recharge' } });
        } else {
            // --- CONSUME ORDER ---
            // 1. Balance Check & Lock
            if (paymentMethod === 'balance') {
                const userLocked = await User.findByPk(userId, { transaction: t, lock: true });
                if (parseFloat(userLocked.balance) < finalAmount) {
                    throw new Error('余额不足');
                }
                userLocked.balance = parseFloat(userLocked.balance) - finalAmount;
                await userLocked.save({ transaction: t });
            }

            const newOrderId = `C${timestamp}`;
            console.log('[POST /api/orders] Creating order with id:', newOrderId, 'type:', typeof newOrderId);
            const order = await Order.create({
                id: String(newOrderId),
                userId,
                productId: (!productId || isNaN(parseInt(productId))) ? null : parseInt(productId),
                productName: finalProductName,
                amount: finalAmount,
                paymentMethod: paymentMethod || 'USDT',
                status: paymentMethod === 'balance' ? 'processing' : 'pending',
                account_id: accountId || (accountInfo ? accountInfo.accountId : null) || '',
                items: JSON.stringify(orderItems),
                cost_price: 0,
                createdAt: new Date()
            }, { transaction: t });
            
            // --- VIP & Membership Handling (Instant Activation) ---
            const productNameUpper = finalProductName ? finalProductName.toUpperCase() : '';
            const isMembershipProduct = productNameUpper && (productNameUpper.includes('VIP') || productNameUpper.includes('会员') || productNameUpper.includes('SVIP'));
            let currentUserLevel = user.vipLevel || 'normal';

            if (isMembershipProduct && paymentMethod !== 'balance') {
                throw new Error('会员购买仅支持余额支付，请先充值余额后购买');
            }

            // If buying Membership via Balance -> Activate Immediately
            if (isMembershipProduct && paymentMethod === 'balance') {
                const now = new Date();
                let expiry = new Date();
                let newLevel = 'vip';
                if (finalProductName.toUpperCase().includes('SVIP')) newLevel = 'svip';

                // Determine expiry (Extend if valid, else new)
                // User requested: Validity period is 1 YEAR, not 1 month.
                if (user.vipExpiry && new Date(user.vipExpiry) > now) {
                    expiry = new Date(user.vipExpiry);
                    expiry.setFullYear(expiry.getFullYear() + 1);
                } else {
                    expiry.setFullYear(now.getFullYear() + 1);
                }

                // Update User
                user.vipLevel = newLevel;
                user.vipStartTime = user.vipStartTime || now;
                user.vipExpiry = expiry;
                
                // Track total consume for VIP purchase
                user.total_consume = (parseFloat(user.total_consume) || 0) + finalAmount;

                await user.save({ transaction: t });
                currentUserLevel = newLevel; // Update local var for queue check

                // Auto-complete order
                order.status = 'success';
                await order.save({ transaction: t });
                
                console.log(`[VIP INSTANT] User ${userId} upgraded to ${newLevel} via Balance`);
            }

            // --- Create Queue Entry ---
            // SKIP QUEUE if:
            // 1. Order is for Membership (Instant processing or Admin manual review, no queue simulation needed)
            // Note: VIP users do NOT skip queue anymore, they just get better positions (configured in ranges).
            // UPDATE: Membership orders ALSO enter queue now, but with high priority (or standard, depending on logic).
            // User requested: "购买会员等级的订单享有免排队特权，不直接进入处理流程先出现在真实用户队列"
            // This means: It SHOULD appear in queue, but maybe with priority? Or just normal queue?
            // "免排队特权" usually means skip queue. But "先出现在真实用户队列" means enter queue.
            // Contradiction? 
            // Interpretation: "Membership orders should NOT auto-complete. They should appear in the queue (so admin can see them), but perhaps have priority (免排队特权 meaning fast track in queue?)."
            // Or maybe user means: "Even though they are privileged, show them in the queue list for visibility, but process them fast/instantly?"
            // Let's make them enter the queue. 
            // If they enter the queue, they are NOT skipping it.
            // Let's set shouldSkipQueue = false always now.
            const shouldSkipQueue = isMembershipProduct; 

            // Wait until transaction is committed to create queue entry to avoid locking issues or race conditions?
            // Actually, we want it inside transaction to be atomic.
            
            if (!shouldSkipQueue) {
                try {
                    // Determine Initial Position based on VIP
                    const configEntry = await Config.findByPk('queue_config');
                    let initialPos = 100;
                    let min = 100, max = 300;
                    
                    if (configEntry) {
                         let config = {};
                         try {
                             config = typeof configEntry.value === 'string' ? JSON.parse(configEntry.value) : (configEntry.value || {});
                         } catch (e) {
                             config = {};
                         }
                         
                         if (config.ranges) {
                             // If purchasing membership (VIP/SVIP), maybe use that target level's range?
                             // Or just use current level?
                             // Usually upgrading users want speed.
                             // Let's check if it is membership product
                             let level = user.vipLevel || 'normal';
                             
                             if (isMembershipProduct) {
                                 // Give them SVIP priority (fastest) or VIP priority?
                                 // Let's use SVIP range for membership purchase to simulate "免排队" (fast track)
                                 level = 'svip'; 
                             }
                             
                             const range = config.ranges[level] || config.ranges.normal || { min: 100, max: 300 };
                             min = parseInt(range.min);
                             max = parseInt(range.max);
                             
                             initialPos = Math.floor(Math.random() * (max - min + 1)) + min;
                         }
                    }
                    
                    await QueueEntry.create({
                        orderId: newOrderId,
                        userId,
                        displayPosition: initialPos,
                        status: 'waiting',
                        passedCount: 0,
                        joinTime: new Date()
                    }, { transaction: t });
                    
                    console.log(`[QUEUE CREATE] Created queue entry for Order ${newOrderId}, User ${userId}, Pos ${initialPos} (IsMembership: ${isMembershipProduct})`);
                    
                } catch (queueError) {
                    console.error('Queue Entry Creation Failed (Non-fatal):', queueError);
                }
            } else {
                // ... Dead code path if shouldSkipQueue is false ...
            }
            
            // Only commit AFTER queue entry is created
            await t.commit();
            
            // Add to Feed (Real Transaction)
            await addToFeed(order, user);
            
            return res.status(201).json({ success: true, order: { ...order.toJSON(), type: 'consume' } });
        }
    } catch (error) {
        // Only rollback if transaction is not yet finished.
        // If we are here, it means we might have committed already if logic flow was different?
        // But above, we commit right before return.
        // If error occurs before commit, t.rollback() works.
        // If error occurs after commit (e.g. addToFeed), t is already committed, rollback throws error.
        
        try {
            if (!t.finished) await t.rollback();
        } catch(e) {
            // Rollback may fail if transaction already committed
        }
        
        console.error('[CREATE ORDER ERROR]', error);
        const msg = error?.message || 'Unknown error';
        const statusCode = /余额不足|会员购买仅支持余额支付/.test(msg) ? 400 : 500;
        res.status(statusCode).json({ error: msg });
    }
});

// REFACTOR: PUT /api/orders/:id
app.put('/api/orders/:id', authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const userRole = req.user.role;
        
        console.log(`[UPDATE ORDER] ID: ${id}, Role: ${userRole}, Updates:`, JSON.stringify(updates));

        // Determine Order Type based on ID prefix or try fetching
        let isRecharge = id.startsWith('R');
        let order;
        
        if (isRecharge) {
            order = await RechargeOrder.findByPk(id);
        } else {
            order = await Order.findByPk(id);
        }
        
        if (!order) {
            // Fallback: try the other table if ID format is old/ambiguous
            order = await Order.findByPk(id);
            if (order) isRecharge = false;
            else {
                order = await RechargeOrder.findByPk(id);
                if (order) isRecharge = true;
            }
        }

        if (!order) return res.status(404).json({ error: 'Order not found' });

        // Update Logic
        if (userRole === 'admin') {
            // Map status for RechargeOrder if needed
            if (isRecharge) {
                // Ensure status is valid for RechargeOrder
                const validStatuses = ['pending', 'review', 'success', 'rejected'];
                
                // Allow 'failed' from frontend to map to 'rejected' for RechargeOrder
                if (updates.status === 'failed') {
                    updates.status = 'rejected';
                }
                
                if (updates.status && !validStatuses.includes(updates.status)) {
                    return res.status(400).json({ error: `Invalid status for recharge order. Allowed: ${validStatuses.join(', ')}` });
                }
                
                // Map paymentScreenshot to proof_img/completionScreenshot for Admin as well
                if (updates.paymentScreenshot) {
                    // If it's a completion, map to completionScreenshot? Or proof_img?
                    // Usually proof_img is user proof, completionScreenshot is admin proof.
                    // But frontend might send paymentScreenshot key generically.
                    // If status is success, maybe it's completionScreenshot.
                    if (updates.status === 'success') {
                         updates.completionScreenshot = updates.paymentScreenshot;
                    } else {
                         updates.proof_img = updates.paymentScreenshot;
                    }
                    delete updates.paymentScreenshot; 
                }
                
                // If specific fields sent
                if (updates.completionScreenshot) updates.completionScreenshot = updates.completionScreenshot;
                if (updates.rejectionReason) updates.rejection_reason = updates.rejectionReason; // Map camelCase to snake_case if needed by DB?
                // Actually DB definition for RechargeOrder has rejection_reason (snake_case)
                // Let's check DB definition again.
                // RechargeOrder: rejection_reason
                // Order: rejectionReason
                // We need to map it correctly.
                if (updates.rejectionReason) {
                    updates.rejection_reason = updates.rejectionReason;
                    delete updates.rejectionReason;
                }

                await order.update(updates);
            } else {
                // Consume Order
                // DB definition for Order has completionScreenshot, rejectionReason (camelCase)
                
                // If updates.status is 'failed', Order supports 'failed'.
                
                // Map generic paymentScreenshot if needed
                if (updates.paymentScreenshot) {
                    if (updates.status === 'success') {
                        updates.completionScreenshot = updates.paymentScreenshot;
                    } else {
                        updates.paymentScreenshot = updates.paymentScreenshot; // Keep as is for Order
                    }
                }
                
                await order.update(updates);
                
                // If admin completes a consume order, update total_consume
                if (updates.status === 'success' && order.status !== 'success') {
                    const user = await User.findByPk(order.userId);
                    user.total_consume = (parseFloat(user.total_consume) || 0) + parseFloat(order.amount);
                    await user.save();
                }
            }
        } else {
            console.log(`[USER UPDATE] Processing update for order ${id}`);
            
            // User Restricted Updates
            if (isRecharge) {
                const rechargeUpdates = {};
                
                if (updates.paymentScreenshot) {
                    rechargeUpdates.proof_img = updates.paymentScreenshot;
                    console.log(`[USER UPDATE] Setting proof_img to ${updates.paymentScreenshot}`);
                    
                    // Notify Admin
                    sendTelegramNotification(
                        `📸 <b>充值凭证上传</b>\nUID: ${order.userId}\n金额: ${order.amount} USDT\n订单号: ${order.id}\nTXID: ${updates.txid || '未提供'}\n<a href="http://localhost:3000${updates.paymentScreenshot}">查看截图</a>`
                    );
                }
                
                if (updates.txid) rechargeUpdates.txid = updates.txid;
                if (updates.status === 'review') rechargeUpdates.status = 'review';
                
                if (Object.keys(rechargeUpdates).length > 0) {
                    await RechargeOrder.update(rechargeUpdates, { where: { id } });
                    // Fetch fresh instance to return
                    const updatedOrder = await RechargeOrder.findByPk(id);
                    console.log(`[USER UPDATE] RechargeOrder updated:`, rechargeUpdates);
                    return res.json({ success: true, order: { ...updatedOrder.toJSON(), type: 'recharge' } });
                }
            } else {
                // Consume Order updates
                const consumeUpdates = {};
                if (updates.paymentScreenshot) consumeUpdates.paymentScreenshot = updates.paymentScreenshot;
                if (updates.status === 'review') consumeUpdates.status = 'review';
                
                if (Object.keys(consumeUpdates).length > 0) {
                    await Order.update(consumeUpdates, { where: { id } });
                    // Fetch fresh instance to return
                    const updatedOrder = await Order.findByPk(id);
                    return res.json({ success: true, order: { ...updatedOrder.toJSON(), type: 'consume' } });
                }
            }
        }
        
        // Post-Update Side Effects
        const updatedOrder = isRecharge ? await RechargeOrder.findByPk(id) : await Order.findByPk(id);
        
        // 1. Recharge Success -> Add Balance
        if (isRecharge && updatedOrder.status === 'success') {
             // Check if already processed (idempotency) - handled by status check transition ideally
             // Here we assume admin carefully sets to success. 
             const t = await sequelize.transaction();
             try {
                 const user = await User.findByPk(updatedOrder.userId, { transaction: t, lock: true });
                 user.balance = parseFloat(user.balance) + parseFloat(updatedOrder.amount);
                 await user.save({ transaction: t });
                 await checkAndUpgradeVip(user.id, t);
                 await t.commit();
                 
                 // Add to feed (Real Recharge Success)
                 await addToFeed({ productName: '在线充值余额', amount: updatedOrder.amount }, user);
                 
             } catch (e) {
                 await t.rollback();
                 console.error("Balance add failed", e);
             }
        }
        
        // 2. Consume Success (VIP Product) -> Activate VIP
        if (!isRecharge && updatedOrder.status === 'success') {
            const productName = updatedOrder.productName || '';
            if (productName.includes('VIP') || productName.includes('会员')) {
                const t = await sequelize.transaction();
                try {
                    const user = await User.findByPk(updatedOrder.userId, { transaction: t, lock: true });
                    const now = new Date();
                    let expiry = new Date();
                    let newLevel = 'vip';
                    if (productName.toUpperCase().includes('SVIP')) newLevel = 'svip';

                    // Determine expiry (Extend if valid, else new)
                    // User requested: Validity period is 1 YEAR, not 1 month.
                    if (user.vipExpiry && new Date(user.vipExpiry) > now) {
                        expiry = new Date(user.vipExpiry);
                        expiry.setFullYear(expiry.getFullYear() + 1);
                    } else {
                        expiry.setFullYear(now.getFullYear() + 1);
                    }
                    
                    user.vipLevel = newLevel;
                    user.vipStartTime = user.vipStartTime || now;
                    user.vipExpiry = expiry;
                    await user.save({ transaction: t });
                    await t.commit();
                    console.log(`[VIP INSTANT ADMIN] User ${user.id} upgraded to ${newLevel}`);
                } catch (e) {
                    await t.rollback();
                    console.error("VIP Upgrade via Admin failed", e);
                }
            }
        }

        // 3. Consume Success -> Distribute Commission
        // Only if it's NOT a recharge order (Recharge is balance topup, no commission usually)
        // AND not already distributed
        if (!isRecharge && updatedOrder.status === 'success' && !updatedOrder.commissionDistributed) {
            await distributeCommission(updatedOrder.id);
        }

        res.json({ success: true, order: updatedOrder });

    } catch (error) {
        console.error('[UPDATE ORDER ERROR] ID:', req.params.id, 'Body:', JSON.stringify(req.body).substring(0, 200), 'Error:', error);
        res.status(500).json({ error: error.message, stack: error.stack });
    }
});

app.delete('/api/orders/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        let deleted = 0;
        if (id.startsWith('R')) {
            deleted = await RechargeOrder.destroy({ where: { id } });
        } else {
            deleted = await Order.destroy({ where: { id } });
        }
        if (deleted) res.json({ success: true });
        else res.status(404).json({ error: 'Order not found' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin Login
app.post('/api/admin/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const admin = await User.findOne({ where: { username } });
        if (!admin || admin.password !== password || admin.role !== 'admin') {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const token = generateToken(admin);
        res.json({ success: true, token, user: admin.toJSON() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id);
        if (!user) return res.status(401).json({ error: 'User not found' });
        res.json({ success: true, user: user.toJSON() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ where: { username } });
        if (!user || user.password !== password) return res.status(401).json({ error: 'Invalid credentials' });
        if (user.status === 0) return res.status(403).json({ error: 'Account banned' });

        const token = generateToken(user);
        const userJson = user.toJSON();
        console.log('[LOGIN] User avatar:', userJson.avatar ? userJson.avatar.substring(0, 80) + '...' : 'NULL');
        res.json({ success: true, token, user: userJson });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password, invitationCode, email } = req.body;
        const existing = await User.findOne({ where: { username } });
        if (existing) return res.status(400).json({ error: 'Username exists' });

        // Check if invitation code is required
        const registerConfig = await Config.findByPk('site_register_config');
        const isInvitationRequired = registerConfig ? (typeof registerConfig.value === 'string' ? JSON.parse(registerConfig.value).requireInvitation : registerConfig.value.requireInvitation) : false;

        if (isInvitationRequired && !invitationCode) {
             return res.status(400).json({ error: '邀请码不能为空' });
        }

        let referrerId = null;
        if (invitationCode) {
            // Trim whitespace
            const code = invitationCode.trim();
            if (code) {
                const referrer = await User.findOne({ where: { invite_code: code } }); // Use invite_code
                if (referrer) referrerId = referrer.id;
                else {
                    // Fallback to referralCode for legacy
                    const legacyReferrer = await User.findOne({ where: { referralCode: code } });
                    if (legacyReferrer) referrerId = legacyReferrer.id;
                }

                // [Fix] If code is provided (required or optional), it MUST be valid
                if (!referrerId) {
                    return res.status(400).json({ error: '无效的邀请码，请检查后重试' });
                }
            }
        }

        const avatarData = await generateRandomAvatar();
        const newUser = await User.create({
            username,
            password,
            referrerId,
            parent_id: referrerId, // Sync new field
            role: 'user',
            status: 1,
            balance: 0,
            invite_code: Math.random().toString(36).substring(2, 8).toUpperCase(),
            referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(), // Legacy sync
            createdAt: new Date(),
            avatar: avatarData.url,
            avatarComponents: avatarData.components,
            avatarStyle: avatarData.style
        });

        const token = generateToken(newUser);
        res.status(201).json({ success: true, token, user: newUser.toJSON() });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Other APIs (Withdraw, Products, etc.) - Simplified pass-through for now
// ... (Keep existing Product/Category/Config endpoints)

app.get('/api/products', async (req, res) => { res.json(await Product.findAll()); });
app.post('/api/products', async (req, res) => {
    try {
        console.log('[POST] Creating product with data:', JSON.stringify(req.body, null, 2));
        const product = await Product.create(req.body);
        console.log('[POST] Product created successfully:', product.id);
        res.json(product);
    } catch (error) {
        console.error('Create product error:', error.message);
        console.error('Stack:', error.stack);
        res.status(500).json({ error: 'Failed to create product: ' + error.message });
    }
});
app.put('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) return res.status(404).json({ error: 'Product not found' });

        console.log('[PUT] Updating product', req.params.id, 'with data:', JSON.stringify(req.body, null, 2));

        // 处理数组字段，转换为 JSON 字符串
        const updateData = { ...req.body };

        // 排除不能更新的字段
        delete updateData.id;
        delete updateData.createdAt;
        delete updateData.updatedAt;

        if (updateData.images && Array.isArray(updateData.images)) {
            updateData.images = JSON.stringify(updateData.images);
        }

        console.log('[PUT] Final updateData:', JSON.stringify(updateData, null, 2));

        const updated = await product.update(updateData);

        // 返回时将 JSON 字符串转换回数组
        const result = updated.toJSON();
        if (result.images && typeof result.images === 'string') {
            try {
                result.images = JSON.parse(result.images);
            } catch (e) {
                // 如果不是有效的 JSON，保持原样
            }
        }

        console.log('[PUT] Product updated successfully:', JSON.stringify(result, null, 2));
        res.json(result);
    } catch (error) {
        console.error('Update product error:', error.message);
        console.error('Stack:', error.stack);
        res.status(500).json({ error: 'Failed to update product: ' + error.message });
    }
});
app.delete('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) return res.status(404).json({ error: 'Product not found' });
        await product.destroy();
        res.json({ success: true });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

// ===== Withdraw APIs =====
app.get('/api/withdraw', authenticateToken, requireAdmin, async (req, res) => {
    try {
        console.log('[GET] Fetching withdrawals');
        const withdrawals = await Withdraw.findAll({
            include: [{
                model: User,
                attributes: ['id', 'username', 'avatar']
            }],
            order: [['id', 'DESC']]
        });
        res.json(withdrawals);
    } catch (error) {
        console.error('Get withdrawals error:', error.message);
        res.status(500).json({ error: 'Failed to get withdrawals: ' + error.message });
    }
});

app.post('/api/withdraw', authenticateToken, async (req, res) => {
    try {
        const { amount, address, network } = req.body;

        console.log('[POST] Creating withdrawal:', { userId: req.user.id, amount, address });

        // 验证必填字段
        if (!amount || !address) {
            return res.status(400).json({ error: 'Missing required fields: amount, address' });
        }

        // 验证金额
        const numAmount = parseFloat(amount);
        if (isNaN(numAmount) || numAmount <= 0) {
            return res.status(400).json({ error: 'Invalid amount' });
        }

        // 检查用户余额
        const user = await User.findByPk(req.user.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (parseFloat(user.balance) < numAmount) {
            return res.status(400).json({ error: 'Insufficient balance' });
        }

        // 创建提现记录
        const withdrawal = await Withdraw.create({
            userId: req.user.id,
            amount: numAmount,
            address: address,
            network: network || 'TRC20',
            status: 'pending'
        });

        // 更新用户余额
        user.balance = parseFloat(user.balance) - numAmount;
        await user.save();

        console.log('[POST] Withdrawal created:', withdrawal.id);
        res.json(withdrawal);
    } catch (error) {
        console.error('Create withdrawal error:', error.message);
        res.status(500).json({ error: 'Failed to create withdrawal: ' + error.message });
    }
});

app.put('/api/withdraw/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        console.log('[PUT] Updating withdrawal:', { id: req.params.id, status });

        const withdrawal = await Withdraw.findByPk(req.params.id);
        if (!withdrawal) {
            return res.status(404).json({ error: 'Withdrawal not found' });
        }

        withdrawal.status = status;
        await withdrawal.save();

        console.log('[PUT] Withdrawal updated:', withdrawal.id);
        res.json(withdrawal);
    } catch (error) {
        console.error('Update withdrawal error:', error.message);
        res.status(500).json({ error: 'Failed to update withdrawal: ' + error.message });
    }
});

app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.findAll({
            include: [{ association: 'carousels', model: CategoryCarousel }]
        });

        // 处理返回数据，将 carousels 转换为 images 数组
        const result = categories.map(cat => {
            const catData = cat.toJSON();
            // 如果有 carousels，转换为 images 数组
            if (catData.carousels && Array.isArray(catData.carousels)) {
                catData.images = catData.carousels.map(c => c.imageUrl);
            }
            return catData;
        });

        res.json(result);
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ error: error.message });
    }
});
app.post('/api/categories', async (req, res) => {
    try {
        console.log('[POST] Creating category with data:', req.body);

        // 处理数组字段，转换为 JSON 字符串
        const createData = { ...req.body };
        if (createData.images && Array.isArray(createData.images)) {
            createData.images = JSON.stringify(createData.images);
        }

        const category = await Category.create(createData);

        // 返回时将 JSON 字符串转换回数组
        const result = category.toJSON();
        if (result.images && typeof result.images === 'string') {
            try {
                result.images = JSON.parse(result.images);
            } catch (e) {
                // 如果不是有效的 JSON，保持原样
            }
        }

        console.log('[POST] Category created successfully:', result);
        res.json(result);
    } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({ error: 'Failed to create category' });
    }
});
app.put('/api/categories/:id', async (req, res) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) return res.status(404).json({ error: 'Category not found' });

        console.log('[PUT] Updating category', req.params.id, 'with data:', req.body);

        // 处理数组字段，转换为 JSON 字符串
        const updateData = { ...req.body };

        // 排除不能更新的字段
        delete updateData.id;
        delete updateData.createdAt;
        delete updateData.updatedAt;

        if (updateData.images && Array.isArray(updateData.images)) {
            updateData.images = JSON.stringify(updateData.images);
        }

        // 确保数值字段是正确的类型
        if (updateData.sortOrder !== undefined) {
            updateData.sortOrder = parseInt(updateData.sortOrder) || 0;
        }
        if (updateData.rating !== undefined) {
            updateData.rating = parseFloat(updateData.rating) || 0;
        }

        const updated = await category.update(updateData);

        // 返回时将 JSON 字符串转换回数组
        const result = updated.toJSON();
        if (result.images && typeof result.images === 'string') {
            try {
                result.images = JSON.parse(result.images);
            } catch (e) {
                // 如果不是有效的 JSON，保持原样
            }
        }

        console.log('[PUT] Category updated successfully:', result);
        res.json(result);
    } catch (error) {
        console.error('Update category error:', error);
        res.status(500).json({ error: 'Failed to update category: ' + error.message });
    }
});
app.delete('/api/categories/:id', async (req, res) => {
    try {
        const category = await Category.findByPk(req.params.id);
        if (!category) return res.status(404).json({ error: 'Category not found' });
        await category.destroy();
        res.json({ success: true });
    } catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({ error: 'Failed to delete category' });
    }
});

// Category Carousels API
app.get('/api/categories/:categoryId/carousels', async (req, res) => {
    try {
        const carousels = await CategoryCarousel.findAll({
            where: { categoryId: req.params.categoryId },
            order: [['sortOrder', 'ASC']]
        });
        res.json(carousels);
    } catch (error) {
        console.error('Get carousels error:', error);
        res.status(500).json({ error: 'Failed to get carousels' });
    }
});

app.post('/api/categories/:categoryId/carousels', async (req, res) => {
    try {
        const { imageUrl, sortOrder } = req.body;
        const carousel = await CategoryCarousel.create({
            categoryId: req.params.categoryId,
            imageUrl,
            sortOrder: sortOrder || 0
        });
        console.log('[CAROUSEL] Created:', carousel);
        res.json(carousel);
    } catch (error) {
        console.error('Create carousel error:', error);
        res.status(500).json({ error: 'Failed to create carousel: ' + error.message });
    }
});

app.delete('/api/carousels/:id', async (req, res) => {
    try {
        const carousel = await CategoryCarousel.findByPk(req.params.id);
        if (!carousel) return res.status(404).json({ error: 'Carousel not found' });

        // 删除文件
        const filePath = path.join(__dirname, carousel.imageUrl.replace(/^\//, ''));
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log('[CAROUSEL] File deleted:', filePath);
        }

        await carousel.destroy();
        res.json({ success: true });
    } catch (error) {
        console.error('Delete carousel error:', error);
        res.status(500).json({ error: 'Failed to delete carousel: ' + error.message });
    }
});

app.get('/api/users', authenticateToken, requireAdmin, async (req, res) => { res.json(await User.findAll()); });

// Create User (Admin)
app.post('/api/users', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { username, password, role, status, balance, vipLevel, referrerId, invitationCode } = req.body;
        
        const existing = await User.findOne({ where: { username } });
        if (existing) return res.status(400).json({ error: 'Username exists' });

        let finalReferrerId = referrerId;
        if (!finalReferrerId && invitationCode) {
            const referrer = await User.findOne({ where: { invite_code: invitationCode } });
            if (referrer) finalReferrerId = referrer.id;
            else {
                const legacyReferrer = await User.findOne({ where: { referralCode: invitationCode } });
                if (legacyReferrer) finalReferrerId = legacyReferrer.id;
            }
        }

        const newUser = await User.create({
            username,
            password,
            role: role || 'user',
            status: status === 'active' ? 1 : 0,
            balance: balance || 0,
            vipLevel: vipLevel || 'normal',
            referrerId: finalReferrerId,
            parent_id: finalReferrerId,
            invite_code: Math.random().toString(36).substring(2, 8).toUpperCase(),
            referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
            createdAt: new Date(),
            avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${username}`
        });

        res.status(201).json({ success: true, user: newUser });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update User (Admin)
app.put('/api/users/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const updates = {};
        const body = req.body;

        if (body.username) updates.username = body.username;
        if (body.password) updates.password = body.password;
        if (body.role) updates.role = body.role;
        
        // Boolean / Integer mappings
        if (body.isAgent !== undefined) updates.is_agent = body.isAgent;
        if (body.status !== undefined) {
            if (body.status === 'active') updates.status = 1;
            else if (body.status === 'banned') updates.status = 0;
            else updates.status = body.status; 
        }

        // Financials (Decimal)
        if (body.balance !== undefined) updates.balance = body.balance;
        if (body.frozenBalance !== undefined) updates.frozen_balance = body.frozenBalance;
        if (body.rebateBalance !== undefined) updates.rebate_balance = body.rebateBalance;
        if (body.totalRecharge !== undefined) updates.total_recharge = body.totalRecharge;
        if (body.totalConsume !== undefined) updates.total_consume = body.totalConsume;
        
        // VIP
        if (body.vipLevel) updates.vipLevel = body.vipLevel;
        if (body.vipStartTime) updates.vipStartTime = body.vipStartTime;
        if (body.vipExpiry) updates.vipExpiry = body.vipExpiry;

        // Agent Specifics
        if (body.customDiscount !== undefined) updates.custom_rate = body.customDiscount;
        if (body.agentDuration) {
            updates.agentDuration = body.agentDuration;
            const now = new Date();
            let expiry = new Date();
            let valid = true;
            switch(body.agentDuration) {
                case '1w': expiry.setDate(now.getDate() + 7); break;
                case '1m': expiry.setMonth(now.getMonth() + 1); break;
                case '3m': expiry.setMonth(now.getMonth() + 3); break;
                case '6m': expiry.setMonth(now.getMonth() + 6); break;
                case '1y': expiry.setFullYear(now.getFullYear() + 1); break;
                case 'forever': expiry.setFullYear(now.getFullYear() + 99); break;
                default: valid = false;
            }
            if (valid) updates.agentExpiry = expiry;
        }

        // Referrer
        if (body.referrerId !== undefined) {
            updates.referrerId = body.referrerId;
            updates.parent_id = body.referrerId;
        }

        await user.update(updates);
        res.json({ success: true, user });

    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Delete User (Admin)
app.delete('/api/users/:id', async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // 删除头像文件
        if (user.avatar && user.avatar.startsWith('/uploads/avatars/')) {
            const filename = user.avatar.split('/').pop();
            const filepath = path.join(__dirname, 'uploads', 'avatars', filename);
            if (fs.existsSync(filepath)) {
                fs.unlinkSync(filepath);
                console.log(`Deleted avatar file: ${filename}`);
            }
        }

        // 删除用户
        await user.destroy();
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});



// --- Queue System ---

// Background Queue Simulation Loop
const startQueueLoop = () => {
    console.log('Starting Queue Simulation Loop...');
    
    const runStep = async () => {
        let nextInterval = 5000; // Default fallback
        try {
            const configEntry = await Config.findByPk('queue_config');
            if (configEntry) {
                let config = {};
                try {
                    config = typeof configEntry.value === 'string' ? JSON.parse(configEntry.value) : (configEntry.value || {});
                } catch (e) {
                    config = {};
                }
                
                if (config.active) {
                    // Simulation Config
                    const simConfig = config.simulation || { 
                        decrementRange: { min: 1, max: 3 }, 
                        intervalRange: { min: 2, max: 5 } 
                    };

                    // Calculate next interval (Random within range to simulate real fluctuation)
                    // Or use average if strictly requested? "Follow parameters... taking average is best" 
                    // usually applies to ESTIMATION. For execution, randomness is more natural.
                    // But to make estimation accurate, the average of execution must match the average used in estimation.
                    // Random(min, max) average IS (min+max)/2. So random execution is fine.
                    const iMin = parseInt(simConfig.intervalRange?.min || 2);
                    const iMax = parseInt(simConfig.intervalRange?.max || 5);
                    nextInterval = (Math.floor(Math.random() * (iMax - iMin + 1)) + iMin) * 1000;

                    // Get active items
                    const queueItems = await QueueEntry.findAll({
                        where: {
                            status: { [Op.in]: ['waiting', 'recharging'] }
                        }
                    });

                    if (queueItems.length > 0) {
                        const updates = [];
                        for (const item of queueItems) {
                            if (item.displayPosition <= 0) continue;

                            // Random decrement
                            const dMin = parseInt(simConfig.decrementRange?.min || 1);
                            const dMax = parseInt(simConfig.decrementRange?.max || 3);
                            const dec = Math.floor(Math.random() * (dMax - dMin + 1)) + dMin;
                            
                            let newPos = item.displayPosition - dec;
                            if (newPos < 0) newPos = 0;
                            
                            // Passed count increases
                            let newPassed = item.passedCount + dec;

                            updates.push(item.update({ 
                                displayPosition: newPos,
                                passedCount: newPassed
                            }));
                        }
                        
                        if (updates.length > 0) {
                            await Promise.all(updates);
                        }
                    }
                }
            }
        } catch (e) {
            console.error('Queue Loop Error:', e);
        }
        
        // Schedule next run
        setTimeout(runStep, nextInterval);
    };

    runStep();
};

// Queue API - Get My Queue Status
app.get('/api/queue', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        // Find active queue entries for user
        const entries = await QueueEntry.findAll({
            where: { 
                userId,
                status: { [Op.in]: ['waiting', 'recharging'] }
            },
            order: [['createdAt', 'DESC']]
        });
        
        res.json({ success: true, entries });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Admin Queue API
app.get('/api/admin/queue', authenticateToken, requireAdmin, async (req, res) => {
     try {
        const entries = await QueueEntry.findAll({
            where: {
                status: { [Op.in]: ['waiting', 'recharging'] }
            },
            include: [
                { model: User, attributes: ['username', 'vipLevel'], required: false },
                { model: Order, attributes: ['productName', 'account_id'], required: false } // Include Order to get productName
            ],
            order: [['displayPosition', 'ASC']]
        });
        // Flatten User data for frontend compatibility
        const flatEntries = entries.map(e => {
            const json = e.toJSON();
            return {
                ...json,
                name: json.User?.username || 'Unknown',
                vipLevel: json.User?.vipLevel || 'normal',
                productName: json.Order?.productName || '', // Pass productName to frontend
                accountId: json.Order?.account_id || ''
            };
        });
        res.json({ success: true, entries: flatEntries });
     } catch (e) {
         console.error('Admin Queue Fetch Error:', e);
         res.status(500).json({ error: e.message });
     }
});

// Admin Queue APIs
app.put('/api/admin/queue/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const dbId = id.replace('queue_', '');
        const entry = await QueueEntry.findByPk(dbId);
        if (!entry) return res.status(404).json({ error: 'Entry not found' });
        await entry.update(req.body);
        res.json({ success: true, entry });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.delete('/api/admin/queue/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const dbId = id.replace('queue_', '');
        await QueueEntry.destroy({ where: { id: dbId } });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Batch Config API
app.get('/api/config/batch/:keys', async (req, res) => {
    try {
        const keys = req.params.keys.split(',');
        const now = Date.now();
        const result = {};

        // Map of default values for each config key
        const defaultValues = {
            'site_usdt_config': defaultUsdtConfig,
            'site_banner_config': defaultBannerConfig,
            'site_faq_config': defaultFaqConfig,
            'site_footer_config': defaultFooterConfig,
            'site_feed_config': defaultFeedConfig,
            'site_register_config': defaultRegisterConfig,
            'site_referral_config': {},
            'site_contact_config': defaultContactConfig,
            'site_basic_config': defaultBasicConfig,
            'site_tags': defaultTags,
            'site_tutorials': defaultTutorials,
            'queue_config': defaultQueueConfig,
            'site_admin_path': defaultAdminPath,
            'site_agent_applications': []
        };

        for (const key of keys) {
            // Check cache
            const cached = configCache.get(key);
            if (cached && (now - cached.timestamp) < CACHE_TTL) {
                result[key] = cached.value;
                continue;
            }

            // Fetch from DB
            const config = await Config.findByPk(key);
            let value = null;

            if (config) {
                value = config.value;
                if (typeof value === 'string') {
                    try { value = JSON.parse(value); } catch {}
                }
            } else {
                // Use default value if not found in DB
                value = defaultValues[key];
            }

            if (value !== null) {
                configCache.set(key, { value, timestamp: now });
                result[key] = value;
            }
        }

        res.json(result);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// --- Config Cache ---
const configCache = new Map();
const CACHE_TTL = 60000; // 60 seconds

// Config APIs
app.get('/api/config/:key', async (req, res) => {
    try {
        const { key } = req.params;
        const now = Date.now();

        // Map of default values for each config key
        const defaultValues = {
            'site_usdt_config': defaultUsdtConfig,
            'site_banner_config': defaultBannerConfig,
            'site_faq_config': defaultFaqConfig,
            'site_footer_config': defaultFooterConfig,
            'site_feed_config': defaultFeedConfig,
            'site_register_config': defaultRegisterConfig,
            'site_referral_config': {},
            'site_contact_config': defaultContactConfig,
            'site_basic_config': defaultBasicConfig,
            'site_tags': defaultTags,
            'site_tutorials': defaultTutorials,
            'queue_config': defaultQueueConfig,
            'site_admin_path': defaultAdminPath,
            'site_agent_applications': []
        };

        // Check cache
        const cached = configCache.get(key);
        if (cached && (now - cached.timestamp) < CACHE_TTL) {
            return res.json(cached.value);
        }

        // Fetch from DB
        const config = await Config.findByPk(key);
        let value = null;

        if (config) {
            value = config.value;
            if (typeof value === 'string') {
                try {
                    value = JSON.parse(value);
                } catch {}
            }
        } else {
            // Use default value if not found in DB
            value = defaultValues[key];
        }

        if (value === null) {
            return res.status(404).json({ error: 'Config not found' });
        }

        // Cache it
        configCache.set(key, { value, timestamp: now });

        res.json(value);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/config/:key', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { key } = req.params;
        const finalValue = (typeof req.body === 'object' && req.body !== null) ? JSON.stringify(req.body) : req.body;
        await Config.upsert({ key, value: finalValue });
        
        // Clear cache
        configCache.delete(key);
        
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Agent Config APIs
app.get('/api/agent/:id/config/:key', authenticateToken, async (req, res) => {
    try {
        const { id, key } = req.params;
        // Check permissions: admin can see all, agent can see own
        if (req.user.role !== 'admin' && String(req.user.id) !== id) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        
        const configKey = `agent_${id}_${key}`;
        const config = await Config.findByPk(configKey);
        
        if (!config) {
            // Fallback to global config if no agent specific config exists
            const globalConfig = await Config.findByPk(key);
            if (!globalConfig) return res.status(404).json({ error: 'Config not found' });
            const raw = globalConfig.value;
            if (typeof raw === 'string') {
                try {
                    return res.json(JSON.parse(raw));
                } catch {
                    return res.json(raw);
                }
            }
            return res.json(raw);
        }
        
        const raw = config.value;
        if (typeof raw === 'string') {
            try {
                return res.json(JSON.parse(raw));
            } catch {
                return res.json(raw);
            }
        }
        res.json(raw);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/agent/:id/config/:key', authenticateToken, async (req, res) => {
    try {
        const { id, key } = req.params;
        // Check permissions: admin can set all, agent can set own
        if (req.user.role !== 'admin' && String(req.user.id) !== id) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        
        const configKey = `agent_${id}_${key}`;
        
        if (req.body === null) {
            // Reset to default: delete agent specific config
            await Config.destroy({ where: { key: configKey } });
        } else {
            const finalValue = (typeof req.body === 'object' && req.body !== null) ? JSON.stringify(req.body) : req.body;
            await Config.upsert({ key: configKey, value: finalValue });
        }

        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ===== Nickname Management APIs =====
// Get all nicknames for Feed (public endpoint)
app.get('/api/feed/nicknames', async (req, res) => {
    try {
        const nicknames = await Nickname.findAll({
            attributes: ['name'],
            order: [['id', 'ASC']]
        });
        res.json(nicknames.map(n => n.name));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Get all nicknames
app.get('/api/nicknames', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const nicknames = await Nickname.findAll({
            order: [['id', 'ASC']]
        });
        res.json(nicknames);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Get nicknames with pagination
app.get('/api/nicknames/page/:page', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const page = parseInt(req.params.page) || 1;
        const pageSize = 50;
        const offset = (page - 1) * pageSize;

        const { count, rows } = await Nickname.findAndCountAll({
            offset,
            limit: pageSize,
            order: [['id', 'ASC']]
        });

        res.json({
            data: rows,
            total: count,
            page,
            pageSize,
            totalPages: Math.ceil(count / pageSize)
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Create nickname
app.post('/api/nicknames', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ error: '昵称不能为空' });
        }

        // Check if nickname already exists
        const existing = await Nickname.findOne({ where: { name: name.trim() } });
        if (existing) {
            return res.status(400).json({ error: '昵称已存在' });
        }

        const nickname = await Nickname.create({
            name: name.trim(),
            isUsed: false,
            usedBy: null
        });

        res.json({ success: true, data: nickname });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Update nickname
app.put('/api/nicknames/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ error: '昵称不能为空' });
        }

        const nickname = await Nickname.findByPk(id);
        if (!nickname) {
            return res.status(404).json({ error: '昵称不存在' });
        }

        // Check if new name already exists (excluding current)
        const existing = await Nickname.findOne({
            where: {
                name: name.trim(),
                id: { [Op.ne]: id }
            }
        });
        if (existing) {
            return res.status(400).json({ error: '昵称已存在' });
        }

        await nickname.update({ name: name.trim() });
        res.json({ success: true, data: nickname });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Delete nickname
app.delete('/api/nicknames/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const nickname = await Nickname.findByPk(id);
        if (!nickname) {
            return res.status(404).json({ error: '昵称不存在' });
        }

        await nickname.destroy();
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Batch delete nicknames
app.post('/api/nicknames/batch/delete', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { ids } = req.body;

        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ error: '请选择要删除的昵称' });
        }

        await Nickname.destroy({
            where: { id: ids }
        });

        res.json({ success: true, deleted: ids.length });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Search nicknames
app.get('/api/nicknames/search/:keyword', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { keyword } = req.params;

        const nicknames = await Nickname.findAll({
            where: {
                name: { [Op.like]: `%${keyword}%` }
            },
            order: [['id', 'ASC']]
        });

        res.json(nicknames);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Start
const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log('Database connection established.');
        
        // Auto-Migration
        try {
            await sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
            // Fix for "Incorrect datetime value: '0000-00-00 00:00:00'"
            await sequelize.query("SET SESSION sql_mode = (SELECT REPLACE(@@sql_mode,'NO_ZERO_IN_DATE,NO_ZERO_DATE',''));");
            
            // Try alter first, if fails, try normal sync
            try {
                await sequelize.sync({ alter: true });
            } catch (syncErr) {
                console.warn('Sync with alter failed, trying normal sync:', syncErr.message);
                await sequelize.sync();
            }
            
            await sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');
            console.log('Database synced successfully.');

            // Fix: Ensure orders and rechargeorders id columns are VARCHAR, not INTEGER
            try {
                console.log('[DB FIX] Checking and fixing id column types...');
                await sequelize.query('ALTER TABLE orders MODIFY COLUMN id VARCHAR(255) NOT NULL;');
                console.log('[DB FIX] Fixed orders.id column type');
            } catch (e) {
                if (e.message.includes('Syntax error') || e.message.includes('already')) {
                    console.log('[DB FIX] orders.id column already correct');
                } else {
                    console.warn('[DB FIX] Could not fix orders.id:', e.message);
                }
            }

            try {
                await sequelize.query('ALTER TABLE rechargeorders MODIFY COLUMN id VARCHAR(255) NOT NULL;');
                console.log('[DB FIX] Fixed rechargeorders.id column type');
            } catch (e) {
                if (e.message.includes('Syntax error') || e.message.includes('already')) {
                    console.log('[DB FIX] rechargeorders.id column already correct');
                } else {
                    console.warn('[DB FIX] Could not fix rechargeorders.id:', e.message);
                }
            }
        } catch (e) {
            console.error('Sync check failed:', e.message);
        }

        // Init Data
        const admin = await User.findOne({ where: { username: 'admin' } });
        if (!admin) {
            const avatarData = await generateRandomAvatar();
            await User.create({
                username: 'admin', password: 'password', role: 'admin', status: 1,
                invite_code: Math.random().toString(36).substring(2, 8).toUpperCase(),
                referralCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
                avatar: avatarData.url,
                avatarComponents: avatarData.components,
                avatarStyle: avatarData.style,
                createdAt: new Date()
            });
            console.log('Admin created with avatar.');
        } else if (!admin.avatar || admin.avatar === '') {
            // Fix existing admins without avatars (including empty strings)
            const avatarData = await generateRandomAvatar();
            await admin.update({
                avatar: avatarData.url,
                avatarComponents: avatarData.components,
                avatarStyle: avatarData.style
            });
            console.log('Admin avatar updated.');
        }

        // Fix all admins without avatars (including empty strings)
        const adminsWithoutAvatar = await User.findAll({ where: { role: 'admin' } });
        for (const adminUser of adminsWithoutAvatar) {
            if (!adminUser.avatar || adminUser.avatar === '') {
                const avatarData = await generateRandomAvatar();
                await adminUser.update({
                    avatar: avatarData.url,
                    avatarComponents: avatarData.components,
                    avatarStyle: avatarData.style
                });
                console.log(`Fixed avatar for admin: ${adminUser.username}`);
            }
        }

        // Fix all users without createdAt
        const usersWithoutCreatedAt = await User.findAll({ where: { createdAt: null } });
        for (const user of usersWithoutCreatedAt) {
            await user.update({ createdAt: new Date() });
        }
        if (usersWithoutCreatedAt.length > 0) {
            console.log(`Fixed createdAt for ${usersWithoutCreatedAt.length} user(s).`);
        }

        // Init Configs
        const initConfig = async (key, val) => {
            const exists = await Config.findByPk(key);
            if (!exists) {
                const finalVal = (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
                await Config.create({ key, value: finalVal });
            }
        };
        await initConfig('site_usdt_config', defaultUsdtConfig);
        await initConfig('site_feed_config', defaultFeedConfig);
        await initConfig('queue_config', defaultQueueConfig);
        await initConfig('site_banner_config', defaultBannerConfig);
        await initConfig('site_faq_config', defaultFaqConfig);
        await initConfig('site_footer_config', defaultFooterConfig);
        await initConfig('site_register_config', defaultRegisterConfig);
        await initConfig('site_contact_config', defaultContactConfig);
        await initConfig('site_basic_config', defaultBasicConfig);
        await initConfig('site_tags', defaultTags);
        await initConfig('site_referral_config', { percentage: 20 });

        // Init Categories
        const catCount = await Category.count();
        if (catCount === 0) {
            const createdCats = await Category.bulkCreate([
                { name: '抖音 (Douyin)', icon: 'music', sortOrder: 1, rating: 4.9, reviewCount: '1000+', soldCount: '10w+', description: '抖音抖币充值', originalPrice: 0, usdtPrice: 0 },
                { name: '快手 (Kuaishou)', icon: 'video', sortOrder: 2, rating: 4.8, reviewCount: '800+', soldCount: '5w+', description: '快手快币充值', originalPrice: 0, usdtPrice: 0 },
                { name: '虎牙直播 (Huya)', icon: 'zap', sortOrder: 3, rating: 4.9, reviewCount: '500+', soldCount: '2w+', description: '虎牙直播金豆充值', originalPrice: 0, usdtPrice: 0 },
                { name: '斗鱼直播 (Douyu)', icon: 'fish', sortOrder: 4, rating: 4.8, reviewCount: '600+', soldCount: '3w+', description: '斗鱼直播鱼丸充值', originalPrice: 0, usdtPrice: 0 },
                { name: '花椒直播', icon: 'flower', sortOrder: 5, rating: 4.7, reviewCount: '200+', soldCount: '1w+', description: '花椒直播充值', originalPrice: 0, usdtPrice: 0 },
                { name: 'Bilibili (B站)', icon: 'tv', sortOrder: 6, rating: 4.9, reviewCount: '900+', soldCount: '8w+', description: 'B站充值', originalPrice: 0, usdtPrice: 0 },
                { name: 'YY直播', icon: 'mic', sortOrder: 7, rating: 4.7, reviewCount: '300+', soldCount: '1w+', description: 'YY直播充值', originalPrice: 0, usdtPrice: 0 },
                { name: 'CC直播', icon: 'game', sortOrder: 8, rating: 4.8, reviewCount: '100+', soldCount: '5000+', description: 'CC直播充值', originalPrice: 0, usdtPrice: 0 },
            ]);
            console.log(`Created ${createdCats.length} default categories.`);

            const douyinId = createdCats[0].id;
            const kuaishouId = createdCats[1].id;
            await Product.bulkCreate([
                { name: '21980 抖币', currency: '抖币', amount: 21980, usdtPrice: 100, originalPrice: 319, categoryId: douyinId, platform: 'douyin', isDisplayPrice: 1, isVisible: 1 },
                { name: '44960 抖币', currency: '抖币', amount: 44960, usdtPrice: 230, originalPrice: 290, categoryId: douyinId, platform: 'douyin', isDisplayPrice: 0, isVisible: 1 },
                { name: '67940 抖币', currency: '抖币', amount: 67940, usdtPrice: 411, originalPrice: 520, categoryId: douyinId, platform: 'douyin', isDisplayPrice: 0, isVisible: 1 },
                { name: '92988 抖币', currency: '抖币', amount: 92988, usdtPrice: 550, originalPrice: 700, categoryId: douyinId, platform: 'douyin', isDisplayPrice: 0, isVisible: 1 },
                { name: '21980 快币', currency: '快币', amount: 21980, usdtPrice: 115, originalPrice: 1450, categoryId: kuaishouId, platform: 'kuaishou', isDisplayPrice: 1, isVisible: 1 },
                { name: '44960 快币', currency: '快币', amount: 44960, usdtPrice: 230, originalPrice: 290, categoryId: kuaishouId, platform: 'kuaishou', isDisplayPrice: 0, isVisible: 1 },
                { name: '67940 快币', currency: '快币', amount: 67940, usdtPrice: 411, originalPrice: 520, categoryId: kuaishouId, platform: 'kuaishou', isDisplayPrice: 0, isVisible: 1 },
                { name: '92988 快币', currency: '快币', amount: 92988, usdtPrice: 550, originalPrice: 700, categoryId: kuaishouId, platform: 'kuaishou', isDisplayPrice: 0, isVisible: 1 },
            ]);
            console.log('Created default products.');
        }

        // Init Nicknames
        const nickCount = await Nickname.count();
        if (nickCount === 0) {
            const names = [
                '拾光','Kevin','奶油泡芙','Luna','月色真美','Jason','代码搬砖工','归零','Sophie','晚风微凉',
                'Leo','星河鹭起','梦想家','Bella','快乐的小青蛙','沉星','Allen','孤勇者','半杯薄荷糖','Chloe',
                '远方不远','落日弥漫的橘','Steven','浅酌','清风徐来','Coco','暴躁小萝莉','此间少年','Ryan','人间不值得',
                '雾隐','Grace','一只大肥猫','云端漫步','Eric','努力搞钱','不吃香菜','Daisy','墨染','顺其自然',
                'Fiona','深海里的星星','好运连连','拂晓','Alice','熬夜冠军','夏天的风','Jack','心向往之','随风而行',
                'Sunny','极简主义','橘子汽水','Jerry','平安喜乐','碎月','Emma','山河入梦','吃不饱的猪','Andy',
                '保持理智','青灯','Olivia','这里的山路十八弯','逐光','Tom','小鱼干','微醺时刻','Zoe','风继续吹',
                '惊鸿','David','柠檬精','未来可期','Vicky','云卷云舒','离歌','全村的希望','Peter','温柔半两',
                '恰好心动','栖迟','Sarah','脆皮大学生','往事随风','春暖花开','断桥','Ivy','摸鱼大师',
                '眼里有星辰','保持热爱','弦音','Tony','马路杀手','诗和远方','Linda','知足常乐','予安','Michael',
                '幼儿园扛把子','似水流年','Tina','天道酬勤','烟波','没头脑','Alex','浮光掠影','万事如意','破晓',
                'Emily','资深咸鱼','岁月静好','大器晚成','寒潭','Betty','快乐喷泉','一叶知秋','Chris','宁静致远',
                '孤影','智商掉线','Cathy','半城烟沙','厚德载物','潮汐','Daniel','气质这块','纸短情长','顺风顺水',
                '枯叶','Echo','别理我','南风知我意','平常心','乐多','Frank','我还没醒','浅笑安然','勇往直前',
                '团子','George','反向走位','醉清风','乘风破浪','啾啾','Helen','我很忙','繁花落尽','执着',
                'Iris','栗子','搬砖小哥','且听风吟','凯旋','Justin','乖乖','路边摊摊主','烟雨平生','进击的小强',
                '憨憨','Judy','单身狗粮','孤芳自赏','展翅','闹闹','Ken','我是一颗小豆芽','暮色微凉','超越',
                '旺仔','Lily','猪突猛进','锦书','奋斗者','Mark','脆脆','躺平人生','离殇','满格',
                'Nancy','萌酱','半分清醒','寻觅','Oscar','冲鸭','糖醋','绝绝子','守望','锦鲤',
                'Paul','考拉','这里的空气很清新','清澈','万事顺意','胖虎','Rose','低调的奢华','灵犀','加油站',
                '泡芙','Sam','奥特曼打怪兽','阡陌','奋斗中','布丁','Taylor','隔壁老王','逍遥','向阳而生',
                '嘟嘟','Victor','别cue我','琴心','努力鸭','歪歪','Wendy','精神小伙','剑意','追梦人',
                '甜筒','Yoyo','快乐星球','寒烟','不负韶华','奶茶','Aaron','不高兴','墨韵','向上爬',
                '果冻','社会摇','舒卷','Bonnie','阳光灿烂','朵朵','帅到掉渣','飞羽','Charles','启航',
                '糯米','贫民窟女孩','凌云','Doris','破茧成蝶','卷卷','五音不全','沧海','堅強','Edward',
                '麦兜','这里的风景不错','拾荒者','自律','Flora','哆啦','别看我','寻梦','蜕变','饭团',
                'Gigi','又是新的一天','卓越','柚子','Henry','带我去旅行','稳赢','仙草','Joy','晚安世界',
                '巅峰','Kelly','Louis','Mandy','Nick','Owen','Penny','Quinn','Richard','Sherry',
                'Tiffany','Una','Vivian','William','Xavier','Yvonne','Zack'
            ];
            await Nickname.bulkCreate(names.map(name => ({ name })));
            console.log(`Created ${names.length} default nicknames.`);
        }

        // Init Tutorials (stored as config)
        await initConfig('site_tutorials', defaultTutorials);

        // Start Queue Loop
        startQueueLoop();

        // ... other configs ...
        const adminPath = await Config.findByPk('site_admin_path');
        if (!adminPath) await Config.create({ key: 'site_admin_path', value: 'tannel12478' });

        console.log('Init check finished.');
    } catch (e) {
        console.error('Startup error:', e);
        if (e.name === 'SequelizeConnectionRefusedError' || e.name === 'SequelizeConnectionError' || e.parent?.code === 'ECONNREFUSED') {
             console.error('错误：无法连接到MySQL数据库，请确认数据库已启动。');
        }
    }
};

// --- Middleware: Proxy Image fix for local/prod compatibility ---
// If frontend requests an image that doesn't exist in /dist, check /server/uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve Frontend
app.use(express.static(path.join(__dirname, '../dist')));
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, '../dist/index.html'));
});

// Fallback route for React Router - only for non-API routes
app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        return next();
    }
    res.sendFile(path.join(__dirname, '../dist/index.html'));
});

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
});

// Add error handler for server
server.on('error', (err) => {
    console.error('Server error:', err);
    process.exit(1);
});

// Initialize server after listening
startServer().catch(err => {
    console.error('Fatal startup error:', err.message);
    console.error('Stack:', err.stack);
    // Don't exit - let server continue running even if startup fails
    console.error('Server will continue running despite startup error');
});
