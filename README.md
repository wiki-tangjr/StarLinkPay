# StarLink Pay | 全球数字娱乐折扣充值平台

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express)](https://expressjs.com/)
[![Sequelize](https://img.shields.io/badge/Sequelize-6-52B0E7?logo=sequelize)](https://sequelize.org/)

StarLink Pay 是一个基于 React 19 和 Express 5 开发的全栈折扣充值系统，专为全球数字娱乐（如：抖币、快手、B站等）提供安全、极速、低价的充值解决方案。

## 🌟 核心特性

- 💎 **多端管理系统**: 包含用户端、代理端（Agent）和管理员（Admin）后台。
- ⚡ **极速自动排单**: 内置自动化排单处理中心，模拟真实交易队列，提升用户信任感。
- 🔒 **USDT 支付集成**: 专注于加密货币支付，支持 TRC20 协议及多地址轮询（Round Robin）。
- 📈 **多级分销体系**: 完善的邀请机制与自动返佣逻辑，支持自定义代理费率。
- 🎖️ **VIP 等级权益**: 根据消费金额自动升级 VIP，享受不同层级的充值折扣。
- 📊 **实时动态监控**: 前端集成实时交易 Feeds 与用户活动监控（鱼儿活动监控）。

## 🛠️ 技术栈

### 前端 (Frontend)
- **框架**: React 19 (Hooks + Context API)
- **构建工具**: Vite 8
- **样式**: Tailwind CSS 4 (原生支持高性能样式构建)
- **路由**: React Router Dom 7
- **可视化**: Recharts (数据仪表盘统计)

### 后端 (Backend)
- **框架**: Express 5 (Next-gen Node.js framework)
- **数据库**: MySQL (通过 Sequelize ORM 管理)
- **安全性**: JWT (Base64 + HMAC-SHA256) 签名验证
- **通知**: 集成 Telegram Bot 实时通知系统

## 🚀 快速开始

### 1. 环境准备
确保您的开发环境已安装 [Node.js](https://nodejs.org/) (建议 v18+) 和 [MySQL](https://www.mysql.com/)。

### 2. 安装依赖
在项目根目录下执行：
```bash
npm install
```

### 3. 配置环境变量
在项目根目录创建 `.env` 文件并参考以下配置：
```env
DB_NAME=douyin_recharge
DB_USER=your_user
DB_PASSWORD=your_password
DB_HOST=127.0.0.1
DB_PORT=3306
SECRET_KEY=your_random_secret_key
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

### 4. 运行项目
使用以下命令同时启动前端和后端开发服务器：
```bash
npm run dev
```
- **前端访问地址**: `http://localhost:5173`
- **后端 API 地址**: `http://localhost:3000`

## 📦 项目结构

```text
├── server/             # 后端 Express 逻辑与数据库模型
├── src/                # 前端 React 源代码
│   ├── components/     # UI 组件与仪表盘模块
│   ├── context/        # 全局状态管理 (Auth, Config, Queue 等)
│   ├── pages/          # 路由页面 (Admin, Agent, User)
│   └── styles/         # 全局样式 (Glass Theme, Mobile Opt)
├── public/             # 静态资源文件
└── vite.config.js      # 前端构建配置
```

## 📄 许可证

本项目仅供学习与研究使用，严禁用于任何非法用途。

---
© 2025 StarLinkPay. All rights reserved.
