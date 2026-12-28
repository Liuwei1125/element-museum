# 13.3.5 验收记录 / Validation report

**本地自动化验收通过。尚无外部访客试用数据。** 官网反馈表中的 Au 成功记录由测试脚本生成，仅用于验证 JSON 下载。

**Local browser checks passed. No external visitor data has been collected.** The test generated an Au success record solely to check the feedback form’s JSON download.

## 首次打开 / First visit

| 页面 / Page | 视口 / Viewport | 内容字节 / Encoded bytes | 横向溢出 / Horizontal overflow |
| --- | --- | ---: | ---: |
| 官网英文 / English homepage | 1440 × 960 | 1,359,161 | 0 px |
| 官网中文 / Chinese homepage | 390 × 844 | 1,354,858 | 0 px |
| 官网中文 / Chinese homepage | 320 × 844 | 1,354,858 | 0 px |
| 主馆铋晶 / Bismuth gallery | 1440 × 920 | 2,419,910 | 未测 / Unmeasured |

数据取本地预览中 HTML 与已加载资源的 `encodedBodySize` 之和。官网在主图解码后采样，未预载视频或主馆资源。主馆首次打开未请求音视频、逐帧档案或素材清单。

Figures sum the document and resource `encodedBodySize` values in local preview. At hero image decode, the homepage had requested no video or museum assets. The gallery deferred audio, video, frame studies and the media manifest.

## 已验证 / What passed

- 官网搜索覆盖 118 项，输入 `118` 找到 Og。1440 和 390 像素视口还验证了搜索“金”、进入 Au、切换浅色主题、返回官网和宣传片的 7 条字幕。铁片析铜、镁带燃烧、钾遇水三个直达链接均能以半速启动模拟。
- 主馆五组测试通过。在线和断网单文件都能启动钾实验混音、读取 448 × 252 的对照片段并进入逐帧复核。离线 HTML 为 61,217,848 字节，未发出网络请求。119 组混音的峰值均有效且非静音。
- 禁用 WebGL 后仍可浏览静态展图。Ar、Ru、Tb、Ir 可看测量曲线，不提供馆内实拍。模拟断网时核对了页面重载、声音重试按钮及影片不可用提示。

- Search listed 118 elements and matched `118` to Og. At widths of 1440 and 390 px, the test also opened Au from “金”, switched to light mode, returned home and loaded seven caption cues. Direct links to copper on iron, burning magnesium and potassium in water started the simulations at half speed.
- All five museum scenarios passed. Both web and offline editions started the potassium mix, decoded the 448 × 252 comparison clip and opened frame study. The 61,217,848-byte standalone file made zero network requests. All 119 mixes had finite, non-silent peaks.
- With WebGL disabled, still images remained available. Ar, Ru, Tb and Ir showed measurements without embedded footage. Simulated request failures exercised reload, audio retry controls and the missing-video notice.

## 待现场试用 / Field tasks still open

请首次访客用自己的手机独立完成以下任务。记录设备、浏览器、是否需要提示和首次卡住的位置。现有触屏测试采用浏览器模拟，输出静音。真机手势、弱网等待时间、扬声器听感及访客能否辨别模拟与实拍仍需现场确认。

Ask first-time visitors to try these tasks unaided on their own phones. Record the device, browser, prompts needed and first point of confusion. The tests used emulated touch and muted output. Real gestures, slow connections, speaker quality and recognition of simulation versus footage remain open.

1. 找到铋晶，转动后调整光照，说出同一条棱的颜色变化。 / Find bismuth, rotate it and adjust the light. Describe the color change along one edge.
2. 在模拟中把铁片浸到一半再提起，指出原先的液面。 / Dip the virtual iron strip halfway, lift it and point to the previous waterline.
3. 打开实拍对照，指出哪一侧是模拟，找到原片来源。 / Open a footage comparison, identify the simulation and locate the original source.

## 复现 / Reproduce

本次主馆记录的浏览器版本为 159.0.8154.113。两个脚本均通过 Playwright 运行。 / The museum run recorded browser version 159.0.8154.113. Both scripts use Playwright.

```sh
npm ci
npm run build
npm run test:browser
node scripts/test-museum.mjs
```

- [官网脚本 / Homepage test](../tests/browser.mjs) → `.work/home-test.json`
- [主馆脚本 / Museum test](../scripts/test-museum.mjs) → `.work/museum-test.json`
