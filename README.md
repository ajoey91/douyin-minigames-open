# 猫爪撕撕乐 V3

[查看源码](games/cat-paw-rip/v3/) · [素材与许可](games/cat-paw-rip/v3/ASSETS.md) · [下载源码 ZIP](https://github.com/ajoey91/douyin-minigames-open/archive/refs/heads/main.zip)

轻点包装纸预览，进入详情后用小爪抓、大爪撕或扯整条。鱼干会撕开一大片纸，完成一局后可以重玩、换图或查看图鉴。

**这是需要自备两张图片的源码版。** 下载后先解压，按下表准备有使用权的图片。仓库归档不能直接用于平台上传。

## 本地构建

进入 `games/cat-paw-rip/v3/`。所有相对路径均从该目录起算。

| 需自行提供 | 格式 |
|---|---|
| `mobile/assets/cats.jpg` | 1536 × 1024 像素，3 列 × 2 行，从左到右排列六张 512 × 512 奖励图 |
| `mobile/assets/paw.png` | 440 × 630 像素，透明背景，爪尖朝上，腕部向下 |

运行 `python3 build.py`，再用支持 JavaScript 的浏览器打开生成的 `猫爪撕撕乐-手机试玩.html`。构建使用 Python 3 标准库，无需平台 SDK。公开版使用独立存档键 `catpaw.rip.v3`。

点包装纸检查静音反馈，从入口向上滑应保持预览状态。轻点“全屏试玩”，选择“扯整条”后纵向划过纸面，检查奖品、图鉴、“再撕一次”和“下一张”。

## 平台工程

备齐图片后，在有使用资格且已授权的环境中安装官方抖音小站 CLI，运行 `sh prepare.sh`。脚本按 CLI 1.3.1 的命令格式从本机官方模板复制 SDK，执行检查、打包及两场景预览。脚本不上传或发布。平台转换和真机表现需在目标环境验证。

## 文件清单

| 路径 | 内容 |
|---|---|
| `mobile/index.html`、`mobile/openplay.json` | 单画布入口、竖屏和详情配置 |
| `mobile/main.js` | 画面、撕纸、奖励、图鉴、声音与触控 |
| `mobile/scenes/feed.js`、`mobile/scenes/detail.js` | 预览单击和详情轨迹处理 |
| `mobile/assets/*.mp3` | 三段预制音效，详见 ASSETS.md |
| `build.py`、`prepare.sh` | 离线构建与平台准备 |
| `sfx.py` | 可选音效生成脚本，需 NumPy 和 FFmpeg，运行会覆盖三段音效 |
| `ASSETS.md`、`SHA256SUMS` | 素材说明与该目录其他交付文件的校验值 |

在项目目录执行 `sha256sum -c SHA256SUMS` 可核对下载内容。根目录的 [MIT 许可证](LICENSE) 仅覆盖本项目原创代码。音效、外部工具、SDK 和自行提供的素材不在该许可范围内。
