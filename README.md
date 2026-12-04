# Treasure Trove of Haibei

海贝的小作品柜，独立的 GitHub Pages 静态网站。目前收录海贝字体与渐变色调色板，提供在线试字、字体下载，以及可编辑、预览和导出的渐变配色。

## 目录与发布范围

- `index.html`：作品柜首页。
- `fonts/index.html`：海贝字体在线预览与下载。
- `gradients/index.html`：渐变色调色板、色库、搭配看板与应用预览。
- `assets/site.css`、`assets/site.js`：本地样式与交互，无第三方运行时依赖。
- `assets/fonts/`：唯一完整字体及加载所需资源。字体内部家族名为“海贝字体”；公开下载为 `HaibeiFont.ttf` 和 `HaibeiFont.zip`，ZIP 内字体同名。
- `assets/gradient/`：从原色彩工作室复用的色彩数据、独立调色逻辑、样式与站内物件预览资源；来源记录见该目录的 `SOURCE.md`。
- `.nojekyll`：可由 `main` 分支根目录直接发布。
- `prepare-fonts.py`：从已核验的源归档精确生成当前完整字体的公开资源，保持 TTF 与 ZIP 下载字节不变，更新平铺 manifest 与文件校验和。源归档不修改。

**仅将此目录的公开成品同步到对应仓库。** 不上传父级素材库、私人记忆、个人资料、参考图片工作档案或其他网站。所有本地资源采用相对路径，兼容 GitHub Pages 项目站子路径。

现站通过 GitHub Pages 发布，沿用已有仓库与网址；本次新增组件直接更新此站，不另建 Sites 项目。

## 本地预览

在此目录运行：

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

访问 `http://127.0.0.1:8766/`、`http://127.0.0.1:8766/fonts/` 与 `http://127.0.0.1:8766/gradients/`。需通过 HTTP 预览，直接双击 HTML 会受到浏览器本地 JSON 读取限制。

## 字体资源

收录6500个汉字、20个中文标点，另含半角空格。试字区对字库外字符保持真实提示；英文、数字与常见英文标点按全站规则使用Times New Roman，不报作海贝字体缺字。来源署名、制作记录和使用说明保留在下载 ZIP 与 `assets/fonts/FONT-NOTICE.txt` 中。

页面不展示制作说明或额外资料区。字体通过 `HaibeiFont.woff` 加载，覆盖查询通过 `coverage.json` 完成；manifest 采用单字体平铺结构。共享CSS与渐变数据、核心逻辑使用 `?collection=colours` 缓存键，渐变页面样式与控制器使用 `?preview=objects`，字体交互JS继续使用 `?typography=unified`；manifest 和覆盖数据以 `cache: no-cache` 读取。

## 本项目网页排版

按用户本项目选择，全站中文使用海贝字体，英文与数字使用 Times New Roman。标题、正文、导航、按钮与输入控件均继承同一字体栈；明确的纯英文内容使用 `lang="en"` 标记。海贝字体由唯一的 CSS `@font-face` 声明式加载，Unicode 范围限定汉字与中文标点，排除 ASCII、拉丁字母及数字；设备无需预先安装。未收录汉字继续按字体真实覆盖回退，不伪造为海贝字体。

各页预加载同一个本地 WOFF，JavaScript 仅等待声明式字体加载，不重复注册字体。此项选择仅用于 Treasure Trove of Haibei，不改变其他站点或字体下载文件。

## 渐变色调色板

配色数据复用自原 TOKEN 色彩工作室的 `catalog/dress-palettes.json`，保留170个单色、7个色系、8种风格和44套手动渐变搭配，以及原有的色值来源、图片取样估算标记与灵感推荐规则。原项目与素材保持原样，不随本站修改。当前页面的预览与调色均留在本站，页面及无脚本提示不提供跳转 TOKEN 的入口。

调色逻辑与物件分开：两色／三色选择、自定义 HEX、反转、中间色位置与方向可用于独立色卡；预览栏可在色卡、包袋与连衣裙间切换，同一组配色继续用于所选物件。连衣裙模式复用原底图、透明蒙版和纵向渐变坐标，保留照片的明暗。包袋采用900×1125的象牙白绗缝翻盖包概念渲染，另画SVG皮革蒙版，保留金属件，渐变范围为 `[170,970]`；详细来源记录在 `assets/gradient/SOURCE.md`。之后适配新物件时，应单独配置对应模型与渐变范围，不将裙装参数直接套用到其他物件。

可下载预览 PNG、复制渐变 CSS，或复制配色链接。链接只保存实际设计所需的颜色、中间位置、角度与预览模式；星座、MBTI、五行等灵感回答仅保存在本页内存，不写入链接、本地存储或网络请求。推荐是可继续编辑的配色灵感。

## 后续收录

新增字体、小工具或其他作品时，先建立真实作品页面与资源，再加入首页和导航；不预先显示不可用入口。

## 网站地图与规范网址

网站地图为 `https://zhaohaibeilava.github.io/treasure-trove-of-haibei/sitemap.xml`，只列出当前公开的首页、海贝字体页与渐变色调色板页。各页的自指 canonical 与网站地图保持同样的 HTTPS 域名、项目子路径及结尾斜杠，不另列 `index.html`、下载文件或查询参数网址。

新增实际公开的作品页面后，将其规范网址加入 `sitemap.xml` 并添加对应自指 canonical。`lastmod` 只在页面内容真实更新时填写实际日期，不随无关发布改动，不添加推测的 `priority` 或 `changefreq`。

此站是 GitHub Pages 项目子目录站。项目内的 `robots.txt` 不具有域名根目录的爬虫控制作用，因此不创建该文件，也不改用户的 GitHub 根站。Google Search Console 验证仅使用 Google 实际提供的验证信息；验证及提交结果需在平台确认后记录，不预先声称成功。

## Google 网站验证

首页 `<head>` 中的 `google-site-verification` 标签用于本项目的 Search Console 所有权验证。后续调整页面时继续保留；不要在清理可见页面内容时删除。验证与索引提交结果记录在本地发布档案中，不把 Google 账号资料写入公开网站。
