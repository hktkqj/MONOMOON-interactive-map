# MONOMOON 互动地图与书页图鉴

读者可以查看地图、照亮房间、查阅书页，并在确认后查看二级攻略。作者可以在本机编辑内容，再把已发布内容导出为静态站点。在仓库根目录使用 Python 3.9 或更高版本执行下列命令。本机编辑与原图导出只需 Python 标准库，默认的无损优化导出需要 Pillow。

## 许可与素材归属

项目原创代码与原创攻略文字采用 MIT 许可证。你可以复制、修改、分发这些内容并自行部署，分发时应保留版权和许可声明。[MIT 许可证](LICENSE)

游戏原有美术、图标、书页图像及游戏文字等素材的权利归各自权利人所有。[游戏素材权利说明](GAME_ASSETS.md)

## 在本机编辑标记和书页

地图与书页图鉴顶部的 🌐 菜单可选择「跟随浏览器」「简体中文」或「English」。选择后页面会重新载入，界面与攻略一同切换。浏览器会记住手动选择。「跟随浏览器」是默认设置，按浏览器偏好顺序匹配中文或英文；两者都未匹配时使用英文。

作者可分别填写中文与 English 栏位，预览显示当前语言。缺少译文的单个栏位会显示已有语言的内容。两种语言共用书页和标记引用，可以通过编辑器插入链接。

1. 执行 `python tools/guide_author.py`，打开终端显示的作者地址，默认是 `http://127.0.0.1:8765/interactive/index.html`。如果端口已占用，可以加 `--port 8766`。编辑期间保持终端运行。
2. 点击地图上的标记，或在「标记图层」中展开类别并选择标记。气泡默认显示一级提示。点击「编辑并发布」，将观察线索写入「一级提示」，把解法和步骤写入「二级攻略」。用「引用标记」「引用书页」或「插入图片」添加链接和插图。
3. 点击「预览」检查读者看到的效果，再点击「发布」。输入内容会暂存在当前浏览器，只有发布的内容才进入导出包。清空条目的全部字段并发布可撤下攻略。如果出现版本冲突，先复制改动，再刷新页面合并。
4. 要新增点位，在「标记图层」底部点击「新增自定义点位」，在房间内选点、命名并发布。要改名或移动，在该点位的气泡中点击「编辑点位」。移动后原链接仍有效。确认「删除点位」会一并删除该点位已发布的攻略，其他条目中指向它的引用需由作者更新。
5. 要编辑书页解析，进入「书页图鉴」，选中对应书页，点击「本页解析」→「编辑并发布」。
6. 在「攻略路径」点击「＋ 绘制路径」，依次点击房间内的起点、转折点和终点。每段至少两个点，「另起一段」可在同一路径中绘制不相连的折线。拖动、滚轮仍可平移和缩放。点「撤销」或按 Ctrl+Z 回退一步，按 Esc 取消。选好颜色后点「完成」，填写名称并发布。要续画或调整，点「编辑路径」，可从末尾撤销重画。再点「完成」可改名、保存或删除。未发布的路径不会暂存，刷新前请先发布。
7. 要删除整条路径，点击路径列表中该行的「删除」，核对名称后点「确认删除」。这会移除该路径的所有折线。只想暂时隐藏时，取消勾选路径名称左侧的复选框即可。
8. 绘制或编辑路径时，点击「节点评论」，再点地图上的编号。可用弹窗顶部的下拉框切换节点，分别填写中英文评论，每栏最多 2000 字。清空两栏可移除该节点的评论。点「应用评论」后，点「完成」并发布或保存修改，读者才能看到评论。要继续加点，再点一次「节点评论」退出评论模式。
   评论支持与标记攻略相同的引用、加粗、剧透遮罩和图片语法。用各语言输入框上方的「引用书页」或「引用标记」插入链接，点「预览」查看当前语言的效果。预览中的链接在新标签页打开，方便保留未保存的路线。

9. 在「地图视图 → 设置独立遮罩」点击「地图选房」。点击房间选中，再点一次取消。可缩放、平移，点「完成选房」或按 Esc 返回列表。也可直接填写原始房间坐标，每行一组，如 `23, 12`。核对后点击「发布设置」，再导出只读版。主世界 (0, 0) 到 (29, 19) 内的房间可单独遮盖，初始六间房除外。主世界外仅 (10, 37) 和 (16, 30) 支持独立遮罩。移除某行后，主世界内的房间重新跟随区域，主世界外的房间直接显示。清空列表并发布可取消全部独立遮罩。

「发布」会把标记、自定义点位、攻略路径、独立遮罩设置和书页解析写入本机的 `map_export/guides/published.js`。上传的图片保存在 `map_export/guides/images/`。将这些变更一起提交到 Git，即可保留版本历史。地图操作和图层说明见[地图使用指南](map_export/interactive/README.md)。

## 导出只读发行版

在作者页面的「标记图层」底部点击 **导出只读发行版（ZIP）**，可直接下载。命令行也支持导出，两种方式使用同一份资源清单。

