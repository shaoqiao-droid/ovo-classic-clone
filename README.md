# OvO Classic · 复刻版

一个非官方的浏览器版 **OvO Classic** 致敬复刻。极简火柴人、六个手工关卡、计时器与本地最佳成绩。

**React 19 + Canvas 2D**，没有游戏引擎依赖，所有画面与音效都是代码生成的。

**▶ 在线游玩：** https://shaoqiao-droid.github.io/ovo-classic-clone/  
**原作：** https://poki.com/zh/g/ovo-classic

[![OvO Classic 复刻版](docs/title.jpg)](https://shaoqiao-droid.github.io/ovo-classic-clone/)

## 玩法

跑、跳、滑铲、蹬墙跳。用组合动作保住动量，在最短时间内摸到终点旗。

- **6 个手工关卡**：从基础跳跃到四格竖井，再到最后的长距离综合关。
- **速度跑计时**：第一次输入后开始计时，结算显示本局、PB 与死亡次数。
- **18 个碎片**：每关 3 个，部分藏在滑铲隧道、竖井或危险跳跃路线上。
- **本地进度**：最佳成绩、收集碎片、关卡解锁全部保存在 `localStorage`。
- **移动端**：竖屏按键在画面下方，横屏自动切换为画面内虚拟按键；支持全屏。
- **合成音效**：跳跃、蹬墙、滑铲、收集、死亡、通关全部由 WebAudio 实时合成。

### 手感细节

加速度 / 地面与空中不同的摩擦、土狼时间（coyote time）、跳跃缓冲、可变跳跃高度、贴墙滑落、蹬墙跳输入锁定、滑铲保速与低姿态碰撞盒。撞到危险物或掉出关卡后回到最近的落脚点，计时不会暂停。

[![游戏画面](docs/game.jpg)](https://shaoqiao-droid.github.io/ovo-classic-clone/)

## 操作

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 移动 | `←` `→` / `A` `D` | 左下 `←` `→` |
| 跳跃 / 蹬墙 | `SPACE` / `W` / `↑` | 右下 `↑` |
| 滑铲 | `↓` / `S` | 右下 `↓` |
| 暂停 | `ESC` / `P` | HUD 暂停键 |
| 重新开始 | `R` | 暂停菜单 |

## 本地运行

需要 Node.js 20+。

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # 产物在 dist/
npm run preview   # 预览生产构建
```

## 部署

仓库已配置 GitHub Actions：

- `push` 到 `main` 后，`.github/workflows/deploy.yml` 会执行 `npm ci`、`npm run build`，并部署到 GitHub Pages。
- Pages 的 Source 需要设为 **GitHub Actions**。
- `vite.config.js` 使用 `base: './'`，因此可以直接在 `/<repo>/` 子路径下运行。

## 项目结构

```text
src/
  game/
    engine.js     # 物理、碰撞、相机、Canvas 渲染、粒子
    levels.js     # 关卡数据、瓦片解析、危险物 / 碎片 / 终点
    audio.js      # WebAudio 合成音效
  screens/
    TitleScreen.jsx
    LevelsScreen.jsx
    GameScreen.jsx  # HUD、暂停、结算、触屏控制
  components/
    HeroScene.jsx   # 标题页 SVG 场景
    MiniMap.jsx     # 选关卡片关卡缩略图
  App.jsx           # 进度、解锁、路由、localStorage
  styles.css
```

关卡数据使用 32px 瓦片和简单的坐标定义；移动平台是独立的 AABB，支持载人、升降和横向往返。渲染没有任何贴图资源，平台纹理、火花、旗帜和火柴人都是 Canvas 路径绘制。

## 关卡

| # | 关卡 | 主题 |
| --- | --- | --- |
| 01 | FIRST STEPS / 第一步 | 基础跳跃与滑铲 |
| 02 | WALL PLAY / 垂直之间 | 蹬墙跳入门 |
| 03 | MOMENTUM / 动量 | 滑铲隧道与连续跳跃 |
| 04 | SKY BRIDGE / 天桥 | 移动平台 |
| 05 | THE CLIMB / 向上 | 长竖井攀爬 |
| 06 | FINAL RUN / 最后一程 | 综合路线 |

![关卡选择](docs/levels.jpg)

## 结算

每局结束会显示本局时间、个人最佳、死亡次数与碎片收集情况。最佳成绩与解锁进度会立即写入本地存储。

![通关结算](docs/clear.jpg)

## 致谢与声明

灵感与玩法致敬 **Dedra Games** 的 [OvO Classic](https://poki.com/zh/g/ovo-classic)。  
本项目是非官方粉丝作品，与原作开发者及 Poki 无关联。未使用原作的任何代码、图片、音频或品牌素材；「OvO Classic」仅用于说明致敬来源。

代码以 [MIT License](LICENSE) 发布。
