# Knowledge Accelerator

## 新版 · [交互式方法画布 0.2.2](canvas/README.md)

[下载 Harness 插件](canvas/Knowledge-Accelerator-0.2.2.tgz?raw=true) · [Windows 安装脚本](canvas/install-desktop.cmd)

下载插件包和脚本放在同一目录，关闭 DeepSeek Harness 后运行脚本，再启动 Harness。也可以在下载目录运行 `dsh plugin --profile desktop add ./Knowledge-Accelerator-0.2.2.tgz`。

新版支持切换 ReX 和 ResNet 方法图、逐层展开算法、查看数据与复现结果。本次修复了滚动条反复出现和消失引起的方法图抖动。新版源码及构建命令位于 [canvas](canvas/)，插件名为 dsh-flow-canvas。

## 旧版知识图谱


**DeepSeek Harness 的本地知识图谱插件** · [English](#english) · [安装说明](INSTALL.md) · [版本记录](docs/history.md)

在 Harness 里讨论文章或提出研究想法，通过知识图谱查看概念之间的联系、方案引用的依据以及还需要验证的环节。

![模拟数据演示：在知识网络上回放一项方案](docs/replay.png)

## 快速开始

需要支持 `node:sqlite` 的 Node.js（建议 24）和 DeepSeek Harness CLI。已在 Windows 上测试。

```sh
git clone https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator.git
cd Knowledge-Accelerator
npm ci
npm run harness
```

浏览器将打开 Harness 和[本地图谱](http://127.0.0.1:4173/)。只想安装插件时，可从 [Releases](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases) 下载 `.tgz`，按 [INSTALL.md](INSTALL.md) 操作。

## 在聊天中试一试

1. 发送「开始记录知识」，然后提供一篇可读取的文章。
2. 请模型「按作者的论证顺序整理文章，标注每一步的来源和推断」。
3. 提出一个想法，例如「能否通过错峰借阅缩短午间排队时间？请结合知识库给出最小验证方案」。
4. 在网络推演中查看引用。蓝色是当前引用，绿色是先前引用，橙色虚线表示缺少依据或等待验证。
5. 提供实际结果与方案编号，回看判据和下一步调整。结束时发送「停止记录知识」。

![模拟数据演示：文章逻辑链](docs/article.png)

知识聚类按网络连接强度分组。模型提取的内容需要核对原文，推演展示的是工具提交的主张和引用。能否自动记录取决于模型是否调用 `knowledge_graph`。

## 数据与开发

默认数据库为用户主目录中的 `knowledge-chat.sqlite`。新会话默认关闭写入，已有知识仍可被检索。所有本地会话共享数据库，匹配的知识摘要会返回给 Harness 模型。使用外部模型服务时，请先确认材料适合分享。请勿将数据库或真实研究截图提交到公开仓库。

- `npm start` 单独启动本地图谱。
- `npm test` 使用独立数据库和 Microsoft Edge 运行测试。
- `npm run bundle` 在 `dist/` 生成包含浏览器资源的安装包。

图谱采用 [AntV G6](https://github.com/antvis/G6)，图标来自 [Lucide](https://github.com/lucide-icons/lucide)。演示截图使用模拟数据。

## English

Knowledge Accelerator is a local knowledge graph plugin for DeepSeek Harness. Explore connected concepts, follow an article's argument, and replay the evidence behind a proposed experiment. The interface is in Chinese.

Install Node.js 24 and DeepSeek Harness CLI, then run `npm ci` and `npm run harness`. Ask Harness to start recording knowledge before sharing an article. Recording relies on model tool calls. Check extracted claims against the original sources.

The shared SQLite database lives in your home directory. Retrieved summaries can be sent to the configured model. Keep sensitive documents, databases and screenshots out of public repositories.
