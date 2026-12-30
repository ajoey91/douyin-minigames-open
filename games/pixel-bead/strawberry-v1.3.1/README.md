# 草莓拼豆屋 · Strawberry Beads 1.3.1

本版修订首屏通知和揭膜绘制。构建前自动运行 preflight.py，模板与验收步骤见 TEMPLATE.md。
下载 **strawberry.html**，用手机浏览器离线打开。点“开始拼豆”，或轻点彩格先试拼再点“继续拼豆”。亲手点亮的豆子会带入详情，自动演示不计进度。

- 默认「拼豆」每次按下只放一颗。顶部切换「滑豆」后才会沿途连放。绿色按钮表示当前模式。相同位置不会重复计数。也可点底部的莓红、叶绿、浅粉、奶黄或可可豆，沿高亮格子放同色豆。点“自动”取消选色。单色放完后，下一笔恢复自动配色。
- 拼满本关，点“开始熨烫”。在豆板上向上滑动揭膜，也可点“揭开薄膜”。上拉后退回起点会取消揭膜。点“重玩本关”或“下一关”。六关依次为甜心草莓、小蘑菇、粉耳兔、花蝴蝶、向日葵和橘子猫，最后一关可从头再拼。
- 标题、豆板与成品沿屏幕中线摆正。绘制和触点共用坐标，按界面各区域避开宿主控件。

没有倒计时、付费、广告或实物奖励。画面提示覆盖所有步骤，关掉声音也能完成。

## 1.2 的画面改动

- 桌布用固定随机种子的细纹和交织纱线，叠加轻微的窗光明暗。主光统一从左上照向右下。
- 圆豆按环形轮廓和孔壁计算表面法线、漫反射与高光，用孔内暗部和下方的柔影表现深度。熨平后改用带倒角的方形轮廓，增加粗糙度，减弱高光。
- 熨烫滚筒带有窄条金属反光。揭膜时曲线、投影与反光跟随手指。成品增加白色贴纸边、投影和柔和扫光。
- 画面由 Canvas 2D 绘制。材质在首次使用时生成并缓存，桌布、托盘和贴纸底层也复用缓存。没有引入三维引擎、外部贴图、音乐或远程资源。

## 展示文案

- 标题　草莓拼豆屋
- 简介　指尖滑过，彩豆咔哒落下。从草莓拼到橘子猫，挑战六种图案，熨平、揭膜，看看它的甜甜笑脸！
- 标签　#拼豆 #草莓 #解压小游戏 #像素画 #抖音小站
- 原创封面　cover-1080x1920.jpg 和 cover-900x1600.jpg，均为 9:16。上屏前确认平台裁切与内容声明。

## 文件与构建

下载 strawberry-source.zip 后完整解压，在解压出的目录执行下列操作。该归档是可编辑源码，不能直接作为抖音上传包。

| 文件 | 用途 |
| --- | --- |
| mobile/main.js | 15 × 15 像素图样、豆板、画布、热区、进度与场景管理 |
| mobile/scenes/feed.js、detail.js | 推荐流轻点反馈与详情手势插值 |
| mobile/index.html、openplay.json | 平台工程入口和方向、详情分包配置 |
| mobile/assets/*.mp3 | 三段本地预制效果音 |
| build.py | 运行 python3 build.py 重建单文件 HTML，仅需标准库 |
| audio.py | 可选，运行 python3 audio.py 用 FFmpeg 重做音效，然后重新构建 HTML |
| cover.py、test.py | Python Playwright 与 Chromium。先构建 HTML，再运行 python3 cover.py 或 python3 test.py。可用 CHROME 环境变量指定浏览器路径 |
| QA.md、LICENSE、SHA256SUMS | 测试范围、授权与完整性清单 |

执行 `sha256sum -c SHA256SUMS` 验证归档内容。独立试玩版仅在浏览器本地记录关卡、模式、豆子位置、完成状态和偏好。小站版进度保留在当前实例内，返回推荐流再进入可继续，冷启动重置。小站声音由原生框架控制，独立版有声音开关。设备不支持振动时仍可操作。

## 小站本地准备

使用已获授权的官方抖音小站 CLI 环境，按 1.3.1 的命令格式在工程根目录运行。ref 应为新的空目录，官方 SDK 仅在本地准备。

```sh
douyin-interact-bridge-cli version --json
douyin-interact-bridge-cli template ref --name 草莓拼豆屋 --json
cp ref/douyin-interact-bridge-sdk.js mobile/
douyin-interact-bridge-cli check mobile --json
douyin-interact-bridge-cli pack mobile --out strawberry-mobile.zip --json
douyin-interact-bridge-cli preview strawberry-mobile.zip --scene feed --selftest-browser auto --json
douyin-interact-bridge-cli preview strawberry-mobile.zip --scene detail --selftest-browser auto --json
```

逐条检查结果，失败则先修复。检查可见区、完整触控、声音与真机性能后再安排平台操作。

## 来源与许可

本作品在 AI 辅助下原创。图样逐格定义，圆豆、方豆、格纹、花朵、滚筒、薄膜和两幅封面均为项目代码绘制。仅使用设备通用 sans-serif 字体，不附字体文件。音效由固定种子噪声和短暂波形生成，未使用录音、音乐或外部素材。项目原创代码、图样、封面、文档与三段音效均按本目录 MIT 许可证提供。外部开发工具及平台 SDK 不随包分发，各自适用原许可。
