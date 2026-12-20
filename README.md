<div align="center">

https://github.com/user-attachments/assets/98111dc9-a95f-45eb-a7cc-c66e196a8021

</div>

<h1 align="center">圆明三园 · 最后一骑</h1>

<p align="center"><strong>在一座连通的圆明园里，逆着溃兵走。</strong></p>
<p align="center">单人第一人称战役　·　六卷二十四章　·　浏览器运行　·　支持离线</p>
<p align="center">
  <a href="https://mygudou.github.io/yuanmingyuan/"><strong>▶ 在线试玩</strong></a>　／　<a href="https://github.com/mygudou/yuanmingyuan/releases/latest/download/Yuanmingyuan-1860.zip"><strong>下载离线版（92 MB）</strong></a>　／　<a href="docs/PLAY.md">操作指南</a>　／　<a href="campaign/README.md">分章攻略（含剧透）</a>
</p>

咸丰十年，英法联军入园。你是御马厩当差的小太监顺子，十九岁。

昨天你回话慢了一拍，在满殿王公面前挨了掌嘴。今天殿里空了，御案上的茶还是温的。没人差你回来。可东石桥上拴着枣红，它认得你的哨声。

**你从地上捡起一支枪，转身往园子深处走。**

## 一匹马，一条穿过三园的路

圆明园、长春园、绮春园的宫门、夹道和水岸连在同一张地图上。沿任务走，主线约 20 公里。你也可以随时停下引路，从侧门绕进院子，沿河堤找桥，或顺着水声摸到西洋楼。

<img src="docs/images/haiyantang.jpg" width="100%" alt="长春园西洋楼海晏堂，喷泉后方是石阶与立面">

<p align="center"><em>长春园 · 海晏堂</em></p>

| 宫门前的一枪 | 东石桥的一声哨 |
| --- | --- |
| ![举枪瞄准水岸的号旗](docs/images/gunfight.jpg) | ![顺子在东石桥踩镫上马](docs/images/mount.jpg) |
| 增援快到了。瞄准旗扣打断军令，或者放烟穿过射界，贴着墙切进枪阵侧面。 | 先解缰，再踩镫。你下马沿墙摸进去，枣红会跟来。隔得远了，吹一声哨，等它绕过路障来找你。 |

## 有些时候，得忍住不开枪

- **第五章 · 白马少一钉**　满坡都是蹄印。顺子认得那匹白马，左前掌少了一颗铜钉。换线踏中两处朱砂蹄印，就能从楼后直穿过去。
- **第十章 · 无弦**　渡福海时，盯住岸边的枪口，往相反方向压舵。避过三轮岸枪，上岸后水榭前就能少打一场硬仗。
- **第十八章 · 南墙**　举枪看清旗上的金纹，手指先别扣下去。等换岗的空隙，带着身后的人过门。

<img src="docs/images/fuhai.jpg" width="100%" alt="摇橹横渡福海，岸枪在船旁击起水柱">

<sub>画面取自游戏引擎和开发期间的实机游玩，部分界面与当前版本略有差异。</sub>

## 第一次进园

推荐用支持 WebGL 2 的桌面浏览器和键鼠。先去「演武场」试枪，或直接点「新战役」。第一场交火如果卡在中门，沿墙往两边找小门。

| 动作 | 键鼠 |
| --- | --- |
| 行走、加速、越障 | <kbd>WASD</kbd>　<kbd>Shift</kbd>　<kbd>空格</kbd> |
| 循路、交互、舆图 | <kbd>Q</kbd>　<kbd>E</kbd>　<kbd>Esc</kbd> |
| 举枪、射击、辅助瞄准 | 右键　左键　按住 <kbd>F</kbd> |
| 装填、烟幕、蹲伏 | <kbd>R</kbd>　<kbd>G</kbd>　<kbd>C</kbd> |
| 唤马或上下马、切换视角 | <kbd>X</kbd>　<kbd>V</kbd> |

每个阶段结束会自动存档。网页版与离线版的进度分开保存。换设备或版本前，先到舆图的「设置」里导出存档，之后可以再读入。

<div align="center">
  <a href="https://mygudou.github.io/yuanmingyuan/"><img src="docs/images/cover.jpg" width="100%" alt="圆明三园 · 最后一骑。都说皇上去了热河。可他的马，怎么还拴在桥头？"></a>
</div>

## 从源码开始

玩[离线版](https://github.com/mygudou/yuanmingyuan/releases/latest/download/Yuanmingyuan-1860.zip)只要解压并双击 `game.html`。如果你下载的是仓库源码，在项目根目录用 Python 3 构建，无需安装依赖。

```sh
python3 campaign/rebuild.py
```

用浏览器打开生成的 `public/game.html`。完整的园林、人物、音效和战役都在这一个文件里。

<details>
<summary><strong>开发者入口 · 地图、战役与回归测试</strong></summary>

| 想改什么 | 从这里看起 |
| --- | --- |
| 园林及其 105 份外置资源 | [园林构建说明](garden/README.md) |
| 章节、路线与前哨 | [剧情台本](campaign/chronicle.js) · [战役编排](campaign/director.js) · [园路](campaign/outposts.js) |
| 枪械与骑乘 | [第一人称枪械](campaign/fps.js) · [枣红](campaign/steed.js) · [双人上马](campaign/mounting.js) |
| 验证玩法与通关 | [自动操作和测试记录](pace/README.md) |

修改源码后重新构建。以下检查使用 Python 3 和 Node.js。

```sh
python3 campaign/rebuild.py --check
node campaign/verify.cjs
node pace/forward.cjs
node pace/horsepath.cjs
```

运行 `python3 tools/release.py` 可以刷新网页资源清单并生成离线压缩包。网页按需载入同一批资源，核对完整游戏的 SHA-256 后才开始运行。离线版和网页版共用战役代码。

</details>

## 创作说明

本作取材于 1860 年英法联军入侵圆明园的历史背景。顺子寻驾、咸丰留园以及相关对白均为虚构。园林场景为游戏中的数字复原。故事含战争、死亡和自尽情节。

园林使用 Three.js 渲染。步行动作参考 CMU 动作捕捉数据，部分人物与纹样使用 Tripo、ImageGen 辅助制作。第三方素材的署名及许可见[园林模板末尾](garden/garden.html.in)、[面部网格说明](campaign/NOTICE.txt)、[Apache 2.0](campaign/LICENSE-mediapipe.txt) 和[字体许可](campaign/typography/OFL.txt)。这些许可各自适用于相应组件。
