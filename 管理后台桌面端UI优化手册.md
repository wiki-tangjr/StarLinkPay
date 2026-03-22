# 🛠️ 管理后台桌面端视觉重塑手册 (V1.0)

## 1. 核心任务
针对 185KB 的 `AdminDashboard.jsx` 进行局部手术，在保持功能逻辑 100% 安全的前提下，提升数据密度与专业感。

---

## 2. 视觉重构规范 (Desktop UI Specs)

### A. 仪表盘指标卡片 (image_a49cef.png)
* **布局：** 统一使用 `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4`。
* **对齐：** 强制所有指标卡片高度一致。
* **降噪：** 标题 `text-xs text-slate-500`，数值 `text-xl font-bold`。

### B. 数据表格标准 (image_a49d2d.png / image_a49d47.png)
* **字体：** 全局文字降至 `text-sm` (14px)。
* **行高：** Padding 从 `py-4` 缩减至 `py-2.5`，提高单屏数据承载量。
* **标签：** 统一使用 `rounded-full px-2.5 py-0.5 text-[12px] font-medium`。
    * 待审核：橙色系；成功：绿色系；失败：红色系。
* **操作：** 使用微小的图标按钮 `p-1.5 rounded-md hover:bg-slate-100`。

### C. 表单与弹窗 (image_a49d0b.png)
* **输入框：** 统一使用 `bg-slate-50 border-slate-200 focus:bg-white`。
* **侧边栏：** 宽度锁定，活动项增加 `bg-blue-50 text-blue-600`。

---

## 3. Claude 执行专项要求
1. **分段修改：** 不要尝试重写全文件，请根据我发送的 JSX 片段进行样式补丁。
2. **逻辑确认：** 每次修改前，请声明已锁定数据流逻辑。
3. **对比输出：** 优先采用 `// 原样式` 和 `// 优化后` 的代码块对比展示。

---

**请在收到代码片段后，严格按照此手册执行样式重构。**