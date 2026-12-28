# Knowledge Accelerator · Harness 内嵌画布 0.4.1

基于 DeepSeek Harness 0.3.0-rc.2 的客户端插件接口。进入左侧 Knowledge Accelerator 面板，或在聊天中让 Harness 调用 `flow_canvas` 的 `open`。画布占用主内容区，点击会话即可返回聊天。启动时不会打开浏览器，也不会自动切走当前会话。

## 隔离验证

在 canvas 目录执行 `npm ci`、`npm run build`，再执行 `npm run test:panel`。需要 Node 24、可用的 dsh 命令和 Edge。测试在临时目录加载本地源码，使用独立的 DSH_HOME 与 FLOW_HOME，通过注册工具模拟 open，不调用模型。退出测试时清理临时宿主。运行 `npm test` 可验证原画布编辑逻辑。

客户端入口由 panel.js 和 build-panel.mjs 生成到 web/client.js。DSH 的 main 与 sidebar.panellist 槽位负责展示，Shadow DOM 隔离样式。宿主 Connection 的 owner 专用路径 /api/knowledge-accelerator 处理编辑、论文读取和状态同步。仅回归测试提供 ready 回调时才创建独立测试服务器。面板每 0.6 秒检查变化，未打开时每 1.2 秒检查打开请求。同一个本地宿主的多个所有者窗口可能同时响应。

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
