# BUG 报告：用户资金提现记录无法同步到后台

## 问题概述
用户端已成功提交提现申请，但在管理后台的【资金提现】列表中查询不到该笔提现记录，显示暂无数据。

## 问题现象
1. 用户在用户仪表板提交提现申请
2. 前端显示"提现申请已提交"成功提示
3. 用户余额立即扣除，冻结余额增加
4. 但在管理后台【资金提现】列表中查询不到该笔提现记录
5. 后台显示"暂无数据"

## 根本原因分析

### 1. 前端提现数据只保存在 localStorage（关键问题）
**位置**: `src/pages/UserDashboard.jsx` 第 300-380 行

**问题**:
```javascript
// 用户提现时的代码
const withdrawals = JSON.parse(localStorage.getItem('site_withdrawals_db') || '[]');
const newWithdrawal = {
    id: Date.now(),
    userId: user.id,
    username: user.username,
    amount: amount,
    status: 'pending',
    method: 'USDT',
    address: withdrawAddress,
    type: 'user',
    createdAt: new Date().toISOString()
};
withdrawals.unshift(newWithdrawal);
localStorage.setItem('site_withdrawals_db', JSON.stringify(withdrawals));
```

**分析**:
- 提现记录只保存在浏览器的 localStorage 中
- 没有发送到后端数据库
- 每个浏览器/设备的 localStorage 是独立的
- 管理员在不同设备/浏览器访问后台时，看不到其他设备的提现记录

### 2. 后端没有实现提现 API 端点（关键问题）
**位置**: `server/index.js`

**问题**:
- 后端没有实现 `GET /api/withdraw` 端点
- 后端没有实现 `POST /api/withdraw` 端点
- 后端没有实现 `PUT /api/withdraw/:id` 端点
- 前端调用这些端点时，返回 404 或其他错误

**验证**:
```bash
curl http://localhost:8000/api/withdraw
# 返回: Error: ENOENT: no such file or directory, stat 'dist/index.html'
# 说明后端没有这个 API 端点，被当作静态文件请求处理
```

### 3. 前后端数据流不一致
**流程图**:
```
用户端:
用户提交提现 → 保存到 localStorage → 显示成功 ✓
                ↓
            没有发送到后端 ✗

后台端:
管理员查看提现列表 → 调用 /api/withdraw → 后端无此端点 ✗
                                    ↓
                            返回空数组或错误
```

## 影响范围

1. **用户提现功能**
   - 用户提现申请无法被后台管理员看到
   - 管理员无法审核和处理提现申请
   - 用户提现申请实际上没有被处理

2. **数据一致性**
   - 用户余额在前端被扣除
   - 但后端数据库中没有对应的提现记录
   - 数据不一致

3. **管理功能**
   - 后台提现管理页面无法显示任何提现记录
   - 管理员无法批准或拒绝提现申请

## 修复方案

### 需要实现的功能

#### 1. 后端 API 端点
需要在 `server/index.js` 中实现以下端点：

**GET /api/withdraw** - 获取所有提现记录
```javascript
app.get('/api/withdraw', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const withdrawals = await Withdraw.findAll({
            include: [{ model: User, attributes: ['id', 'username', 'email'] }],
            order: [['createdAt', 'DESC']]
        });
        res.json(withdrawals);
    } catch (error) {
        console.error('Get withdrawals error:', error);
        res.status(500).json({ error: 'Failed to get withdrawals' });
    }
});
```

**POST /api/withdraw** - 创建提现申请
```javascript
app.post('/api/withdraw', authenticateToken, async (req, res) => {
    try {
        const { amount, address, network } = req.body;

        // 验证
        if (!amount || !address) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // 检查余额
        const user = await User.findByPk(req.user.id);
        if (user.balance < amount) {
            return res.status(400).json({ error: 'Insufficient balance' });
        }

        // 创建提现记录
        const withdrawal = await Withdraw.create({
            userId: req.user.id,
            amount: amount,
            address: address,
            network: network || 'TRC20',
            status: 'pending'
        });

        // 更新用户余额
        user.balance -= amount;
        await user.save();

        res.json(withdrawal);
    } catch (error) {
        console.error('Create withdrawal error:', error);
        res.status(500).json({ error: 'Failed to create withdrawal' });
    }
});
```

**PUT /api/withdraw/:id** - 更新提现状态
```javascript
app.put('/api/withdraw/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const { status } = req.body;
        const withdrawal = await Withdraw.findByPk(req.params.id);

        if (!withdrawal) {
            return res.status(404).json({ error: 'Withdrawal not found' });
        }

        withdrawal.status = status;
        await withdrawal.save();

        res.json(withdrawal);
    } catch (error) {
        console.error('Update withdrawal error:', error);
        res.status(500).json({ error: 'Failed to update withdrawal' });
    }
});
```

#### 2. 前端修改
需要修改 `src/pages/UserDashboard.jsx` 中的 `handleWithdrawSubmit` 函数：

```javascript
const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    // ... 验证代码 ...

    setIsSubmittingWithdraw(true);
    try {
        // 发送到后端而不是 localStorage
        const res = await fetch('/api/withdraw', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                amount: amount,
                address: withdrawAddress,
                network: 'TRC20'
            })
        });

        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Failed to submit withdrawal');
        }

        const withdrawal = await res.json();
        toast.success('提现申请已提交');
        setWithdrawAmount('');
        setWithdrawAddress('');

        // 刷新用户信息
        await loadUserProfile();
    } catch (error) {
        console.error('Withdrawal error:', error);
        toast.error('提现申请失败: ' + error.message);
    } finally {
        setIsSubmittingWithdraw(false);
    }
};
```

## 测试方案

### 1. 测试后端 API
```bash
# 创建提现申请
curl -X POST http://localhost:8000/api/withdraw \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "amount": 100,
    "address": "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
    "network": "TRC20"
  }'

# 获取所有提现记录
curl http://localhost:8000/api/withdraw \
  -H "Authorization: Bearer <token>"

# 批准提现
curl -X PUT http://localhost:8000/api/withdraw/1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status": "approved"}'
```

### 2. 测试前端流程
1. 用户提交提现申请
2. 检查后台提现列表是否显示该记录
3. 管理员批准提现
4. 检查用户端是否显示批准状态

## 相关文件
- 前端: `src/pages/UserDashboard.jsx`
- 前端: `src/pages/admin/tabs/WithdrawalManagementTab.jsx`
- 后端: `server/index.js`
- 数据模型: `server/db.js` (Withdraw 模型)

## 优先级
🔴 **高** - 影响核心功能，用户提现申请无法被处理

## 状态
⚠️ 待修复 - 需要实现后端 API 端点和修改前端提交逻辑
