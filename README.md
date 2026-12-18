# 明灯传 · 极乐之梦

第一人称中式民俗恐怖叙事解谜。林小盏抱着玄猫，在末班车停下的雨夜抵达灵佛镇。镇上表层自由探索，深入宅院、机关和仪式需要线索。五幕共 34 个场景节点，包括 15 处可环视场景和 19 处固定视角，设有十则《灵佛烟火志》、三件支线法器、三道血封和三个结局。

## 进入游戏

完整解压后，用桌面浏览器打开 `public/ghost-bridge/index.html`。另发的离线游玩包直接打开根目录的 `index.html`。不需要安装依赖、登录、联网或填写密钥。操作和存档说明见《开始前请读.txt》。

在牌坊看到 W 亮起后，按 W 到十字路口。按一下鼠标中键后向左看，或按住右键拖动画面。A 亮起后按 A 去纸扎铺，滚轮放大看看竹骨纸人。固定场景不转头。找不到路时，场景索引会帮你对准字签，再点一下或按亮起的键即可前往。点林小盏头像可翻手记。民國廿三年秋舆图使用石印皴法、墨绘河道、旧印与干血暗批；先开 V 灵视再按 M，会显出新的墨色。地图只记路，不传送。

## 本轮改动

- 基于雨夜行囊版继续制作。手部与随身实物是二维透明美术，非三维网格。手持、快捷位和背包由 `held-view.js` 按同一份美术裁切表取图。持物按各自的灯环、绳结或握把对准女主的手，油灯及吊挂物保持竖直。四张手部参考分别用于提灯和壶把、捏细绳、包握长柄、握瓶颈。右手从右下方入画，指尖朝内接触道具，提灯保持垂直。手和道具整组以近镜头比例呈现，窄屏单独保留快捷栏空间，放大场景时不放大道具。手、袖口和道具跟随镜头方向的环境色与明暗，油灯火光保持发亮，指节附近有局部暖反光。新原图为 `source-art/` 下的 gear.png、supplies.png 与 relics.png。背包按真实物件、任务物件与已用记录三类显示。
- 中键申请原生鼠标锁，准星固定在全景中心，鼠标位移平滑转向；再次中键、Esc、打开面板或切场会解锁。拒绝锁定的嵌入环境仍可右键拖动；固定视角不会锁定鼠标。
- F9 在游戏内切换独立内存存档。首次进入复制正式剧情状态和图鉴，在测试中补物、重开或跳转均只影响副本。退出或刷新即丢弃测试内容。返回正式进度时重新显示当前场景。
- 非室内全景之间的通行在切场前有约半秒的步伐推进，接着落步。环境音开启时合成两下脚步。桌面、抽屉等固定近景、室内切换及调查没有这段动画。跟随系统减少动态效果设置。
- 檐雨八音盒是可跳过的独立支线。调查牌坊、打开行囊的任务物件层，按刻字破解后去十字路口调查寄存柜。八音盒、柜中信等线索写入手记，额外调查不参与十则烟火志或三结局判定。
- `game-ui.js` 的 `canTravel` 同时控制可行字签亮效和通行。读取当前房间、解锁条件、最近绘制的视角、可见边界和五点命中结果。键盘与点击都要求该字签已经亮起。固定场景优先保留调查点，空间不足时路标移至边缘或用细线连向原位。
- 保留主线、图鉴和存档结构。前一版与这一版继续使用 `lingfo-full-campaign-v1`、`lingfo-full-codex-v1`。旧版的首次进入提示与新的右键引导分开记录。

## 工程结构

- `public/ghost-bridge/` 是独立游戏，脚本、美术和声音均为相对路径。
- `src/` 是 Vite 入口，加载同一份游戏。构建后可从 `dist/` 根目录启动预览。
- `source-art/` 有两张高细节源图、两张原图裁切参照与 4608、8192 宽的合成参考图。完整合成图不会进入游玩包。
- `tools/compose-shop-detail.py` 用 Pillow 生成合成图和带透明边缘的局部图块。运行时由 `panorama.js` 在原全景坐标上叠加，点击区域和纸人位置与画面使用同一套投影。
- `tests/` 有 Node 逻辑测试、行囊和路线专项浏览器脚本，以及此前的完整剧情回归脚本。

## 构建和测试

在解压后的源码根目录使用 Node.js 24 和 npm。先运行 `npm ci`，再运行 `npm run dev` 开发或 `npm run build` 构建。执行 `npm run preview` 后可打开终端显示的预览地址。运行 `npm run lint` 和 `npm test` 校验类型与游戏逻辑。

浏览器回归需要额外安装 Playwright。下面的命令仅用于开发验收。

```sh
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

若已有 Chromium，可以设置环境变量 `CHROMIUM_PATH` 指向可执行文件。浏览器验收使用全新隔离上下文。`node tests/browser-ledger.cjs` 专项查验本轮交互，设置 `DIRECT` 后可在断网文件入口重跑。用 `node tests/browser-campaign.cjs true7` 可单独重跑七则记事路线。其他路线为 `true`、`true10`、`normal`、`bad`。设置 `SHOTS` 为输出目录时会记录本地测试图。

如需重新合成纸扎铺图块，在已安装 Pillow 的 Python 环境执行以下命令。

```sh
python tools/compose-shop-detail.py source-art/shop-gate-wide.png source-art/shop-gate-effigies.png
```

打包前执行 `npm run build`，再执行 `python tools/package-game.py`。生成的两个 ZIP 放在 `release/`。将游玩包完整解压后，用 `node tests/browser-offline.cjs 解压目录/index.html` 验证本地离线启动与重载。

额外验收可运行 `node tests/browser-routes.cjs`，它用独立测试页逐个检查所有出口的布局。用 `DIRECT=解压目录/index.html node tests/browser-smoke.cjs desktop` 在断网的文件入口重跑桌面操作。省略 DIRECT 会自动启动 Vite 预览，测试 iframe 内的相同操作。

## 版本

基线是 [danielong-bit/2d-interaction 的提交 69d15c6](https://github.com/danielong-bit/2d-interaction/commit/69d15c6ed70cd7d29f9f471dab47e737dc75e65d)。本轮发布保留通过专项验收的玩法与界面，未纳入新版原生指针锁。
