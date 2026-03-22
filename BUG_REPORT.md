# BUG 报告：商品规格添加失败

## 问题概述
在商品管理后台进行新增商品规格操作时，提交保存后商品添加失败，新商品规格未成功创建。

## 问题现象
1. 用户在后台管理页面点击"添加商品规格"按钮
2. 填写商品信息（名称、价格、数量等）
3. 点击保存按钮后，显示"商品添加失败: Failed to add product"提示
4. 新商品未被添加到列表中

## 根本原因分析

### 1. 前端错误处理不完善（已修复）
**位置**: `src/context/ConfigContext.jsx` 第 223-238 行

**问题**:
```javascript
// 原代码
if (!res.ok) throw new Error('Failed to add product');
```

错误提示没有包含后端返回的具体错误信息，用户无法了解失败的真正原因。

**修复**:
```javascript
// 修复后
if (!res.ok) {
  const errorData = await res.json();
  throw new Error(errorData.error || 'Failed to add product');
}
```

### 2. 后端错误日志不详细（已修复）
**位置**: `server/index.js` 第 1163-1173 行

**问题**:
```javascript
// 原代码
app.post('/api/products', async (req, res) => {
    try {
        const product = await Product.create(req.body);
        res.json(product);
    } catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({ error: 'Failed to create product' });
    }
});
```

后端没有记录请求数据和详细的错误堆栈，难以调试。

**修复**:
```javascript
// 修复后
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
```

### 3. 前端 images 字段处理不当（已修复）
**位置**: `src/pages/AdminDashboard.jsx` 第 952-974 行

**问题**:
```javascript
// 原代码
const dataToSend = {
  ...productToSave,
  usdtPrice: parseInt(productToSave.usdtPrice) || 0,
  originalPrice: productToSave.originalPrice ? parseInt(productToSave.originalPrice) : null,
  amount: productToSave.amount ? parseInt(productToSave.amount) : 1,
  categoryId: productToSave.categoryId ? parseInt(productToSave.categoryId) : null
};
```

`images` 字段是一个数组，但没有被转换为 JSON 字符串。数据库中 `images` 字段是 TEXT 类型，需要存储 JSON 字符串。

**修复**:
```javascript
// 修复后
const dataToSend = {
  ...productToSave,
  usdtPrice: parseInt(productToSave.usdtPrice) || 0,
  originalPrice: productToSave.originalPrice ? parseInt(productToSave.originalPrice) : null,
  amount: productToSave.amount ? parseInt(productToSave.amount) : 1,
  categoryId: productToSave.categoryId ? parseInt(productToSave.categoryId) : null,
  images: productToSave.images && Array.isArray(productToSave.images) ? JSON.stringify(productToSave.images) : null
};
```

## 修复清单

✅ **前端修复**
- `src/context/ConfigContext.jsx` - 改进所有 API 调用的错误处理
  - `addProduct()` - 第 223-238 行
  - `updateProduct()` - 第 196-221 行
  - `deleteProduct()` - 第 246-255 行
  - `addCategory()` - 第 290-305 行
  - `updateCategory()` - 第 257-288 行
  - `deleteCategory()` - 第 307-318 行

- `src/pages/AdminDashboard.jsx` - 修复 images 字段处理
  - 添加商品时 - 第 952-974 行
  - 编辑商品时 - 第 932-951 行

✅ **后端修复**
- `server/index.js` - 增强日志记录和错误信息
  - POST /api/products - 第 1163-1173 行

## 测试方法

### 测试 API 端点
```bash
# 成功的请求
curl -X POST http://localhost:8000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "测试商品",
    "usdtPrice": 100,
    "originalPrice": 150,
    "amount": 1000,
    "currency": "抖币",
    "platform": "douyin",
    "tag": "测试",
    "categoryId": 1,
    "images": ["url1", "url2"]
  }'

# 失败的请求（缺少必填字段）
curl -X POST http://localhost:8000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "test",
    "usdtPrice": "invalid"
  }'
```

### 预期结果
- 成功请求返回 HTTP 200 状态码和创建的商品对象
- 失败请求返回 HTTP 500 状态码和详细的错误信息
- 前端显示具体的错误提示（如果添加失败）

## 修复验证

修复后，用户应该能够：
1. ✅ 在后台成功添加新商品
2. ✅ 看到详细的错误提示（如果添加失败）
3. ✅ 新商品立即显示在商品列表中
4. ✅ 商品图片正确保存和显示

## 相关文件
- 前端: `src/pages/AdminDashboard.jsx`
- 前端: `src/context/ConfigContext.jsx`
- 后端: `server/index.js`
- 数据模型: `server/db.js`

## 状态
✅ 已修复 - 等待测试验证
