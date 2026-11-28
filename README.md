# 饭定了 (FanDingLe) · 校园多人协同选餐全栈应用

[![Live Demo](https://img.shields.io/badge/Live-eat.hyxhhh.site-EA580C?style=flat-square)](https://eat.hyxhhh.site)
[![Next.js 16](https://img.shields.io/badge/Next.js-16%20%2B%20React%2019-141413?style=flat-square)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square)](https://www.typescriptlang.org/)
[![DeepSeek](https://img.shields.io/badge/AI-DeepSeek%20LLM-0F172A?style=flat-square)](https://api.deepseek.com/)

> **线上体验**：[https://eat.hyxhhh.site](https://eat.hyxhhh.site) · **校园美食地图**：[https://eat.hyxhhh.site/map](https://eat.hyxhhh.site/map) · **获奖经历**：2026 湘江卓越工程师学院 LEV0 黑客松（miniCamp）最佳创意奖

解决室友/同学聚餐永远选不出「今天吃什么」的痛点——通过**扫码组房、负向忌口硬过滤、多维口味加权裁决、同步翻牌揭晓与 DeepSeek AI 洞察**，30 秒内完成多人聚餐选店收敛。

---

## 核心特性

### 1. 多人协同选餐裁决引擎 (`lib/arbitrate.ts`)
- **负向忌口硬过滤**：合并全员忌口黑名单并集（`aggregateBlacklist`），一票排除踩雷品类。
- **多维约束收敛**：按全员最严步行距离（校内 / 东门 / 远步行）、预算交集/中位收敛与辣度兼容度对 **94 家**校园及周边真实门店加权排序，快速锁定高匹配结果。
- **一票否决（Veto）与翻牌仪式感**：支持全员同步点击翻牌揭晓、Veto 重抽、防僵局兜底机制以及一键复制聚餐通知文案。

### 2. DeepSeek AI 洞察与「今日饭运签」 (`lib/llm/`)
- **聚餐裁决洞察**：基于房间内全员偏好与最终命中门店，调用 `deepseek-chat` 生成定制化点评与推荐理由（支持无 Key 场景优雅降级）。
- **今日饭运签**：结合周边门店生成每日选餐运势签（`/api/v1/fortune/today`）。

### 3. 轻量社交房间与大屏展示
- **扫码/口令即刻入房**（`/r/[code]`）：免注册匿名身份、趣味头像选择、偏好向导。
- **等待大厅互动**：摸鱼小游戏、一键「催一催」（Nudge）、表情互动与弹幕（Reaction / Barrage）。
- **大屏展示模式**（`/present/[code]`）：适配教室/活动现场投屏同步揭晓。

### 4. 校园美食探索地图与 UGC (`/map`)
- 覆盖丰泽、金岸、芷兰、红旗路等校园周边片区，支持地图点位浏览、热门 Top 10 榜单、门店口碑评价与实拍图分享。

---

## 技术栈与目录结构

- **框架**：Next.js 16（App Router + Standalone 输出）+ React 19 + TypeScript 5
- **样式与动效**：Tailwind CSS 4 + Framer Motion + `qrcode.react`
- **AI 能力**：DeepSeek API (`deepseek-chat`)
- **测试与验证**：Vitest（10 组核心裁决/地图/LLM 单元测试）+ 生产冒烟脚本 (`scripts/smoke.mjs`)

```text
fanding/
├── app/
│   ├── page.tsx                  # 首页（建房 / 入房 / 饭运签 / 弹幕）
│   ├── map/                      # 校园美食地图与热榜
│   ├── r/[code]/                 # 多人协同选餐房间
│   ├── present/[code]/           # 大屏投屏展示模式
│   └── api/                      # 20 个 REST API 路由（rooms / shops / fortune / health）
├── components/                   # 房间交互、翻牌揭晓、地图与 UI 组件
├── lib/                          # 裁决算法、门店定位、内存房间态与 DeepSeek LLM 封装
├── data/shops.seed.json          # 94 家校园及周边门店种子数据
├── public/images/                # 门店与校园静态资源
└── scripts/                      # 种子同步、生产构建、打包与冒烟测试脚本
```

---

## 本地开发与部署

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量（可选，未配置时 AI 模块自动降级）
cp .env.example .env

# 3. 启动开发服务器
npm run dev          # http://localhost:3000

# 4. 运行单元测试与生产构建
npm test             # Vitest 单元测试
npm run build:prod   # 生产 standalone 构建
npm run smoke:prod   # 线上健康检查冒烟测试
```

生产环境支持 Docker（`Dockerfile`）或 PM2（`ecosystem.config.cjs`）独立运行，默认监听 `3456` 端口并由 Nginx 反向代理。

---

## 作者与相关链接

- **在线体验**：[https://eat.hyxhhh.site](https://eat.hyxhhh.site)
- **个人主页**：[https://hyxhhh.site](https://hyxhhh.site)
- **GitHub**：[@hyxhhh1013](https://github.com/hyxhhh1013)
