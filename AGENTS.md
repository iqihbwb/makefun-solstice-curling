# AGENTS.md — makefun-solstice-curling

## 项目概览
- **名称**：`makefun-solstice-curling`（Solstice Rink）
- **定位**：make.fun 游戏竞赛参赛仓库（`best-curling-game-20261228-2125`），静态零依赖横向 16:9 桌面浏览器冰壶游戏
- **技术栈**：Node 22 `main.ts`（标准库 + 不可修改的 `vendor/makefun-game.ts`）+ 原生 HTML5 Canvas ES Modules (`game/src/*.js`) + Web Audio API
- **运行环境**：Windows / PowerShell；评测端为无网络 Linux 沙箱（Node 22）及桌面 Chrome 静态托管

## 目录结构与命名约定
- `main.ts`：打包入口，复制 `game/` 与 `screenshots/` 到 `/output` 并生成确定性 `dossier.json`
- `vendor/makefun-game.ts`：官方 kit 原样拷贝，**严禁修改**
- `game/`：纯静态游戏资源（`index.html` + `src/*.js`），无任何外部网络请求
- `screenshots/`：4 张真实浏览器实机截图（≤ 256 KiB，长边 ≤ 1280，短边 ≥ 480）
- `_sandbox/`：临时输出目录（已加入 `.gitignore`）

## 常用验证命令
- 本地导出验证：`$env:MAKEFUN_OUTPUT_DIR="out"; node main.ts`
- 本地试玩服务：`node serve.ts`
- 打包与预检：`node C:\Users\MECHREVO\.agents\skills\makefun-bounty\scripts\check_and_bundle.mjs --repo D:\chatgptwork\makefun-solstice-curling --kit D:\chatgptwork\makefun-curling\_sandbox\kit\best-curling-game-20261228-2125-kit`

## 边界分级
- ✅ **Always 直接做**：编写/重构 `game/` 模块、更新截图与验证脚本
- ⚠️ **Ask First 先问再做**：超过 3 个非 `game/` 核心文件的结构性改动
- 🚫 **Never 禁止**：修改 `vendor/makefun-game.ts`、引入外网请求、密钥进代码、不经确认自动 `git push`（用户本次已授权全自动执行）

## 记忆流程
- 进入先读 `AGENTS.md` 与 `MEMORY.md`；结束时局部更新 `MEMORY.md` 并标注日期，回复末尾用一句话回显更新摘要。
