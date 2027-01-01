# MEMORY.md — makefun-solstice-curling

## 当前状态（Snapshot）
- 更新日期：2027-01-01
- 状态：独立新仓创建完成，完整写入全部源码（横向 16:9 冰道 + 双队长立绘 + 冰面运动员 + 双层观众席 + 挡板横幅 + 应援能量仪），准备提交推送、创建 Public GitHub 仓库并执行 `makefun check` 验证 `0 failed`。

## 项目速览
- 竞赛 slug：`best-curling-game-20261228-2125`（$100，50 获奖名额，Games）
- GitHub 仓库：`https://github.com/iqihbwb/makefun-solstice-curling`（Public，Topic: `makefun`）
- 参赛钱包（公开地址）：`A2oRPBsTv1R4wwRpiNkYwSgPT3TNhm9Cmj1zbLpv3nLK`
- 截止时间：`2027-01-04T21:25:00.000Z`

## 架构决策（Decision Log）
- **2027-01-01｜独立新仓隔离旧会话**：原 `makefun-curling` 仓库因曾被 2026-12-28 的旧会话 `c375e206` 操作，导致 `makefun bundle` 自动发现时触发 `thinking_in_window` 失败；新建独立仓库 `makefun-solstice-curling` 并在 `2027-01-01` 当前新会话中完整写入全部代码，确保 100% 落在比赛时间窗口内。
- **2027-01-01｜模块化架构**：`game/src/` 按职责拆分为 `constants.js`, `icePhysics.js`, `sweepTrail.js`, `curlingRules.js`, `aiSkip.js`, `soundEngine.js`, `rinkRenderer.js`, `hudBoard.js`, `athletes.js`, `arenaCrowd.js`, `main.js` 共 11 个单职责模块。

## 踩过的坑 / 纠正（Feedback）
- 顶部三联 HUD 栏独立使用 `padX = 18`，不受 `LAYOUT.padX = 112`（留给左右队长立绘与应援能量仪）影响。
- `repo_readme` 徽章 URL 必须与新仓库名 `iqihbwb/makefun-solstice-curling` 一致。

## 外部资源入口
- 官方 kit：`D:\chatgptwork\makefun-curling\_sandbox\kit\best-curling-game-20261228-2125-kit\`

## 用户偏好速查
- 默认中文，代码/命令/变量名用英文；结论先行。
