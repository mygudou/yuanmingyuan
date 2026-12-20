# 园林底图和引擎

`garden.html.in` 保留了原版园林引擎、地图、启动界面和第三方素材说明。它是从单文件游戏中提取的构建模板，包含已打包的 JavaScript。

从仓库根目录运行以下命令，使用 Python 3 标准库即可。第一条生成 `public/game.html`，第二条在不改写文件的情况下检查生成结果是否与当前源码逐字节一致。

```sh
python3 campaign/rebuild.py
python3 campaign/rebuild.py --check
```

## 编辑资源

- `@@ASSET:001.woff2@@` 一类占位符指向 `assets/` 中的资源。构建脚本将文件按原顺序编码为 Base64，保留引擎使用的引用方式。
- `@@CAMPAIGN@@` 标记战役的入口。要调整剧情、交火、马匹与路线，编辑 [战役目录](../campaign/README.md) 中对应的模块，再运行构建脚本。
- 修改模板或资源后，重新生成游戏。直接写入 `public/game.html` 的改动会在下次构建时被覆盖。
- 原游戏内的 Three.js、fflate 和字体等许可说明保留在模板末尾。另见 [面部网格说明](../campaign/NOTICE.txt) 和 [字体许可](../campaign/typography/OFL.txt)。

## 导入其他版本的园林

仅在更换底图时使用 [提取工具](../tools/extract_garden.py)。它要求源文件沿用相同的战役入口与字体标记。以下命令将园林模板和独立资源写入新目录，保留当前的 `garden/`。

```sh
python3 tools/extract_garden.py path/to/game.html garden-next
```

导入前后核对战役源码与地图是否配套。若原文件包含未同步到 `campaign/` 的战役脚本，先单独保存这部分修改。
