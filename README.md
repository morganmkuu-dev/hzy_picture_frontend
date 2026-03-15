
# hzy-picture-frontend | 图片管理系统前端

## 📖 项目简介

本项目是 `hzy_picture` 图片管理系统的核心前端工程。基于 Vue 3 和 Vite 构建，致力于为用户提供流畅、美观且高效的图片上传、管理与浏览体验。

## ✨ 核心特性

- 🖼️ **图片管理** - 轻松实现图片的上传、分类、浏览与高效管理。
- 🎨 **现代 UI** - 采用 Ant Design Vue 组件库，提供清爽、直观且交互友好的用户界面。
- ⚡ **极速构建** - 搭载 Vite，享受闪电般的冷启动和热更新 (HMR) 体验。
- 🔒 **类型安全** - 全面拥抱 TypeScript，结合严格的类型检查，保障代码健壮性与可维护性。
- 📱 **响应式设计** - 完美适配桌面端与移动端等多尺寸屏幕。

## 💻 技术栈

- **前端框架**: Vue 3 (Composition API)
- **构建工具**: Vite
- **UI 组件库**: Ant Design Vue
- **开发语言**: TypeScript
- **代码规范**: ESLint + Prettier

## 🛠️ 开发环境推荐

- **编辑器**: [VS Code](https://code.visualstudio.com/)
- **必装插件**: [Vue - Official (原 Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.volar)
- *(注意：如果您之前安装过 Vetur 插件，请将其禁用，以免发生冲突。)*

## 🚀 快速开始

### 1. 环境要求
- Node.js (推荐 v18 或更高版本)
- npm 或 yarn

### 2. 安装与运行

```sh
# 安装项目依赖
npm install

# 启动本地开发服务器
npm run dev

# 执行类型检查并打包生产环境代码
npm run build

# 运行 ESLint 检查代码并自动修复部分问题
npm run lint

## 目录结构

hzy-picture-frontend/
├── src/                # 源代码目录 (页面、组件、状态管理等)
├── public/             # 静态资源 (不会被 Vite 编译)
├── index.html          # 项目入口 HTML 文件
├── package.json        # 项目依赖与脚本配置
├── vite.config.ts      # Vite 构建配置
├── tsconfig.json       # TypeScript 编译配置
├── eslint.config.js    # ESLint 代码规范配置
└── README.md           # 项目说明文档
```

## License

MIT License - feel free to use this project for your own purposes.