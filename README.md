# 明灯传·极乐之梦｜鬼桥环景试玩

独立的 2D 第一人称中式民俗恐怖样本，沿用《明灯传》的灵佛镇、鬼桥、迎亲帖、往生纸扎铺与灵视。原有 Three.js 项目及其存档不受影响。

从十字路口可以先去纸扎铺，也可以直接从桥头到桥心、对岸和乱葬岗外。整条行走路线不需要解谜才开放；迎亲帖仍在桥头，可与纸扎铺的线索互证。当前版本止于乱葬岗外，不包含完整五幕。

- 手机点路线或场景热点移动；在桥心拖动画面可向左右连续转满一周。电脑也可用左右方向键；点角度读数回到朝向对岸的视点。
- 手记和灵视可随时打开。已有二维试玩存档会继续读取，三维版存档不共用。
- 桥心使用一张环绕图，通过 Canvas 2D 作透视显示，不是实时建模。其他地点仍是独立画面。所有场景素材为本样本制作，未使用参考游戏的原素材。

## 在 Google AI Studio 预览

将此 GitHub 仓库的 `main` 导入 AI Studio 的 Build 工作区；如果工作区已打开旧版本，先通过 GitHub 同步获取最新提交，再打开 **Preview（预览）**。根页面会直接显示鬼桥试玩，不需要在地址栏手动输入 `/dist`，也不需要 Gemini 密钥、后端或额外部署。

## 本地运行与部署

```sh
npm install
npm run dev
```

打开终端里的 Vite 地址即可。`npm run build` 生成可部署的 `dist/`；`npm run preview` 可先查看生产构建。游戏的源码与素材始终保存在 `public/ghost-bridge/`，不会被 Vite 构建或 `npm run clean` 删除。部署在子路径时也可设置 Vite 的 `base`。

如只想离线游玩，可直接打开 `public/ghost-bridge/index.html`，无需 npm。如果浏览器限制 `file://` 存档，运行 `python -m http.server 8080 --directory public/ghost-bridge` 后访问 `http://localhost:8080`。游戏继续使用原有的二维试玩存档键；同源下从旧入口迁移仍可读取，换网站或浏览器不会自动同步旧档。

## 验证

运行 `npm run lint`、`npm run build` 和 `node --test tests/*.test.cjs`。测试覆盖行走、谜题、存档迁移及环景边界。
