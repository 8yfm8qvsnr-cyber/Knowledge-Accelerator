# Knowledge Accelerator · DeepSeek Harness 插件 0.2.2

仅由 Harness 加载，Windows 桌面版请关闭 Harness 后在此目录运行 install-desktop.cmd，再启动 Harness。使用官方 dsh plugin 命令将本地包添加至 desktop 配置。保留本目录的 tgz 文件。卸载可运行 dsh plugin --profile desktop remove dsh-flow-canvas，数据保留。

## ReX 方法框架
当前 ReX 项目默认展示第 3 节的方法总览。点击任一步骤看目的、方法和输出，点展开算法进入原图节点的只读视图。发现候选边可继续展开 DBSCAN。点击完整画布进行编辑。Otsu 推演只展示结构影响。总览是按原论文整理的索引，两个模型共享算法说明，不会依据任意结构编辑自动重写。其他论文按各自方法组织，不自动套用 ReX 模板。npm run test:methods 使用本机现有 ReX 的临时副本。
## 使用
- 插件随宿主启动并打开浏览器标签页。如果关闭了标签页，在对话里说「调用 flow_canvas 的 open 打开画布」。旧标签页在服务结束后会断开，请使用新打开的页面。
- 试说「在画布建一个输入节点，接两个分支，再汇合到输出」。用右侧圆点连到目标左侧。按 Shift 依次选中多个节点，点封装。模块角上的加减号控制折叠。双击编辑标题、说明、所属模块和输入输出类型。
- 每项一入一出，可多路连接。留空表示通配，填入类型后两端须一致。替换前先创建替代项，选择原项，点编辑 / 替换，选择已有项，确认后自动备份并转接。若内部项直接连接外部，先手动改接至模块边界。删除模块只解除子项分组。
- 推演显示结构可达性，不执行算法。智能确认仅允许纯新增直接应用，其他 AI 操作在画布确认。手动提交会使待确认预览失效。撤销保留最近 60 步，保存版本后可以对比或恢复。
- 本机所有会话共享一个项目，内容明文存储于用户目录 .dsh-flow-canvas/canvas.json。请勿并发开启多个使用同一数据目录的宿主。调用 read 时画布内容会进入当前模型上下文。FLOW_OPEN=0 关闭自动打开，FLOW_HOME 可指定独立数据目录。
## 开发与验证
Node 24，npm ci，npm run build，npm test，npm pack。测试依赖本机 Edge。web 目录为构建产物。React Flow 12 与 ELK.js 随包提供，许可见 NOTICES.txt。ELK.js 源码 https://github.com/kieler/elkjs 。实际宿主使用独立 DSH_HOME 及 FLOW_HOME 验证 web 配置。

展开模块时自动聚焦，长列折成多行，邻近模块临时让位。按相反顺序收起可返回先前视角。拖动自动排列的子节点将改为手动布局。

本地导入支持 JSON 局部变更（rev、nodes、edges、update、remove），由画布校验版本并自动保存原版。alternativeOf 指向同级原方案。推演跳过回边和状态线，controlOnly 标记控制节点，summary 标记通往主线的关系。播放不调用模型。
