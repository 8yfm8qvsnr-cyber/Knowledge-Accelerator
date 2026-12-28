# Knowledge Accelerator · Harness 内嵌画布 0.4.2

基于 DeepSeek Harness 0.3.0-rc.2 的客户端插件接口。进入左侧 Knowledge Accelerator 面板，或在聊天中让 Harness 调用 `flow_canvas` 的 `open`。画布占用主内容区，点击会话即可返回聊天。启动时不会打开浏览器，也不会自动切走当前会话。

## 目录导航

| 路径 | 职责 |
| --- | --- |
| [plugin.js](plugin.js) · [auto-paper.mjs](auto-paper.mjs) | 宿主工具、画布存储、单篇论文识别 |
| [ui/](ui/) | 内嵌面板、交互画布、方法图与数据视图源码 |
| [method-examples/](method-examples/) | 示例论文和方法图库 |
| [skill/](skill/) | 方法图生成技能、结构校验与离线阅读器 |
| [tests/](tests/) | 画布逻辑、方法图与宿主集成测试 |
| [web/](web/) | 插件运行时静态文件，修改界面后通过构建更新 |

## 隔离验证

在 canvas 目录执行 `npm ci`、`npm run build`，再执行 `npm run test:panel`。需要 Node 24、可用的 dsh 命令和 Edge。测试在临时目录加载本地源码，使用独立的 DSH_HOME 与 FLOW_HOME，通过注册工具模拟 open，不调用模型。退出测试时清理临时宿主。运行 `npm test` 可验证原画布编辑逻辑。

客户端入口由 ui/panel.js 和 build-panel.mjs 生成到 web/client.js。DSH 的 main 与 sidebar.panellist 槽位负责展示，Shadow DOM 隔离样式。宿主 Connection 的 owner 专用路径 /api/knowledge-accelerator 处理编辑、论文读取和状态同步。仅回归测试提供 ready 回调时才创建独立测试服务器。面板每 0.6 秒检查变化，未打开时每 1.2 秒检查打开请求。同一个本地宿主的多个所有者窗口可能同时响应。

## ReX 方法框架
当前 ReX 项目默认展示第 3 节的方法总览。点击任一步骤看目的、方法和输出，点展开算法进入原图节点的只读视图。发现候选边可继续展开 DBSCAN。点击完整画布进行编辑。Otsu 推演只展示结构影响。总览是按原论文整理的索引，两个模型共享算法说明，不会依据任意结构编辑自动重写。其他论文按各自方法组织，不自动套用 ReX 模板。npm run test:methods 使用本机现有 ReX 的临时副本。
## 使用
- 试说「在画布建一个输入节点，接两个分支，再汇合到输出」。用右侧圆点连到目标左侧。按 Shift 依次选中多个节点，点封装。模块角上的加减号控制折叠。双击编辑标题、说明、所属模块和输入输出类型。
- 每项一入一出，可多路连接。留空表示通配，填入类型后两端须一致。替换前先创建替代项，选择原项，点编辑 / 替换，选择已有项，确认后自动备份并转接。若内部项直接连接外部，先手动改接至模块边界。删除模块只解除子项分组。
- 推演显示结构可达性，不执行算法。智能确认仅允许纯新增直接应用，其他 AI 操作在画布确认。有待确认的 AI 修改时，需先确认或取消，才能继续编辑。撤销保留最近 60 步，保存版本后可以对比或恢复。
- 本机所有会话共享一个项目，内容明文存储于用户目录 .dsh-flow-canvas/canvas.json。请勿并发开启多个使用同一数据目录的宿主。调用 read 时画布内容会进入当前模型上下文。FLOW_HOME 可指定独立数据目录。
## 开发与验证
Node 24，npm ci，npm run build，npm test，npm pack。测试依赖本机 Edge。web 目录为构建产物。React Flow 12 与 ELK.js 随包提供，许可见 NOTICES.txt。ELK.js 源码 https://github.com/kieler/elkjs 。实际宿主使用独立 DSH_HOME 及 FLOW_HOME 验证 web 配置。

展开模块时自动聚焦，长列折成多行，邻近模块临时让位。按相反顺序收起可返回先前视角。拖动自动排列的子节点将改为手动布局。

本地导入支持 JSON 局部变更（rev、nodes、edges、update、remove），由画布校验版本并自动保存原版。alternativeOf 指向同级原方案。推演跳过回边和状态线，controlOnly 标记控制节点，summary 标记通往主线的关系。播放不调用模型。

## 验证 Otsu 分支

默认的 `npm run test:panel` 会创建临时画布，导入包含 DBSCAN 和 Otsu 的最小示例，测试播放、重播、返回分支与重新推演。测试截图写入当前目录。可将环境变量 `KA_TEST_COPY` 设置为带有 rx_otsu 分支的 canvas.json 绝对路径，再运行同一命令。测试只读取图结构，在临时目录中播放并比较前后内容。不要将个人画布和截图提交到仓库。

仓库内的 rex-otsu.json 是针对特定旧版本画布的局部变更，不能直接作为空白画布的导入文件。方法图和共享画布分别维护。

## 单篇论文自动处理（本地开发版）

- 在 DSH 对话中仅提交单篇论文。插件通过 `agent/pre-step` 检查本轮获准进入模型的用户消息。独立 arXiv、DOI、OpenReview、PubMed 地址、具有明确论文特征的 PDF 文件名或含摘要、方法和结果的长正文，可直接唤起内嵌面板。匹配器仅处理输入特征，不读取文件或访问网络。
- `flow_canvas` 的工具提示引导模型先确认材料，再调用 `paper_start`，使用获准的宿主工具读取方法正文，最后通过 `paper` 提交 method-map/1。正文不可用时调用 `paper_unavailable`。普通 PDF 和未匹配的论文链接依赖模型识别。独立的翻译、总结等指令优先。
- 模型能否完成取决于工具启用状态、模型行为、上下文限制、文件权限及原文可用性。面板唤起不等于论文解析成功。模型未提交时可提供可读全文，或使用外部方法图 JSON 导入。生成内容须对照原文复核。
- 方法图以内容摘要命名并保存在 FLOW_HOME/papers（默认用户目录 .dsh-flow-canvas/papers），同一配置的会话共享。插件仅校验结构，不验证学术结论。自动导入不修改共享画布，不执行训练，不生成复现实测值。
- `npm run test:paper` 检查识别与排除、工具契约、入库去重及画布保护。`npm run test:panel` 在独立 DSH 宿主中模拟输入事件与模型提交，检查自动打开和逐层展开，不调用外部模型。
