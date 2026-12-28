# Knowledge Accelerator

**DeepSeek Harness 内嵌论文方法画布** · [下载最新版](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/latest) · [安装与更新](INSTALL.md) · [开发文档](canvas/README.md) · [English](#english)

点击 Harness 左侧的 **Knowledge Accelerator**，直接在主面板阅读论文方法图，无需另开浏览器。先看输入怎样变成输出，再展开感兴趣的步骤，沿着连线追踪算法依赖，最后用实测数据核对结果。

[**下载 Windows 安装包 · v0.4.0**](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/download/v0.4.0/Knowledge-Accelerator-Windows-0.4.0.zip)　[下载 DSH 插件包](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/download/v0.4.0/Knowledge-Accelerator-0.4.0.tgz)

![ReX 方法图中 DFN 与 GBT 两条路径并行，汇合后去环输出](docs/harness-panel.png)

## 从数据要求到复现结果

**方法图** 展开算法步骤。**数据要求** 查看输入格式、规模、处理规则和评估口径。**公开资源** 查找代码与数据来源。**复现结果** 对照本机预测和真值。

![ReX 数据要求和单批次实测摘要](docs/rex-data.png)

## 用 ReX 试一次

1. **看方法。** 在顶部下拉框选择 ReX，点「发现候选边」查看目的、方法和输出。展开算法，继续查看 DBSCAN 如何参与筛选。从顶部下拉框可切换到 ResNet-34。
2. **改一个环节。** 在 ReX 示例中播放 Otsu 支路，查看哪些下游节点依赖筛选结果。高亮表示结构依赖，算法效果需要另行实验。
3. **核对结果。** 进入「复现结果」，切换真值图、预测图和差异叠加。点选变量可查看相关边，也可导出逐边 CSV 和实测 JSON。

![ReX 合成数据实测，按边对照真值与预测](docs/rex-results.png)

这一次合成数据实验有 500 条样本、10 个变量。16 条真值边中，8 条方向正确，2 条反向，6 条漏检。该结果只对应这一组数据和配置。

## 快速安装

已安装 DeepSeek Harness 桌面版和 DSH CLI 的 Windows 用户，退出 Harness，解压上方 Windows 安装包，双击 **install-desktop.cmd**，再启动 Harness。保留解压目录。

如果下载的是单独的 .tgz 文件，在下载目录执行

```powershell
dsh plugin --profile desktop add ./Knowledge-Accelerator-0.4.0.tgz
```

也可以在对话里输入「调用 flow_canvas 的 open 打开画布」。点击左侧会话即可返回聊天。

## 版本与源码

- **画布 v0.4.0** 新增四项顶层导航、数据要求和实测摘要。已在 Windows 的 DSH 0.3.0-rc.2 验证。[版本说明](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/tag/v0.4.0) · [画布源码](canvas/) · [论文方法图技能](canvas/skill/)
- **旧版知识图谱 v0.9.0** 使用独立版本序列。根目录的旧工程仅供回查，开发新版请进入 canvas 目录。[旧版文档](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/tree/v0.9.0) · [旧版下载](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/tag/v0.9.0)

## English

Knowledge Accelerator is an interactive paper reader for DeepSeek Harness. Explore the ReX and ResNet examples, expand individual algorithm steps, trace downstream dependencies and compare predicted edges with ground truth. The Otsu walkthrough illustrates dependencies only.

[Download the latest release](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/latest). On Windows, exit Harness, extract the Windows ZIP, run **install-desktop.cmd** and restart Harness. Open Knowledge Accelerator from the Harness sidebar. Keep the extracted folder in place. The current plugin lives in [canvas/](canvas/).
