# 📑 前台桌面端 UI 视觉专项优化手册 (V1.0)

## 1. 核心任务目标
在**完全不改动**后端逻辑、API 交互及前端 Context 状态管理的前提下，解决“老年感”大字体、布局不整齐、视觉层级混乱等问题。建立现代、精致、高一致性的视觉系统。

---

## 2. 视觉设计规范
* **字体基准：** 全站正文统一为 `text-[15px]` 或 `text-base` (16px)。
* **标题规范：** 严禁使用超过 `text-4xl` 的巨型字体。主标题建议 `text-3xl`，副标题 `text-xl`。
* **圆角与对齐：**
    * 卡片圆角：统一为 `rounded-2xl` (16px)。
    * 按钮圆角：统一为 `rounded-lg` (8px)。
    * 等高布局：同一排的卡片必须强制等高（使用 `grid` 布局配合 `h-full`）。
* **色彩聚焦：** 主色调 `text-blue-600`，辅助说明 `text-slate-500`。

---

## 3. 模块化修改指令 (给 Claude 的执行脚本)

### 📦 模块 A：导航与首页 (Navbar.jsx / Home.jsx)
* **Navbar：** 高度 `h-20` -> `h-16`。Logo 降噪为 `text-xl md:text-2xl font-bold`。
* **Banner：** 主标题降至 `text-3xl md:text-4xl font-bold tracking-tight`。
* **文案：** “免费注册”改为“领取折扣”，“立即购买”改为“极速充值”。

### 📦 模块 B：用户仪表板 (UserDashboard.jsx)
* **布局锁定：** 强制对齐“账户概览”、“VIP等级”、“实时动态”卡片高度（使用 `grid` 布局）。
* **VIP 视觉：** 缩小粗糙的“VIP1”字标，改为 `text-2xl font-bold text-blue-500`。
* **间距：** 增加卡片内边距至 `p-6`，确保视觉呼吸感。

### 📦 模块 C：详情与支付 (ProductDetailPage.jsx / PaymentPage.jsx)
* **CTA 强化：** “立即购买”增加 `shadow-lg shadow-blue-500/20`；“加入购物车”改为 Ghost Style（透明底+蓝边）。
* **输入框：** 增加 `bg-white/50 border-slate-200 focus:border-blue-500 shadow-sm`，确保一眼可见。
* **金额展示：** 最终支付金额使用 `text-3xl font-black text-blue-600`。

---

## 4. 绝对执行红线
1. **禁止修改逻辑：** 严禁触碰 `useEffect`, `useState`, `useContext`, `onSubmit` 等函数体。
2. **禁止删除属性：** 必须保留所有 `id`, `ref`, `key`, `data-xxx` 属性。
3. **输出要求：** 仅提供修改后的 `className` 行，严禁输出无意义的长文件。