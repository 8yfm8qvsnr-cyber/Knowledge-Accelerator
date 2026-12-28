# Knowledge Accelerator

**面向科研文献的交互式方法建模、算法依赖分析与复现结果核验工具。**

DeepSeek Harness 桌面插件 · [下载 v0.4.2](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/tag/v0.4.2) · [安装指南](INSTALL.md) · [实现与测试](canvas/README.md) · [English](#english)

## 从论文中的一个改动开始

如果把论文中的候选筛选算法换掉，哪些结果需要重新验证？

回答这个问题，首先要弄清筛选发生在循环内部还是循环结束后，哪些模块依赖筛选结果，以及实验按什么单位评分。论文通常把这些信息分散在框架图、伪代码、实验设置和附录中。只读摘要，很容易漏掉决定实验能否比较的条件。

Knowledge Accelerator 将这些线索组织在 DeepSeek Harness 的同一工作区。读者可以沿方法图回到原文，在独立画布上提出修改，再结合数据要求和实测记录判断证据是否充分。

[快速体验](#快速体验) · [ReX 案例](#rex-案例) · [后续规划](#后续规划) · [安装与使用](#安装与使用)

![DeepSeek Harness 内嵌的 ReX 方法图，两条模型路径汇合后输出因果图](docs/harness-panel.png)

## 快速体验

**使用自己的论文**　安装插件后，在 Harness 新会话中单独发送一篇可读取的论文 PDF，无需附加指令。也可以提交独立的 arXiv 链接、DOI 或论文全文。识别成功后，内嵌面板会打开。模型读取方法章节、框架图与伪代码，提交结构化方法图。通过校验后，图谱保存在本机，点击带「＋」的节点即可逐层查看。

**使用内置示例**　从左侧打开 Knowledge Accelerator，选择 ReX 或 ResNet-34。建议先在 ReX 中展开「发现候选边」，再切换到「数据要求」和「复现结果」，查看同一实验从输入到评分的完整路径。

| 导航 | 可以回答的问题 | 内容来源 |
| --- | --- | --- |
| 方法图 | 哪些步骤并行执行？循环在哪里结束？ | 论文方法章节、框架图和算法描述 |
| 数据要求 | 一行代表什么？按样本还是按整张图评分？ | 已整理的数据卡，含字段、处理规则与待核实项 |
| 公开资源 | 数据和代码在哪里？核查到了哪一步？ | 已收录的来源链接、核查范围及日期 |
| 复现结果 | 预测与真值差在哪里？ | 已保存的运行记录及由此计算的指标 |

**自动处理的边界**　具有明确特征的输入可由插件直接识别，普通 PDF 需由模型确认。明确提出翻译、总结等要求时，优先执行该任务。能否生成方法图取决于文件权限、全文可用性、模型及工具配置。只有摘要时需补充方法正文。结构校验不能替代原文复核。

单篇论文自动处理仅生成方法图。其他页面会分别说明缺少的数据要求、资源核查记录或实测结果。未收录资源并不意味着作者未公开数据。

## ReX 案例

### 01　方法结构与数据流

ReX 方法图依据[原文图 1 与第 3 节](https://arxiv.org/pdf/2501.12706#page=7)整理。总览展示两条模型路径及图合并过程。展开「发现候选边」模块，可进一步查看抽样、SHAP 计算、候选筛选与频率统计的循环关系。各节点记录操作目的、输入输出及原文定位。

插件内置 ReX 和 ResNet-34 两个示例，并支持导入由 [Codex 技能](canvas/skill/SKILL.md) 生成的结构化方法图。

### 02　数据结构与评估口径

**数据要求** 汇总输入格式、样本规模、字段定义、预处理规则、评估单位及待核实事项。

ReX 合成基准包含 200 份数据，每份包含 500 条观测。**每份观测表对应一张真值图**，推断与评分均按单份数据独立进行。合并样本会改变评估单位。真值只用于评分，不得作为训练特征。

![数据要求页左侧展示输入与评估，右侧展示当前数据集的单批次结果](docs/rex-data.png)

在 **公开资源** 中可以查看来源和核查记录。这个例子可以直接追溯到作者仓库同一提交下的 [观测表](https://github.com/renero/causalexplain/blob/2a078adbd13fd69a728ff8fbdf72f4e2e6910723/data/generated_10vars_linear_0.csv)、[真值图](https://github.com/renero/causalexplain/blob/2a078adbd13fd69a728ff8fbdf72f4e2e6910723/data/generated_10vars_linear_0.dot) 和 [算法实现](https://github.com/renero/causalexplain/blob/2a078adbd13fd69a728ff8fbdf72f4e2e6910723/causalexplain/estimators/rex/rex.py)。

### 03　算法替换与下游依赖分析

进入 **完整画布**，可以手动搭建节点、连接端口、封装模块，也可以让 Harness 通过 `flow_canvas` 修改共享画布。以下为创建流程图的示例指令。

> 创建一张流程图，从观测数据出发，经过候选筛选、方向判断，输出因果图。把筛选步骤封装成可以展开的模块。

选中一个节点，点击「推演下游」查看影响范围。要尝试替换，可以先创建替代节点，再从原节点的「编辑 / 替换」进入。画布检查端口类型，替换前保存原方案，方便比较和恢复。

**结构推演用于识别需要重新验证的下游环节。** 以 Otsu 替换 DBSCAN 为例，候选边集合的变化可能进一步影响边方向判定和图合并。当共享画布已有对应的 Otsu 支路时，ReX 方法页会显示推演入口。播放时沿依赖关系逐步点亮节点，可重播或返回分支。新安装的空白画布没有这条支路。方法图是阅读索引，编辑画布不会改写原论文。

### 04　复现结果与误差分析

进入 **复现结果**，切换真值图、预测图、差异叠加或「只看错误」。选择变量可筛选关联边，核验记录支持逐边 CSV 与实测 JSON 导出。

![ReX 实测结果，展示预测与真值的差异、错误类型和逐边核对列表](docs/rex-results.png)

下面是一次基于作者代码的本机运行记录。使用 `generated_10vars_linear_0`，500 行、10 个变量，训练占比 90%，随机种子 42，Bootstrap 10 次。

| 真值边 | 预测边 | 方向正确 | 反向 | 漏检 | 精确率 | 召回率 | F1 | SHD |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 10 | 8 | 2 | 6 | 80% | 50% | 0.615 | 10 |

在 10 条预测边中，8 条方向正确。在 16 条真值边中，模型准确识别了 50%。按有向边计分，一条反向边同时算一次误报和一次漏报。

**结果范围**　这是一组 ReX 样本的实测记录，不能代表全部 200 份数据，也不能证明 Otsu 优于 DBSCAN。训练在插件外完成，插件负责展示记录、计算对照指标和逐边核查。

## 后续规划

以下功能处于规划阶段，尚未随 v0.4.2 发布。设计目标是让读者自行决定何时从阅读进入数据检索、下载和计算，避免每次导入论文都产生额外的模型调用与网络请求。

### 按需探索数据

计划在「公开资源」中提供 **探索数据** 入口，支持通过按钮或明确的对话指令启动。默认关闭外部检索。开启一次探索仅针对当前论文，切换论文时不自动继续检索。

| 阶段 | 触发方式 | 预期输出 |
| --- | --- | --- |
| 识别来源 | 主动启动探索 | 优先在本地提取数据可用性声明、仓库地址和数据集标识符，再按需检索外部来源 |
| 核查可用性 | 检索后查看 | 区分作者公开、第三方托管、申请访问、仿真生成与暂未找到，保留来源和核查日期 |
| 获取文件 | 确认来源、许可和下载范围后执行 | 将可获取的文件保存到本机，记录版本及校验信息 |
| 检查结构 | 选择本地文件后执行 | 检查字段、类型、维度、缺失值及样本与标签的对应关系，列出与论文要求的差异 |

计划按论文和资源版本缓存核查结果，再次打开时优先读取本地记录，由用户决定是否刷新。字段统计优先在本地完成，需要模型协助时仅提供必要的摘要或样本，控制上下文开销。

### 将数据证据关联到算法节点

以 ReX 为例，即使观测表已下载，缺少配套真值图仍会阻碍评分。计划在方法图中分别标记「可运行推断」和「可核验结果」，使读者从节点直接追溯输入文件、字段和缺失条件。

对于依赖仿真的研究，计划记录参数来源、采样规则、随机种子与环境版本。生成数据和运行实验将分别要求用户主动触发。后续对比原方案与替代方案时，将同时展示两次运行的数据版本和评估口径，便于判断差异能否归因于算法改动。

## 技术架构与设计决策

| 设计目标 | 实现 |
| --- | --- |
| 层级可视化 | React Flow 管理可编辑节点与连线，ELK.js 负责自动排版。分层展开控制信息量，回边和状态线保留循环语义。 |
| 人机协作与变更控制 | 操作携带版本号。AI 纯新增可直接应用，改写和删除需要预览确认。支持撤销、重做、版本对比和恢复。 |
| 宿主集成 | 利用 Harness 侧栏和主面板槽位加载插件，Shadow DOM 隔离样式，沿用宿主主题。聊天工具和手动编辑共用画布状态。 |

[论文识别与工具提示](canvas/auto-paper.mjs) · [画布交互](canvas/app.jsx) · [方法图](canvas/methods.jsx) · [宿主通信](canvas/panel.js) · [工具与版本管理](canvas/plugin.js) · [面板集成测试](canvas/test-panel.mjs)

## 安装与使用

已验证环境为 Windows、DeepSeek Harness 0.3.0-rc.2 和可用的 DSH CLI。

1. 退出 Harness，下载 [Windows 安装包](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/download/v0.4.2/Knowledge-Accelerator-Windows-0.4.2.zip)。
2. 解压到固定目录，双击 `install-desktop.cmd`，安装后保留该目录。
3. 重启 Harness，在左侧选择 **Knowledge Accelerator**。也可在聊天中要求调用 `flow_canvas` 的 `open`。

如果单独下载了 [插件包](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/download/v0.4.2/Knowledge-Accelerator-0.4.2.tgz)，在下载目录运行以下命令即可。

```powershell
dsh plugin --profile desktop add ./Knowledge-Accelerator-0.4.2.tgz
```

**数据边界**　同一本地配置的会话共享画布，默认以明文保存在用户目录的 `.dsh-flow-canvas/canvas.json`。自动生成的方法图存放在同目录的 `papers/` 下。升级前建议备份整个目录。调用工具读取画布时，内容会进入当前模型上下文。

当前插件源码位于 [canvas/](canvas/)。仓库根目录保留了早期的 [知识图谱原型 v0.9.0](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/tree/v0.9.0)，使用独立版本序列。

## English

**Knowledge Accelerator** is an interactive research workspace embedded in DeepSeek Harness. It combines hierarchical method diagrams, dependency analysis and experimental result verification.

Submit a single readable paper to Harness to request a method map. Generation depends on model tools and access to the full text. Dataset discovery and downloads are planned features.

Explore nested methods in ReX and ResNet-34, inspect data requirements, trace dependencies on an editable canvas, and compare predicted edges with ground truth. The ReX example includes one recorded run. Dependency playback visualizes possible effects without executing the algorithm or claiming a performance gain.

[Download for Windows](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/latest) · [Source](canvas/) · [Integration tests](canvas/test-panel.mjs)
