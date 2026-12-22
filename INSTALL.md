# Knowledge Accelerator 0.9.0

本地 DeepSeek Harness 插件。安装包包含 G6 与 Lucide 的浏览器资源和许可证。使用已安装的 Harness CLI，运行环境需要支持 node:sqlite。已在 Windows、DSH 0.3.0-rc.2 上验证加载。

## 安装发布包

在包含 tgz 文件的目录中打开 PowerShell。以下命令把插件加入 web profile，随后启动该 profile。

```powershell
dsh plugin --profile web add ./dsh-knowledge-review-0.9.0.tgz
dsh web
```

使用发布包或源码启动方式之一。不要同时从两个入口加载同一个插件。旧的开发服务运行时请先关闭对应终端中的进程，以免端口冲突。若已经在用本项目的 npm run harness，继续从项目运行即可，无需再安装发布包。

## 从源码继续开发

安装 Node 24 及 Harness CLI。解压源码后在项目根目录运行以下命令。

```powershell
npm ci
npm run harness
```

npm start 单独启动本地图谱。npm test 使用独立测试数据库与 Edge。npm run bundle 根据当前版本生成 dist 下的 tgz。编辑 public/graph.css 调整样式，public/graph.js 调整 G6 和推演动效，public/app.js 管理页面与事件，plugin.js、ideas.js 和 server.js 负责工具、检索和本地服务。

## 使用

默认图谱地址为 http://127.0.0.1:4173/ 。KA_PORT 可指定其他端口。KA_OPEN=0 禁止自动打开。KA_DB 可指定 SQLite 文件，默认使用用户主目录的 knowledge-chat.sqlite。安装包不含数据库。图谱只监听本机回环地址。

在加载插件的聊天中说「开始记录知识」，随后讨论概念、提供文章或提出想法。知识记录由模型调用 knowledge_graph 工具触发。记录模式默认关闭，启动新会话需要重新开启。已有知识库可在关闭记录时检索。方案需对照原文与实际验证结果判断。

## 视觉设计参考

- [AntV G6 悬停高亮示例](https://github.com/antvis/G6/blob/v5/packages/site/docs/demos/api/behaviors/hover-activate.ts)
- [Force Graph 高亮邻接节点示例](https://github.com/vasturiano/force-graph/blob/master/example/highlight/index.html)
- [Force Graph 连线粒子示例](https://github.com/vasturiano/force-graph/blob/master/example/directional-links-particles/index.html)

