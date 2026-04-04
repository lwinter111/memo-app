# 备忘录 App (Memo Discipline Tool) 项目概述

## 1. 项目简介 (Introduction)
本项目是一款定位为“极致响应、隐私先行、极简自律”的 iOS 原生风格备忘录应用。它不仅仅是一个记录工具，更是一个具备 **PWA (Progressive Web App)** 能力的生产力利器。应用核心追求 0.1s 级的瞬发交互反馈，并集成了工业级的数据脱敏与隐私保护机制，旨在为用户提供类似原生 App 的沉浸式操作体验。

## 2. 技术栈 (Technology Stack)
*   **前端框架 (Frontend):** Vue 3 (Composition API / <script setup>)
*   **构建工具 (Build Tool):** Vite + TypeScript (强类型检查)
*   **状态管理 (State Management):** Pinia (模块化存储：memo, security, settings)
*   **样式引擎 (Styling):** Tailwind CSS 4 + Vanilla CSS (极致毛玻璃与 iOS 物理动效)
*   **核心组件库:** Heroicons (矢量图标)、TinyMCE (富文本编辑)
*   **动效引擎:** CSS Hardware Acceleration (GPU 加速) + IntersectionObserver (滚动浮现)
*   **PWA 支持:** Web Manifest + Service Worker (支持添加到主屏幕全屏运行)

## 3. 目录结构 (Directory Structure)
*   `src/`: 核心源代码目录。
    *   `components/`: 组件化架构。
        *   `memo/`: 核心业务组件（MemoList 列表流、ActivityHeatmap 年度热力图等）。
        *   `ui/`: 通用 UI 原子（GlassCard 毛玻璃卡片、SecurityLock 解锁系统）。
    *   `views/`: 路由页面（Home 首页、Editor 编辑页、Settings 设置页）。
    *   `store/`: 状态中心。
        *   `memo.ts`: 笔记数据增删改查逻辑。
        *   `security.ts`: 全局加密与单篇锁定状态管理。
    *   `router/`: 基于 Vue Router 的极速转场路由配置。
    *   `style.css`: 全局设计系统变量（iOS Easing、色彩规范）。
*   `public/`: 静态资源与 `manifest.webmanifest` 配置文件。
*   `tests/`: 基于 Playwright 的自动化 UI/UX 测试用例。

## 4. 核心亮点 (Key Highlights)
*   **iOS 级物理动效**: 全站页面转场缩短至 0.1s，配合 `cubic-bezier(0.1, 0.9, 0.2, 1)` 缓动曲线，实现瞬发回弹感。
*   **原子级代码清洗**: 集成“终极原子级去标”算法，显式移除 HTML 特殊标签与实体（如 `<h1>`, `&nbsp;`），确保预览界面 100% 纯净。
*   **单篇隐私加固**: 支持对单条笔记进行独立加锁，未解锁状态下全文预览均经过“物理熔断”处理。
*   **年度自律热力图**: 湛蓝色阶梯色块可视化展示用户记录频度，支持多年度数据切换。
*   **极致轻量化**: 无任何沉重的 UI 框架负担，采用原生 CSS 深度定制，首屏加载近乎秒开。

## 5. 部署说明 (Deployment)
应用已完全适配 **HTTPS 生产环境** 及 **PWA 部署规范**。
*   **PWA 体验**: 在 iOS Safari 中点击“分享 -> 添加到主屏幕”，即可像原生应用一样无浏览器边框运行。
*   **构建命令**: `npm run build` 生成的二进制包已通过 Vite 压缩优化，适合部署至 Vercel, Netlify 或自建 Nginx。
