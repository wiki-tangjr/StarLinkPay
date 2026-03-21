# 项目规则 - 数据库同步规范

## 目的
确保开发环境和生产环境的数据库结构保持一致，避免因数据库变更导致的部署问题。

## 规则

### 1. 新增表
**规则**: 在数据库中新增表时，必须同时在 `server/db.js` 中定义对应的 Sequelize 模型。

**步骤**:
1. 在 `server/db.js` 中使用 `sequelize.define()` 定义新模型
2. 定义所有字段及其数据类型、约束条件
3. 在 `module.exports` 中导出新模型
4. 在 `server/index.js` 中导入新模型（如需使用）
5. 在相关 API 端点中使用新模型

**示例**:
```javascript
// server/db.js
const MyTable = sequelize.define('mytable', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING, allowNull: false },
    // ... 其他字段
});

// 在 module.exports 中添加
module.exports = {
    // ... 其他导出
    MyTable
};
```

### 2. 新增字段
**规则**: 在表中新增字段时，必须同时在 `server/db.js` 中的对应模型中添加字段定义。

**步骤**:
1. 在 `server/db.js` 中找到对应的模型定义
2. 在模型中添加新字段定义
3. 指定字段类型、默认值、约束条件等
4. 如果字段需要在 API 中使用，更新相关端点

**字段定义规范**:
```javascript
fieldName: {
    type: DataTypes.STRING,           // 数据类型
    allowNull: true,                  // 是否允许 NULL
    defaultValue: 'default_value',    // 默认值
    unique: false,                    // 是否唯一
    comment: '字段说明'               // 注释
}
```

**常用数据类型**:
- `DataTypes.INTEGER` - 整数
- `DataTypes.STRING(191)` - 字符串（指定长度）
- `DataTypes.TEXT` - 长文本
- `DataTypes.DECIMAL(16, 4)` - 十进制数（总长度16，小数位4）
- `DataTypes.DATE` - 日期时间
- `DataTypes.BOOLEAN` - 布尔值
- `DataTypes.JSON` - JSON 对象
- `DataTypes.ENUM('value1', 'value2')` - 枚举

### 3. 修改字段
**规则**: 修改现有字段的类型、长度或约束时，必须同时更新 `server/db.js` 中的字段定义。

**常见修改场景**:
- 字段长度不足：将 `STRING(191)` 改为 `TEXT`
- 字段类型变更：如从 `STRING` 改为 `INTEGER`
- 添加/移除约束：如 `unique: true/false`

**示例**:
```javascript
// 修改前
avatar: { type: DataTypes.STRING, allowNull: true }

// 修改后（因为 URL 太长）
avatar: { type: DataTypes.TEXT, allowNull: true }
```

### 4. 删除字段
**规则**: 删除字段时，必须同时从 `server/db.js` 中移除对应的字段定义。

**注意**:
- 确保没有其他代码依赖该字段
- 在 API 端点中移除对该字段的引用
- 考虑数据迁移策略（如需保留历史数据）

### 5. 添加关系
**规则**: 在表之间建立关系时，必须在 `server/db.js` 中定义 Sequelize 关系。

**关系类型**:
- `hasMany()` - 一对多
- `belongsTo()` - 多对一
- `hasOne()` - 一对一
- `belongsToMany()` - 多对多

**示例**:
```javascript
// 定义关系
User.hasMany(Order, { foreignKey: 'userId' });
Order.belongsTo(User, { foreignKey: 'userId' });
```

### 6. 修改默认配置
**规则**: 修改默认配置值时，必须同时更新 `server/db.js` 中的默认配置对象。

**默认配置对象**:
- `defaultUsdtConfig` - USDT 支付配置
- `defaultBannerConfig` - 横幅配置
- `defaultFaqConfig` - FAQ 配置
- `defaultFooterConfig` - 页脚配置
- `defaultFeedConfig` - 虚假交易流配置
- `defaultQueueConfig` - 队列配置
- 等等...

### 7. 工具函数
**规则**: 创建与数据库相关的工具函数时，应在 `server/db.js` 中定义，并在 `module.exports` 中导出。

**示例**:
```javascript
// server/db.js
const generateRandomAvatar = () => {
    // 函数实现
};

module.exports = {
    // ... 其他导出
    generateRandomAvatar
};

// server/index.js
const { generateRandomAvatar } = require('./db');
```

## 检查清单

在修改数据库结构前，请确认：

- [ ] 已在 `server/db.js` 中定义/修改了对应的模型或字段
- [ ] 已在 `module.exports` 中导出新的模型或函数
- [ ] 已在 `server/index.js` 中导入新的模型或函数（如需使用）
- [ ] 已更新相关 API 端点以支持新字段
- [ ] 已测试新功能是否正常工作
- [ ] 已验证数据库中的数据是否正确存储

## 常见问题

### Q: 如何验证 db.js 和数据库结构是否同步？
A:
1. 删除对应的表，让 Sequelize 重新创建
2. 或者使用 `sequelize.sync({ alter: true })` 自动更新表结构
3. 检查数据库中的表结构是否与 db.js 中的定义一致

### Q: 如果忘记更新 db.js 会怎样？
A:
- 开发环境可能正常工作（因为数据库已存在）
- 生产环境部署时会失败（因为表结构不匹配）
- 新的开发环境初始化时会失败

### Q: 如何处理数据迁移？
A:
1. 修改 db.js 中的模型定义
2. 删除旧表或使用 `alter: true` 更新表结构
3. 如需保留数据，使用数据库迁移工具（如 Sequelize migrations）

## 相关文件

- `server/db.js` - 数据库模型定义
- `server/index.js` - API 端点和业务逻辑
- `.env` - 环境变量配置
- `package.json` - 依赖管理

## 更新日志

- 2026-03-20: 创建项目规则文档
  - 添加用户头像字段 (avatar, avatarComponents, avatarStyle)
  - 添加 generateRandomAvatar() 工具函数
  - 添加用户注册时间字段 (createdAt)
  - 管理员创建时自动生成头像
  - 修复现有用户缺失头像和注册时间的问题
  - **实现本地头像存储**: 头像从 DiceBear API 下载到 `server/uploads/avatars/` 文件夹
  - **自动清理**: 删除用户时同时删除对应的头像文件
  - **已验证**: 新增用户时头像自动生成并保存，删除用户时头像文件自动删除
