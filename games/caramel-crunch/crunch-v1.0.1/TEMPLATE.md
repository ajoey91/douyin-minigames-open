# Canvas 2D 移动工程生成与验收

从授权 CLI 的 template 创建工程。保留官方 SDK 加载顺序。以下为通用的入口结构，参考官方 Skill 的 assets/canvas2d-selftest/main.js 和 references/canvas2d.md。将 render 与 input 接入实际绘制及事件处理。若有异步资源，等首屏资源可用再启动首帧。

```js
const ready = dy.deferFeedReady();
let sent = false;
let pending = null, paused = false, last = null;
function resumeFrames() {
  if (!paused && pending === null) pending = requestAnimationFrame(frame);
}
function frame(ts) {
  pending = null;
  if (paused) return;
  last = ts;
  render();
  if (!sent) {
    sent = true;
    ready();
  }
  resumeFrames();
}
canvas.addEventListener("pointerdown", input);
dy.onLifecycleChange(a => {
  paused = a.type === "hide" || a.visible === false;
  if (pending !== null) cancelAnimationFrame(pending);
  pending = last = null;
  stopAudioAndClearInput();
  if (a.scene) applyScene(a.scene);
  resumeFrames();
});
```

上例为通用结构。将 stopAudioAndClearInput 和 applyScene 接到作品自己的音频、输入与场景管理。合并页面可见性与宿主状态，使用代次标识拦截取消后迟到的回调，具体实现见 mobile/main.js。

- 在模块顶层同步取得回调。首帧画面和点击处理均可用时通知一次。保留直接调用，避免对象别名或可选链影响静态识别。独立 HTML 的空回调仅在构建副本中生成。
- 官方 references/canvas2d/canvas2d-compat.md 和 canvas2d-badcases.md 的 C2D-01 指出 Web 策略会过滤 clip、isPointInPath、isPointInStroke。使用有界画布合成和坐标命中。不要用安卓样例通过代替 Web 验收。
- 复制 preflight.py 到工程根目录。运行 python3 preflight.py mobile，非零退出即暂停交付。脚本按上述源码格式匹配并做六个反例测试，可能受注释和格式影响，无法分析动态属性或控制流。
- 运行 python3 build.py 和 python3 test.py。验收静音推荐流、滑动不误入、首屏通知一次、场景往返、前后台暂停恢复、单一帧队列和静音。作品专属验收单独写入 QA.md。测试禁用浏览器的裁剪方法。
- 依 README 在授权环境检查、打包、预览双场景，真机复核首帧、缺失 API、音频及安全区。保存 CLI 版本、退出码与诊断。先核对同作品版本及替换规则，避免重复投稿。
