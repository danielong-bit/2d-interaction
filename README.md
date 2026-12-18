# 明灯传 · 极乐之梦

第一人称中式民俗恐怖叙事解谜。林小盏抱着玄猫，在末班车停下的雨夜抵达灵佛镇。镇上表层自由探索，深入宅院、机关和仪式需要线索。五幕共 34 个场景节点，包括 15 处可环视场景和 19 处固定视角，设有十则《灵佛烟火志》、三件支线法器、三道血封和三个结局。

## 进入游戏

完整解压后，用桌面浏览器打开 `public/ghost-bridge/index.html`。另发的离线游玩包直接打开根目录的 `index.html`。不需要安装依赖、登录、联网或填写密钥。操作和存档说明见《开始前请读.txt》。

在牌坊看到 W 亮起后，按 W 到十字路口。按一下鼠标中键后向左看，或按住右键拖动画面。A 亮起后按 A 去纸扎铺，滚轮放大看看竹骨纸人。固定场景不转头。找不到路时，场景索引会帮你对准字签，再点一下或按亮起的键即可前往。点林小盏头像可翻手记。

## 本轮改动

- 手部采用高细节二维透明图层。持灯与其他随身物件使用右手，舆图的左右手来自同一只手的镜像，纸沿挡住指尖，拇指在纸上。道具和火苗仍由 SVG 绘制。背包使用帆布素材与独立的拉链、包盖和可滚动内袋。材质与动作由 `pov.css`、`held-view.js` 和 `overlay.js` 控制。三份原始 PNG 放在 `source-art/`。
- 全景中键环视使用鼠标位置差和屏幕边缘连续转向，无需 Pointer Lock。按 Esc、重复点中键、打开面板、切场、离开页面或失去焦点都会停止环视。滚轮独立缩放。
- `game-ui.js` 的 `canTravel` 同时控制可行字签亮效和通行。读取当前房间、解锁条件、最近绘制的视角、可见边界和五点命中结果。键盘与点击都要求该字签已经亮起。固定场景优先保留调查点，空间不足时路标移至边缘或用细线连向原位。
- 保留主线、图鉴和存档结构。前一版与这一版继续使用 `lingfo-full-campaign-v1`、`lingfo-full-codex-v1`。旧版的首次进入提示与新的右键引导分开记录。

## 工程结构

- `public/ghost-bridge/` 是独立游戏，脚本、美术和声音均为相对路径。
- `src/` 是 Vite 入口，加载同一份游戏。构建后可从 `dist/` 根目录启动预览。
- `source-art/` 有两张高细节源图、两张原图裁切参照与 4608、8192 宽的合成参考图。完整合成图不会进入游玩包。
- `tools/compose-shop-detail.py` 用 Pillow 生成合成图和带透明边缘的局部图块。运行时由 `panorama.js` 在原全景坐标上叠加，点击区域和纸人位置与画面使用同一套投影。
- `tests/` 有 Node 测试与四份独立的浏览器验收脚本。实际测试范围见《验收记录.md》。

## 构建和测试

在解压后的源码根目录使用 Node.js 24 和 npm。先运行 `npm ci`，再运行 `npm run dev` 开发或 `npm run build` 构建。执行 `npm run preview` 后可打开终端显示的预览地址。运行 `npm run lint` 和 `npm test` 校验类型与游戏逻辑。

浏览器回归需要额外安装 Playwright。下面的命令仅用于开发验收。

```sh
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

若已有 Chromium，可以设置环境变量 `CHROMIUM_PATH` 指向可执行文件。两个浏览器脚本均临时启动本地 Vite 生产预览，使用全新隔离上下文。用 `node tests/browser-campaign.cjs true7` 可单独重跑七则记事路线。其他路线为 `true`、`true10`、`normal`、`bad`。设置 `SHOTS` 为输出目录时会记录本地测试图。

如需重新合成纸扎铺图块，在已安装 Pillow 的 Python 环境执行以下命令。

```sh
python tools/compose-shop-detail.py source-art/shop-gate-wide.png source-art/shop-gate-effigies.png
```

打包前执行 `npm run build`，再执行 `python tools/package-game.py`。生成的两个 ZIP 放在 `release/`。将游玩包完整解压后，用 `node tests/browser-offline.cjs 解压目录/index.html` 验证本地离线启动与重载。

额外验收可运行 `node tests/browser-routes.cjs`，它用独立测试页逐个检查所有出口的布局。用 `DIRECT=解压目录/index.html node tests/browser-smoke.cjs desktop` 在断网的文件入口重跑桌面操作。省略 DIRECT 会自动启动 Vite 预览，测试 iframe 内的相同操作。

## 版本

基线是 [danielong-bit/2d-interaction 的提交 4648b3a](https://github.com/danielong-bit/2d-interaction/commit/4648b3a9c1210dd99e169cdca29545cd56084e64)。本轮未向公开仓库推送。
