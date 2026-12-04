# Treasure Trove of Haibei

海贝的小作品柜，独立的 GitHub Pages 静态网站。目前收录海贝字体，页面提供在线试字、字号调整和 TTF / ZIP 下载。

## 目录与发布范围

- `index.html`：作品柜首页。
- `fonts/index.html`：海贝字体在线预览与下载。
- `assets/site.css`、`assets/site.js`：本地样式与交互，无第三方运行时依赖。
- `assets/fonts/`：唯一完整字体及加载所需资源。字体内部家族名为“海贝字体”；公开下载为 `HaibeiFont.ttf` 和 `HaibeiFont.zip`，ZIP 内字体同名。
- `.nojekyll`：可由 `main` 分支根目录直接发布。
- `prepare-fonts.py`：从已核验的源归档精确生成当前完整字体的公开资源，保持 TTF 与 ZIP 下载字节不变，更新平铺 manifest 与文件校验和。源归档不修改。

**仅将此目录的公开成品同步到对应仓库。** 不上传父级素材库、私人记忆、个人资料、参考图片工作档案或其他网站。所有本地资源采用相对路径，兼容 GitHub Pages 项目站子路径。

## 本地预览

在此目录运行：

```sh
python3 -m http.server 8766 --bind 127.0.0.1
```

访问 `http://127.0.0.1:8766/` 与 `http://127.0.0.1:8766/fonts/`。需通过 HTTP 预览，直接双击 HTML 会受到浏览器本地 JSON 读取限制。

## 字体资源

收录6500个汉字、20个中文标点，另含半角空格。试字区准确提示未收录字符，不将设备字体回退作为本字库覆盖。来源署名、制作记录和使用说明保留在下载 ZIP 与 `assets/fonts/FONT-NOTICE.txt` 中。

页面不展示制作说明或额外资料区。字体通过 `HaibeiFont.woff` 加载，覆盖查询通过 `coverage.json` 完成；manifest 采用单字体平铺结构。CSS/JS 引用使用 `?layout=clean` 缓存键，manifest 和覆盖数据以 `cache: no-cache` 读取。

## 后续收录

新增字体、小工具或其他作品时，先建立真实作品页面与资源，再加入首页和导航；不预先显示不可用入口。
