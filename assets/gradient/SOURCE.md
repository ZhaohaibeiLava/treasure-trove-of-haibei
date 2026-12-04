# 渐变色组件来源

本组件于2026-12-04从用户原有 TOKEN Colour Studio 提取，供 Treasure Trove of Haibei 的通用调色板与物件配色预览复用。

- 原页面：[TOKEN Colour Studio](https://tokenfashion-preview.zhaohaibei-lava.workers.dev/dress/custom/)。
- 原项目：`TOKEN_FASHION / tokenfashion-website`。
- 原界面模块：`dress-custom.html`、`assets/js/dress-studio.js`、`assets/css/dress-studio.css`；本目录未复制原控制器、样式、商店功能或私有文件。
- `data.js` 导出 `window.HAIBEI_GRADIENT_DATA`，保留原 `catalog/dress-palettes.json` 的完整数据；不包含裙装模型参数。
- 数据版本：5；单色170、色系7、风格8、手动渐变44、推荐渐变26。
- `core.js` 导出 `window.HaibeiGradientCore`，保留原有纯色彩、排序、推荐与蒙版上色逻辑，增加 `cssGradient(value, angle = 90)`。CSS明确使用sRGB插值，与 `gradientAt()` 的RGB通道插值一致；三色中点限定25%—75%。无效配色返回 `null`。

## 色值与灵感来源

所有原HEX、名称、来源ID和估算标记原样保留，具体来源见 `data.js` 的 `sources` 与每条记录的 `sourceIds`。来源包括用户提供的色卡、TOKEN自配色、中国色、Shutterstock复古色板、Color Hunt粉彩，以及《只此青绿》服装配色笔记。颜色分组、英文译名和渐变组合沿用原项目的编辑整理，不表述为固定色彩标准。3个图片估算色继续保留 `estimated` 标记，展示时应标“≈”。星座、MBTI及五行仅作配色灵感；其原来源及推荐规则一并保留。

## 原裙装预览资源

`model.jpg` 和 `model-mask.png` 与原资源逐字节相同。两图均为1024×1535；mask使用alpha通道；纵向渐变范围为 `gradientY: [238, 1465]`，随缩放同比换算。`paint()`保留衣褶明暗和蒙版外原像素。这是配色效果示意，不能视为实际染色、材质或版型结果。以后替换物件需独立提供对应底图、蒙版与渐变坐标。

按用户要求，连衣裙预览与PNG导出均从原图 `y=240` 开始，裁去脸部，保留领口和完整裙摆。底图和蒙版使用相同的 `[0,240,1024,1295]` 源窗口；预览为512×648，PNG为1024×1295。裁后渐变范围为 `[-2,1225]`，按实际目标高度缩放，保留略负的起点以维持原来的配色位置。源资源原样保留。

左下角的 `P07 / ORBIT` 已按用户要求从预览与导出中移除。使用内置 imagegen 修补该背景后，仅提取210×44的局部PNG `dress-label-retouch.png`（13177字节），按原背景边界匹配颜色并作6像素边缘羽化；在原图坐标 `[32,1456,210,44]` 覆盖底图，再使用原蒙版上色。生成整图不作为模型使用，裙子、人物、其余背景和原蒙版继续来自原资源。补丁SHA-256：`b60bd1db44662e9ea9da8b00100e4c22467ccc77ac49c63fed65e0e9374c456c`。

## 本站包袋预览

`bag-model.webp` 逐字节复用原作品库公开的 `assets/images/foldover-buckle-bag-900.webp`：象牙白绗缝翻盖包的既有概念渲染，900×1125，不表述为已验证实物照片。`bag-mask.svg` 是为本站另画的皮革覆盖路径，金属扣框、链节和吊饰单独留空。上色继续保留底图的绗缝明暗；渐变范围独立设为 `[170,970]`，不复用裙装坐标。

包袋和连衣裙预览均从本站相对路径加载，不访问或跳转原商店。颜色、中间位置和预览模式在同一调色台内切换；两个模型各自缓存，防止异步加载乱序时串图。包袋PNG导出为900×1125，连衣裙去脸后为1024×1295。

包袋底图SHA-256：`dc1f8083708e15a21c8474f3d1806accdb197bfc550214cf10b1ec6225137c3e`。

包袋蒙版SHA-256：`9dde80bc19275efa7200151c2fbf87822cf892e41a98a034f724c6eeb26e993d`。

## 原文件SHA-256

| 原模块／资源 | SHA-256 |
| --- | --- |
| `catalog/dress-palettes.json` | `4f113b4b4513405be07403907067c199d8b4e5739cc0a31f540f7fec96b12ba9` |
| `assets/js/dress-studio-core.js` | `b42fecee4aa941b1a06ae2e7aab524cd1bfe68bf5c9cc9026588ecc9e5a2c28e` |
| `assets/images/dress/colors/warm-ivory.jpg` | `104d7b458b052a42aa0e8c9f328b4e33a2ccfe6db65d7f869109b8099faa1354` |
| `assets/images/dress/studio/warm-ivory-mask.png` | `71a539f36a859b93152310b7f7db5ec4a68d70b9ac970ec1fc4684e9cde7fd8e` |

## 本目录输出SHA-256

| 文件 | 字节 | SHA-256 |
| --- | --- | --- |
| `data.js` | 103804 | `c89d6eff18c1683cbd6a93f1d4856f26aad560d55316165cbbc619b9b34f7dfb` |
| `core.js` | 8089 | `316a4a5ad7fce4a49475483b916c339861726c88b5e94bb6faaa23dc39e9b8ee` |
| `model.jpg` | 275463 | `104d7b458b052a42aa0e8c9f328b4e33a2ccfe6db65d7f869109b8099faa1354` |
| `model-mask.png` | 19984 | `71a539f36a859b93152310b7f7db5ec4a68d70b9ac970ec1fc4684e9cde7fd8e` |
