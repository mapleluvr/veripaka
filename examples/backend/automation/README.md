# 将设置操作保存为可重复执行的流程

这段脚本通过真实 HTTP 使用示例服务：读取初始设置，保存主题，重新读取，关闭并重新启动服务，再次读取。各处响应分别保存，后续运行与选定的参照比较。

[流程源码](capture.mjs)直接调用服务和 HTTP 接口，[JSON 比较](materials.mjs)使用普通比较函数；`veripaka/core` 提供运行记录、文件保存和独立参照。[命令入口](settings-flow.mjs)组合这些调用，操作与比较无需注册为两种 Provider。

## 从统一 CLI 使用

[流程源码](capture.mjs)默认导出 `defineFlow`。在仓库构建后，可从根目录直接运行：

```sh
node dist/src/cli/main.js flow run examples/backend/automation/capture.mjs --output .veripaka/activities/settings-cli-first
node dist/src/cli/main.js reference create .veripaka/activities/settings-cli-first --output .veripaka/references/settings-cli-v1
node dist/src/cli/main.js flow run examples/backend/automation/capture.mjs --output .veripaka/activities/settings-cli-second
node dist/src/cli/main.js compare .veripaka/activities/settings-cli-second --reference .veripaka/references/settings-cli-v1 --output .veripaka/activities/settings-cli-analysis --method json
```

这些目录直接包含 `record.json` 和 `artifacts/`。需要组合采集、保存参照和比较时，也可使用下面的示例命令入口。

## 建立参照，再次运行

使用 Node.js 24，在仓库根目录先安装依赖并构建：

```sh
npm ci
npm run build
node examples/backend/automation/settings-flow.mjs --output .veripaka/activities/settings-first --save-reference .veripaka/references/settings-example
node examples/backend/automation/settings-flow.mjs --output .veripaka/activities/settings-second --reference .veripaka/references/settings-example
```

安装后的脚本从 `veripaka/core` 取得同一接口。服务位置相对于脚本解析，路径参数相对于工作目录。每次运行使用独立数据目录与动态回环端口；结束时关闭服务、删除私有数据，保留采集文件。

参照包含响应文件的独立副本、输入、来源运行的记录摘要。删除首次运行目录后仍可比较。已有目录拒绝覆盖，参照与运行目录不能相互包含。需要更新时，新建参照目录并明确选择后续使用哪一份。本示例的输出默认留在被忽略的 `.veripaka/`；决定长期维护的参照可以另存到 `docs/verification/references/`，检查内容后再提交。

`--theme light` 调整写入值，默认值为 `dark`。`--service <module-file>` 选择另一份导出 `startService(dataDirectory)` 的模块；模块返回 `{ url, close }`，自行处理启动失败时尚未交出的资源。

## 源码中的流程

操作部分以普通 JavaScript 表达：

```js
await run.step('start', async () => { app = await startService(dataDirectory); });
await observe('initial');
await observe('save-response', 'PUT', { theme });
await observe('after-save');
await run.step('restart', async () => {
  await app.close();
  app = undefined;
  app = await startService(dataDirectory);
});
await observe('after-restart');
```

`observe` 请求服务，并调用 `run.json` 保存 HTTP 状态与响应内容。HTTP 错误也成为观察；连接或解析失败则记录步骤失败，保留之前的材料。单次请求最长等待五秒。

这里的重启是关闭实例，再以同一数据目录创建新实例。需要观察跨进程、部署或崩溃恢复时，调整相应操作与条件。

观察 ID 表达跨运行的对应关系，文件名和执行顺序可以变化。循环或分支需要为不同观察给出不同 ID，例如 `item-1.saved` 和 `item-2.saved`。修改 ID 的含义时修订流程的 `scenario`，或明确建立新的对应关系。

## 读取结果与再次比较

命令入口生成：

```text
<output>/
  summary.json
  capture/
    record.json
    artifacts/
      initial.json
      save-response.json
      after-save.json
      after-restart.json
  comparison/                 # 请求比较时创建
    record.json
    artifacts/comparison.json
```

采集记录包含输入、步骤、观察文件和执行、清理状态。比较有自己的记录，列出对应观察及前后值，并保留所用方法、参数和双方记录的摘要。

比较按 JSON 值进行，忽略对象属性顺序与文件排版，保留数组顺序、HTTP 状态和字段值。端口、时间和本机目录可以记录，但不混入业务响应的比较。

操作中断后，已取得的位置仍可比较。新增或缺失位置会分别列出，整体为 `partial`；文件缺失、摘要变化或比较出错为 `failed`。只有全部对应位置完成比较，才提供总体 `changed` 数量。

要在另一个进程中重新比较已有材料，使用新的结果目录：

```sh
node examples/backend/automation/compare.mjs --current .veripaka/activities/settings-second/capture --reference .veripaka/references/settings-example --output .veripaka/activities/settings-analysis
```

这次调用不启动服务，不重做操作，也不覆盖原采集或比较。

命令退出码 `0` 表示所请求的工作完成，出现差异仍可以返回 `0`。`1` 表示调用、执行、清理、参照保存或完整比较未完成。原始响应和具体状态比退出码提供更多信息。

例如，修改真实服务的默认主题后，`initial` 可以出现变化；省略真实持久化写入后，`after-save` 与 `after-restart` 都会不同。差异的含义结合开发意图判断。明确要验证“设置必须跨重启保留”时，可采用[断言测试](../tests/settings.test.mjs)和[验证方法](../docs/verification/README.md)。

## 复用与维护

已有 probe 或 test script 可以直接使用 core 保存关键材料，逐步补充稳定 ID、参数和清理。所有操作仍在源码中，重复执行不调用模型；流程怎样调整，由 Agent 或维护者决定。

运行器保存步骤和文件关联，不自动重试操作。SIGINT、SIGTERM 传为协作取消；HTTP 请求接收取消信号，脚本清理自己创建的服务与数据。强制终止或无响应的外部工具，需要结合实际资源检查现场。

服务入口摘要用于辨认文件，不冻结整个依赖树；活动记录也不产生冻结验证的通过结论。接口及资源归属见[自动化开发说明](../../../skills/veripaka/references/automation.md)。
