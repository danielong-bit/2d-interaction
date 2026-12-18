# 明灯传 · 极乐之梦

第一人称中式民俗恐怖叙事解谜。林小盏抱着玄猫，在末班车停下的雨夜抵达灵佛镇。镇上表层自由探索，深入宅院、机关和仪式需要线索。五幕共 34 个场景节点，包括 15 处可环视场景和 19 处固定视角，设有十则《灵佛烟火志》、三件支线法器、三道血封和三个结局。

## 进入游戏

完整解压后，用桌面浏览器打开 `public/ghost-bridge/index.html`。另发的离线游玩包直接打开根目录的 `index.html`。不需要安装依赖、登录、联网或填写密钥。操作和存档说明见《开始前请读.txt》。

可从入镇牌坊按 W 到十字路口，再按 A 到纸扎铺门外。向门内三尊竹骨纸人放大，或点门槛旁的雾圈查看脚印。按 W 进前堂，A 到前柜，D 回前堂，S 回店外。重新朝店内看，纸人已经换位。未找到的路线与调查点可由右下角的场景索引操作。

## 工程结构

- `public/ghost-bridge/` 是独立游戏，脚本、美术和声音均为相对路径。
- `src/` 是 Vite 入口，加载同一份游戏。构建后可从 `dist/` 根目录启动预览。
- `source-art/` 有两张高细节源图、两张原图裁切参照与 4608、8192 宽的合成参考图。完整合成图不会进入游玩包。
- `tools/compose-shop-detail.py` 用 Pillow 生成合成图和带透明边缘的局部图块。运行时由 `panorama.js` 在原全景坐标上叠加，点击区域和纸人位置与画面使用同一套投影。
- `tests/` 有 Node 测试与三份独立的浏览器验收脚本。实际测试范围见《验收记录.md》。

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

## 版本

本版以交接包 `Lingfo-Chat-Handoff.zip` 的未发布改动为工作源。参照的公开基线为 [danielong-bit/2d-interaction 的 main 提交 b6c5e61](https://github.com/danielong-bit/2d-interaction/commit/b6c5e61895800f6632ff9cf27667312effbd5b40)。`HANDOFF.zh-CN.md` 是上次暂停时的原始记录。本次未公开发布。
