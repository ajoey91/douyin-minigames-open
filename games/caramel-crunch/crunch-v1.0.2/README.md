# 焦糖脆脆捏 1.0.2

下载 crunch.html，在浏览器中离线打开。推荐流轻点布丁试敲，竖滑留给宿主。点入口进入详情，依次敲碎焦糖、莓莓、抹茶三杯奶冻的 4、6、8 块糖壳。按住软布丁看它变扁，松手回弹。每杯捏三次就能过关，最后可再玩一轮。无倒计时、广告、付费、实物奖品或外链。进度仅保留在当前页面内。

## 1.0.2 更新

复用同一画布上的渐变对象。布丁和脆壳优先，背景、瓷盘、糖浆滴和按钮在最初几帧以中间色过渡，之后复用原色标。布局重建后重新填充缓存。逐帧预算与复验方式见 TEMPLATE.md、QA.md。

## 1.0.1 更新

隐藏和切页时取消待执行帧、清除未完成的按压并停止声音。恢复时重置帧时间并保持单个调度入口。关卡、碎壳数和已完成按压次数保持不变。通用规则见 TEMPLATE.md，作品回归步骤见 QA.md。

## 展示文案

**焦糖脆脆捏**

咔嚓！敲开金黄糖壳，按扁软软的奶冻。松开手，看它弹回来！三种口味等你来捏。

#抖音小站 #挑战 #解压 #游戏

两张封面为 cover-900x1600.jpg 和 cover-1080x1920.jpg。

## 文件与构建

crunch-source.zip 是开发源码包，不能直接上传。解压后在项目根目录执行以下命令。重建 HTML 使用 Python 3 标准库。封面和触控测试需要 Playwright 与 Chromium，可用 CHROME 环境变量指定浏览器。可选的 audio.py 用 FFmpeg 重做三段 MP3，重做后需重新构建。

```sh
sha256sum -c SHA256SUMS
python3 preflight.py
python3 build.py
python3 test.py
python3 cover.py
```

mobile 包含 index.html、openplay.json、main.js、scenes 下的推荐流和详情模块、assets 下的三段预制效果音。TEMPLATE.md 说明预检约束，QA.md 说明实测范围。使用已授权的官方 CLI 1.3.1 和全新的 ref 目录，逐步检查返回结果。

```sh
douyin-interact-bridge-cli template ref --name 焦糖脆脆捏 --json
cp ref/douyin-interact-bridge-sdk.js mobile/
douyin-interact-bridge-cli check mobile --json
douyin-interact-bridge-cli pack mobile --out crunch-mobile.zip --json
douyin-interact-bridge-cli preview crunch-mobile.zip --scene feed --selftest-browser auto --json
douyin-interact-bridge-cli preview crunch-mobile.zip --scene detail --selftest-browser auto --json
```

## 许可

游戏、图形、封面和音效由本项目在 AI 辅助下创作。通用布局、构建和测试代码沿用 Strawberry Beads contributors 的 MIT 模板。保留两项版权声明，详见 LICENSE。Canvas 几何与渐变绘制全部甜点，音效来自短促噪声和衰减波形，无音乐、外部素材或字体文件。平台 SDK 和开发工具不随项目分发。