**正式发行默认使用无损优化版（lossless）。** 作者页面、命令行和 GitHub Pages 均使用无损 WebP 压缩地图瓦片和攻略插图。原始素材、书页和图标保持不变。本机首次导出前运行 `python -m pip install -U Pillow`。如果缺少 WebP 编码器，默认导出会提示安装并停止。首次导出需要几分钟，后续导出会复用 `output/site-image-cache/` 中的图片。缓存不进入发行包。

| 命令 | 输出 |
| --- | --- |
| `python tools/export_site.py` | 生成或重建根目录下的 `dist/`，适用于托管或预览 |
| `python tools/export_site.py --zip` | 生成或更新 `monomoon-site.zip`，解压后即可打开 `index.html` |
| `python tools/export_site.py --zip --images lossless` | 显式指定默认的无损优化版 |
| `python tools/export_site.py --zip --images auto` | 尝试无损优化，缺少 WebP 编码器时自动保留 PNG |
| `python tools/export_site.py --zip --images compact` | 轻量版。总览和中等缩放瓦片用高质量 AVIF（4:4:4），原生分辨率瓦片和攻略插图保持无损。读者浏览器需支持 AVIF |
| `python tools/export_site.py --zip --images png` | 保留原始 PNG，适合排查图片问题 |
| `python -m http.server 8000 --bind 127.0.0.1 --directory dist` | 在 `http://127.0.0.1:8000/` 预览刚导出的版本 |

以上图片模式均可去掉 `--zip` 生成 `dist/`。转换后若单张图片变大，会保留该图的 PNG。部署优化版时请将 `guides/assets.js` 与对应图片一起更新。

发行目录包含地图瓦片、标记、书页图像以及已发布攻略引用的本地图片。页面通过相对路径加载这些资源，支持域名根目录和仓库子路径。将 `dist/` 专用于构建产物，编辑源文件请使用 `map_export/`。普通读者访问静态站点即可，服务器只需提供静态文件。

## 贡献标记和攻略

**直接投稿**。登录 GitHub，填写标记名称和房间坐标，或提供书页编号。将一级提示与完整解法分开写，维护者可以据此将内容补入地图。[提交标记攻略](https://github.com/hktkqj/MONOMOON/issues/new?template=marker-guide.md)

**提交可预览的修改**。先 Fork 仓库，将自己的副本克隆到本机并创建贡献分支。把下面的 `YOUR-ACCOUNT` 换成你的 GitHub 用户名。

```powershell
git clone https://github.com/YOUR-ACCOUNT/MONOMOON.git
cd MONOMOON
git switch -c guide-update
python tools/guide_author.py
```

按上方编辑步骤保存并预览。完成后按 Ctrl+C 停止作者服务，执行以下命令，将攻略及新增图片一起推送到自己的 Fork。

```powershell
git add map_export/guides
git diff --cached --stat
git commit -m "补充地图标记攻略"
git push -u origin guide-update
```

在 GitHub 打开 Pull Request，目标选择 `hktkqj/MONOMOON` 的 `main`，在说明里写明标记名称、位置和修改内容。合并后，攻略会随下一次站点部署发布。

## 自托管

克隆仓库后执行 `python tools/export_site.py`，把生成的 `dist/` **里面的内容**复制到静态服务器的网站目录，让 `index.html` 位于访问入口。地图也支持部署在子目录，例如 `/monomoon/`。需要自行维护内容时，可 Fork 仓库，在本机编辑后重新构建和部署。使用 GitHub Pages 或 Cloudflare Pages 的步骤如下。

## 发布到 GitHub Pages

1. 在 GitHub 仓库的 **Settings → Pages → Build and deployment** 中，将 **Source** 设为 **GitHub Actions**。
2. 推送到 `main` 会触发仓库自带的工作流。如果首次推送时尚未启用 Pages，进入 **Actions → Publish read-only map → Run workflow**，选择 `main` 手动运行一次。
3. 工作流构建并上传 `dist/`。部署成功后，从运行记录的 `github-pages` 环境打开站点。项目站通常位于 `https://OWNER.github.io/REPOSITORY/`。

## 发布到 Cloudflare Pages

在 Cloudflare 的 **Workers & Pages** 中创建 **Pages** 项目。可选择以下一种方式。

- **连接 Git 仓库**。选择源仓库，生产分支填 `main`，框架预设选 `None`，根目录保留仓库根目录，构建命令填 `python3 -m pip install Pillow && python3 tools/export_site.py --images lossless`，构建输出目录填 `dist`。保存并部署。之后推送到生产分支会触发更新。
- **直接上传**。选择 Pages 的 **Direct Upload**，上传导出的 ZIP 或解压后的站点文件夹。上传根层应直接包含 `index.html`、`interactive/`、`book_pages/` 和 `guides/`。每次更新时，在同一项目新建部署并上传最新发行版。

如果只使用 Cloudflare，可以在 GitHub 仓库的 Actions 中禁用 **Publish read-only map** 工作流。首次上线后，打开首页，点一个有攻略的标记，再从地图进入书页图鉴，检查链接和图片是否正常。
