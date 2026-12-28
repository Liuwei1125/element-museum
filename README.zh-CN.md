<p align="center"><a href="README.md">English</a> · 简体中文</p>

[![元素博物馆 · 铋的阶梯晶体，点击进入展馆](press/kit/zh.jpg)](https://liuwei1125.github.io/element-museum/zh/)

# 元素博物馆

**一张可以走进去、也可以带走的三维元素周期表。** 转动铋晶，观察一束光怎样掠过晶阶。提起铁片，看铜层留下的水线。把转瞬即逝的水花停在半空。118 种元素、119 项互动演示和一间科学摄影室，都能在浏览器里探索。

[**进入博物馆 ↗**](https://liuwei1125.github.io/element-museum/zh/)　·　[观看 20 秒短片](https://liuwei1125.github.io/element-museum/zh/#film)　·　[下载离线版](https://github.com/Liuwei1125/element-museum/releases/latest)　·　[查阅科学依据](docs/ASSETS.md)

## 第一次来，试试这三个动作

| [浸入铁片](https://liuwei1125.github.io/element-museum/zh/experiment/copper-on-iron/) | [追踪银枝](https://liuwei1125.github.io/element-museum/zh/experiment/silver-tree/) | [定格水花](https://liuwei1125.github.io/element-museum/zh/experiment/potassium-water/) |
|:---|:---|:---|
| [![水线附近析出的铜](site/media/iron.webp)](https://liuwei1125.github.io/element-museum/zh/experiment/copper-on-iron/) | [![银树的细枝](site/media/silver.webp)](https://liuwei1125.github.io/element-museum/zh/experiment/silver-tree/) | [![钾遇水模拟中的飞溅水滴](site/media/splash.webp)](https://liuwei1125.github.io/element-museum/zh/experiment/potassium-water/) |
| 把虚拟铁片浸到一半，停留片刻后提起。换个深度再试，第一条铜色分界还在吗？ | 选中一根枝梢，在它分叉时暂停，转动视角，看看后面还藏着几层晶枝。 | 把回放调到四分之一速。越过闪光，试着在水面找出一颗水滴的倒影。 |

**观看提示**　宣传片和部分演示含短暂强光。短片无声，手动播放。馆内音量可调。所有操作仅供虚拟观察，请勿在现实中尝试。

## 看看光在哪里停留

<a href="https://liuwei1125.github.io/element-museum/zh/element/bismuth/"><picture><source media="(prefers-reduced-motion: reduce)" srcset="press/kit/zh/01-museum.jpg"><img src="press/video/bismuth-loop.webp" width="100%" alt="三维铋晶在光下缓慢转动"></picture></a>

**83 · 铋**　盯住晶阶的一条边，慢慢转动标本。然后进入[摄影台](https://liuwei1125.github.io/element-museum/museum/?from=home&lang=zh#studio/C)，把相似的光打在钻石上。改变焦点，切换背景，拍下你最喜欢的一面。

沿着微距展线继续看[锡晶](https://liuwei1125.github.io/element-museum/zh/experiment/tin-crystals/)、[黄金雨](https://liuwei1125.github.io/element-museum/zh/experiment/golden-rain/)、[硫化锑沉淀](https://liuwei1125.github.io/element-museum/zh/experiment/antimony-sulfide/)、[铋晶出液](https://liuwei1125.github.io/element-museum/zh/experiment/growing-bismuth/)与[镁带燃烧](https://liuwei1125.github.io/element-museum/zh/experiment/burning-magnesium/)。

## 哪些画面来自实拍？

展台和实验由 Three.js 实时渲染。形态、时间、曝光和声音均经过创作处理，部分过程有加速。带有对照入口的展项可进一步查看资料。

- **118 份元素档案**收录物性、化学性质、历史和用途。铁片析铜是额外的双元素演示。无法取得宏观样品时，展项用仪器、化合物或科研记录呈现证据。
- **118 张分类参考图**中有 70 张标为单质实拍。实拍片段、仪器记录、环境录音和合成拟音分开署名，实验混音不代表已取得该场实验的同期录音。
- [逐项来源清单](docs/media-manifest.json) · [物性数据](docs/ASSETS.md) · [探测器展项](docs/detection-experiments.md) · [本版验证范围](docs/VALIDATION.md)

## 在自己的电脑上打开

备课或旅行前，从[版本下载页](https://github.com/Liuwei1125/element-museum/releases/latest)取 **Element-Museum-Offline** 压缩包。解压后双击 `Element-Museum.html`。馆内展项和随附媒体可以断网使用，访问外部文献需要联网。三维交互需要 WebGL 2，不支持的设备可使用静态浏览。

参与开发请准备 Node.js 24.12 或更新版本和 npm。

```sh
git clone https://github.com/Liuwei1125/element-museum.git
cd element-museum
npm ci
npm run dev
```

打开[开发版展馆](http://127.0.0.1:5482/)。若要连同官网一起预览，停止开发服务后执行以下命令。

```sh
npm run build
npm test
npm run preview
```

打开[本地官网](http://127.0.0.1:5398/)。静态网站在 `publish/`，独立单文件在 `offline/`。详见[构建、测试与发布](CONTRIBUTING.md)。

## 一起完善馆藏

如果某个颜色与参考照片不符，或有哪个动作难以完成，可以[在本机保存参观记录](https://liuwei1125.github.io/element-museum/zh/#feedback)，也可以[提交公开问题](https://github.com/Liuwei1125/element-museum/issues/new/choose)。元素符号、机位、操作步骤或一条可靠的来源链接，都能帮助复现问题。

[后续路线](docs/ROADMAP.md) · [更新记录](CHANGELOG.md) · [宣传素材与投稿准备](docs/LAUNCH.md) · [短片制作](tools/film/README.md)

原创代码按 [MIT](LICENSE) 开放。照片、影片、录音、字形和数据各有使用条件，转用前请查阅[署名与许可](docs/ASSETS.md)。
