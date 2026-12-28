# Knowledge Accelerator

**把论文里的方法画成一张能展开、能改、能核对结果的图。**

DeepSeek Harness 桌面插件 · [下载 v0.4.1](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/tag/v0.4.1) · [安装指南](INSTALL.md) · [实现与测试](canvas/README.md) · [English](#english)

## 为什么做这个项目

读完一篇算法论文，我常常能复述它的结论，却答不上来一个简单的问题。**如果我把其中一步换掉，后面哪些结论还站得住？**

例如，ReX 用两条模型路径从观测数据中寻找因果关系。假设把候选筛选环节的 DBSCAN 换成 Otsu，最先改变的可能是候选边集合。哪些变化会传递到方向判断？最后得到的图还能找回多少条真实的边？要回答这些问题，得把论文里的框架图、算法步骤、数据和实验结果放在一起看。

这就是 Knowledge Accelerator 的出发点。让 AI 帮忙整理结构，让读者决定展开哪一步、尝试哪种修改，最后回到数据上检验判断。阅读、推演和结果核对都可以在 Harness 工作区里完成，随时可以切回对话。

![DeepSeek Harness 内嵌的 ReX 方法图，两条模型路径汇合后输出因果图](docs/harness-panel.png)

## 用 ReX 走一遍

### 01　读懂方法，先看全局再看细节

打开 **方法图**，从左到右读 [ReX 原文图 1 和第 3 节](https://arxiv.org/pdf/2501.12706#page=7)对应的流程。选择「发现候选边」，先看这一步的目的、操作和输出，再点「展开算法」，追踪抽样、SHAP 计算、候选筛选和频率统计之间的循环。点击上方路径可返回任意一层。

内置的另一个例子是 ResNet-34。切换论文就能看到另一种方法结构。也可以用仓库中的 [Codex 技能](canvas/skill/SKILL.md) 根据论文 Methods 和原图整理方法图 JSON，核对后从「打开图谱」导入。插件本身接收结构化文件，论文解读由外部工具和读者完成。

### 02　确定需要什么数据

在 **数据要求** 里，先看输入格式、规模、样本含义和评估单位，再查字段、处理方式、评估口径和待核实项。

ReX 合成基准有 200 份数据，每份有 500 行。**每份观测表对应一张真值图**，要分别推断、分别评分。把所有行拼到一起会改变实验问题。真值只用于评分，不能混进训练特征。

![数据要求页左侧展示输入与评估，右侧展示当前数据集的单批次结果](docs/rex-data.png)

在 **公开资源** 中可以查看来源和核查记录。这个例子可以直接追溯到作者仓库同一提交下的 [观测表](https://github.com/renero/causalexplain/blob/2a078adbd13fd69a728ff8fbdf72f4e2e6910723/data/generated_10vars_linear_0.csv)、[真值图](https://github.com/renero/causalexplain/blob/2a078adbd13fd69a728ff8fbdf72f4e2e6910723/data/generated_10vars_linear_0.dot) 和 [算法实现](https://github.com/renero/causalexplain/blob/2a078adbd13fd69a728ff8fbdf72f4e2e6910723/causalexplain/estimators/rex/rex.py)。

### 03　换一个环节，沿着连线找影响

进入 **完整画布**，可以手动搭建节点、连接端口、封装模块，也可以让 Harness 通过 `flow_canvas` 修改共享画布。在空白画布里试试这条指令。

> 创建一张流程图，从观测数据出发，经过候选筛选、方向判断，输出因果图。把筛选步骤封装成可以展开的模块。

选中一个节点，点击「推演下游」查看影响范围。要尝试替换，可以先创建替代节点，再从原节点的「编辑 / 替换」进入。画布检查端口类型，替换前保存原方案，方便比较和恢复。

**推演回答的是哪些环节需要重新检查。** 当共享画布已有对应的 Otsu 支路时，ReX 方法页会显示推演入口。播放时沿依赖关系逐步点亮节点，可重播或返回分支。新安装的空白画布没有这条支路。方法图是阅读索引，编辑画布不会改写原论文。

### 04　用真值检查结果

进入 **复现结果**，切换真值图、预测图、差异叠加或「只看错误」。点一个变量即可筛出相关边，也可以导出逐边 CSV 和实测 JSON。

![ReX 实测结果，展示预测与真值的差异、错误类型和逐边核对列表](docs/rex-results.png)

下面是一次基于作者代码的本机运行记录。使用 `generated_10vars_linear_0`，500 行、10 个变量，训练占比 90%，随机种子 42，Bootstrap 10 次。

| 真值边 | 预测边 | 方向正确 | 反向 | 漏检 | 精确率 | 召回率 | F1 | SHD |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 10 | 8 | 2 | 6 | 80% | 50% | 0.615 | 10 |

10 条预测边中有 8 条方向正确，但也只找回了 16 条真值边的一半。按有向边计分，一条反向边同时算一次误报和一次漏报。

**结果范围**　这是一组 ReX 样本的实测记录，不能代表全部 200 份数据，也不能证明 Otsu 优于 DBSCAN。训练在插件外完成，插件负责展示记录、计算对照指标和逐边核查。

## 实现与设计取舍

| 设计问题 | 实现 |
| --- | --- |
| 怎样让复杂算法容易阅读？ | React Flow 管理可编辑节点与连线，ELK.js 负责自动排版。分层展开控制信息量，回边和状态线保留循环语义。 |
| 怎样让人和 AI 安全地共用画布？ | 操作携带版本号。AI 纯新增可直接应用，改写和删除需要预览确认。支持撤销、重做、版本对比和恢复。 |
| 怎样融入宿主？ | 利用 Harness 侧栏和主面板槽位加载插件，Shadow DOM 隔离样式，沿用宿主主题。聊天工具和手动编辑共用画布状态。 |

[画布交互](canvas/app.jsx) · [方法图](canvas/methods.jsx) · [宿主通信](canvas/panel.js) · [工具与版本管理](canvas/plugin.js) · [面板集成测试](canvas/test-panel.mjs)

## 安装与使用

已验证环境为 Windows、DeepSeek Harness 0.3.0-rc.2 和可用的 DSH CLI。

1. 退出 Harness，下载 [Windows 安装包](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/download/v0.4.1/Knowledge-Accelerator-Windows-0.4.1.zip)。
2. 解压到固定目录，双击 `install-desktop.cmd`，安装后保留该目录。
3. 重启 Harness，在左侧选择 **Knowledge Accelerator**。也可在聊天中要求调用 `flow_canvas` 的 `open`。

如果单独下载了 [插件包](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/download/v0.4.1/Knowledge-Accelerator-0.4.1.tgz)，在下载目录运行以下命令即可。

```powershell
dsh plugin --profile desktop add ./Knowledge-Accelerator-0.4.1.tgz
```

**数据边界**　同一本地配置的会话共享画布，默认以明文保存在用户目录的 `.dsh-flow-canvas/canvas.json`。升级前建议备份。调用工具读取画布时，内容会进入当前模型上下文。

当前插件源码位于 [canvas/](canvas/)。仓库根目录保留了早期的 [知识图谱原型 v0.9.0](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/tree/v0.9.0)，使用独立版本序列。

## English

**Knowledge Accelerator** is an interactive research workspace embedded in DeepSeek Harness. If one step in a paper changes, what needs to be checked again?

Explore nested methods in ReX and ResNet-34, inspect data requirements, trace dependencies on an editable canvas, and compare predicted edges with ground truth. The ReX example includes one recorded run. Dependency playback visualizes possible effects without executing the algorithm or claiming a performance gain.

[Download for Windows](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/latest) · [Source](canvas/) · [Integration tests](canvas/test-panel.mjs)
