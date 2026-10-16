# 设置服务示例

本地 HTTP 服务提供 `GET /settings` 和 `PUT /settings`，接受 `light`、`dark` 两种主题，将设置写入调用方提供的数据目录。行为约定见 [behavior.md](docs/behavior.md)，实现见 [server.mjs](src/server.mjs)。

可以用它体验两种工作方式：

- [白盒自动化流程](automation/README.md)：操作服务并记录四个观察位置，建立独立参照，重复运行后比较实际响应。变化本身作为结果保留。
- [明确断言的方法](docs/verification/README.md)：用项目原生测试检验非法输入拒绝和重启后保留设置。冻结计划、执行证据及局部结论沿用验证协议。

两者使用同一实际服务，操作在独立数据目录和动态回环端口上完成。默认输出保存在 `.veripaka/`；脚本关闭本次创建的服务并清理私有数据。这里的“重启”是关闭实例，再用同一目录创建新实例，其他恢复条件应另行安排。

从仓库根目录构建后，按所选说明运行。Node 原生测试位于 [tests/settings.test.mjs](tests/settings.test.mjs)，Recipe 与项目绑定在 [docs/verification/](docs/verification/README.md)。
