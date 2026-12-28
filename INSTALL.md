# 安装与更新 · Knowledge Accelerator 0.2.2

需要 DeepSeek Harness 桌面版和可用的 dsh 命令。先退出 Harness，更新前建议备份用户目录下的 .dsh-flow-canvas/canvas.json。

## Windows

从 [最新发布](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/releases/latest) 下载 Windows ZIP，解压到固定目录。双击 install-desktop.cmd，确认安装成功再启动 Harness。脚本与 tgz 需要放在一起。请保留整个解压目录。

## 命令行

只下载 Knowledge-Accelerator-0.2.2.tgz 时，在文件所在目录执行

```powershell
dsh plugin --profile desktop add ./Knowledge-Accelerator-0.2.2.tgz
```

重新启动 Harness 后，输入「调用 flow_canvas 的 open 打开画布」。如果之前的标签页显示断开，请使用新打开的页面。

## 卸载

退出 Harness，运行 `dsh plugin --profile desktop remove dsh-flow-canvas`。本地画布数据会保留。

[旧版知识图谱安装说明](https://github.com/8yfm8qvsnr-cyber/Knowledge-Accelerator/blob/v0.9.0/INSTALL.md)
