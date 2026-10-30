# 将重复操作保存为白盒脚本

当一段操作和观察值得反复执行时，将它写成项目里的普通 ESM 源码。脚本直接调用工具、库和已有程序；`veripaka/core` 保存运行与文件关系，帮助选择参照、再次比较和搬运结果。循环、条件、等待和恢复由源码表达，稳定流程执行时不逐步调用模型。

本指南中的命令接在 `node <package-directory>/dist/src/cli/main.js --project <project-directory>` 后。CLI 已加入 PATH 时也可使用 `veripaka`；加载 Skill 的宿主还可调用包内相对入口 `node <skill-directory>/../_shared/run-veripaka.mjs --project <project-directory>`。这些入口不要求使用特定 Agent。路径相对于项目解析；脚本入口和比较模块位于项目内，输入输出目录按调用参数选择。

## SDK 入口

```js
import {
  defineFlow, runFlow, runFlowFile, withRun,
  createReference, compareCollections,
  inspectCollection, exportCollection,
  jsonValues, textValues, byteValues, runCommand,
} from 'veripaka/core';
```

## 编写和运行

使用 `flow new docs/verification/flows/settings` 创建 `flow.mjs` 和说明文件。生成的初始脚本只保存输入；将它替换为真实操作，说明起始条件、依赖、允许的副作用和清理方式。普通 probe 或 test script 可以只使用下述部分接口，无须整体迁移。

```js
import { defineFlow } from 'veripaka/core';

export default defineFlow({
  id: 'settings/1',
  title: 'Read settings through the public service',
  parseInput(value) {
    if (typeof value.url !== 'string') throw new Error('Provide a service URL.');
    return { url: value.url };
  },
  async run(run, input) {
    await run.step('read', async () => {
      const response = await fetch(`${input.url}/settings`, {
        signal: AbortSignal.any([run.signal, AbortSignal.timeout(5000)]),
      });
      await run.json('settings', {
        status: response.status,
        body: await response.json(),
      });
    });
  },
});
```

将输入保存在 JSON 文件中，使用新目录运行：

```text
flow run docs/verification/flows/settings/flow.mjs --input settings-input.json --output .veripaka/activities/settings-001
activity inspect .veripaka/activities/settings-001
```

省略 `--output` 时创建 `.veripaka/activities/<uuid>/`。输入解析在 `run` 之前进行，非法输入不进入操作函数。入口本身是受信任的 JavaScript，导入模块可能执行顶层代码；将业务副作用放进 `run`，使用前阅读源码。依赖由项目正常安装，TypeScript 先编译为可供 Node 导入的 ESM。

`defineFlow` 声明 ID、标题、可选说明、输入解析和执行函数。`runFlow(flow, options)` 直接执行已导入的入口，`runFlowFile(file, options)` 读取文件并记录入口摘要；两者使用相同运行设施。摘要辨认入口文件，不冻结全部依赖或证明所接触服务来自当前源码。

## 保存步骤、文件和说明

也可以在原脚本中直接调用 `withRun({ directory, scenario, inputs }, async run => { ... })`。`scenario` 或 Flow ID 表达观察的共同含义；观察含义改变时修订 ID，重新选择适用的参照。

| 调用 | 用途 |
| --- | --- |
| `run.step(id, async () => value)` | 记录步骤开始、结束和错误，返回实际调用结果 |
| `run.json(id, value)` | 保存普通 JSON 值 |
| `run.file(id, bytes, options)` | 保存图片、文本或二进制内容 |
| `run.importFile(id, path, options)` | 复制外部文件，形成独立副本 |
| `run.note(message, data)` | 保存观察、选择或解释，关联当前步骤 |
| `run.onCleanup(id, async () => ...)` | 登记本次拥有资源的清理 |

`file` 和 `importFile` 可以指定 `mediaType`、`extension` 或不含路径段的 `filename`。返回值含 ID、绝对路径、相对文件位置、大小和 SHA-256。记录中的文件位置相对目录，整体搬运后仍可解析。

观察 ID 在一次运行内唯一，允许字母、数字和 `._:-`，首字符为字母或数字。使用有意义且跨运行稳定的 ID；循环中明确区分 `item-1.saved`、`item-2.saved` 等位置。同名步骤可以重复执行，各有实例编号。文件和说明关联实际步骤实例，并发步骤也分别关联。

输入、元数据、说明数据、JSON 文件和比较结果使用普通 JSON。`undefined`、非有限数字、BigInt、循环对象和会被序列化悄悄改变的对象会被拒绝；缺失字段直接省略。凭据和会话对象留在调用端，避免写入运行记录。

等待全部异步操作后再返回。运行终态后，上下文拒绝写入、步骤和清理登记。记录写入错误保留在 `recording.errors` 中；最后记录也无法写入时，调用报错，已经产生的副作用和文件不会自动重做或撤销。

## 资源、取消和外部程序

创建服务、浏览器或私有目录后立即登记清理；借用的资源只清理本次拥有的部分。清理按登记逆序执行，一项失败仍尝试其余项，错误各自保存。操作完成与清理完成分别记录。

CLI 将 SIGINT、SIGTERM 转为协作取消。脚本向工具传递 `run.signal`，并设置适合调用的超时。步骤在进入和返回时检查信号，已产生的输出仍可保存。强制终止、恢复共享桌面或安全续跑需要按具体工具与副作用判断；core 不自动重试操作。

外部程序可直接调用，也可使用 `runCommand` 保留有界输出和进程结果：

```js
import { runCommand } from 'veripaka/core';

const result = await runCommand(run, {
  id: 'probe',
  executable: process.execPath,
  args: ['probe.mjs'],
  cwd: projectDirectory,
  timeoutMs: 30000,
  maxOutputBytes: 1024 * 1024,
});
await run.note('Probe outcome', { status: result.status, exitCode: result.exitCode });
```

调用不启用 shell，参数按数组传入。stdout、stderr 以文件保存，进程结果记录退出码、信号、PID、清理状态和输出引用。`completed` 表示程序已结束，非零退出码由脚本按程序含义处理；另有 `spawn-error`、`timed-out`、`cancelled`、`output-limit`。默认时限 30 秒，合计输出上限 2 MiB。限制和取消尝试结束本次进程树，无法确认时保存 `unknown` 并报告清理错误。

## 选择参照

检查实际采集后，显式保存选中的例子：

```text
reference create .veripaka/activities/settings-001 --output docs/verification/references/settings-v1 --reason "Example captured before changing feedback"
```

`--ids settings,other` 可选取部分观察。库接口为 `createReference({ from, to, ids, reason })`。参照保存独立文件副本、来源记录摘要、输入、环境和选择理由。源运行需结束；失败运行中已取得的部分也可以选取，原执行状态继续保留。

目录必须新建，不能与源目录相互包含。参照更新通过新目录和显式选择进行。选择一份截图或状态作为比较起点，不认证其正确性。

## 重新比较

```text
compare .veripaka/activities/settings-002 --reference docs/verification/references/settings-v1 --output .veripaka/activities/settings-analysis --method json
```

内置 `json` 比较 JSON 值、忽略对象属性顺序；`text` 严格读取 UTF-8、不做归一化；`bytes` 比较原始字节。可用 `--ids` 选择位置。比较独立执行，源操作和浏览器不必仍在运行。

图片或领域比较以普通模块提供，`--method <project-relative-module.mjs>` 加载默认导出或 `method`：

```js
export default {
  id: 'my-images/1',
  options: { threshold: 0.1 },
  async compare(before, after, { run, id }) {
    const difference = await compareImages(before.path, after.path);
    if (difference.image) {
      await run.file(`${id}.diff`, difference.image, {
        mediaType: 'image/png', extension: 'png',
      });
    }
    return {
      status: difference.changed ? 'different' : 'unchanged',
      details: { pixels: difference.pixels },
    };
  },
};
```

`compareImages` 由模块自己的依赖提供；参数和记录保持一致，算法含义改变时修订方法 ID。无法按该方法比较时返回 `incompatible`。库调用为 `compareCollections({ current, reference, directory, method, ids, signal })`。

core 按观察 ID 配对，核对双方记录、文件摘要和类型，再调用方法；步骤顺序和文件名不决定对应关系。新增、缺失、类型不兼容和比较失败分别保留。某处失败不掩盖其他位置的结果；操作中断但已结束的运行也可比较已取得的部分。

| 比较状态 | 含义 |
| --- | --- |
| `completed` | 选定位置均完成比较，`changed` 是出现差异的位置数 |
| `partial` | 存在缺失或不兼容，保留逐项结果，不给总体变化数 |
| `failed` | 记录、文件或算法调用出错，保留错误和可用结果 |

差异与符合开发意图的判断分别表达。比较完成并发现变化仍是已完成的比较。需要明确断言时，采用[Node 验证路径](node-verification.md)或项目已有检查。

## 产物、检查和分享

```text
<flow-directory>/
  flow.mjs                  # 普通可审阅源码
  README.md                 # 用途、条件、依赖、副作用、清理
<run-directory>/
  record.json               # veripaka.activity/v0
  artifacts/                # 文件、输出和派生结果
<reference-directory>/
  reference.json            # veripaka.reference/v0
  artifacts/                # 独立参照副本
<comparison-directory>/
  record.json
  artifacts/comparison.json # veripaka.comparison/v0
```

运行记录包含输入、环境、元数据、步骤、说明、文件以及执行、记录和清理状态。比较结果包含方法及参数、双方记录摘要、输入、所选位置和逐项结果。JSON 记录是阅读和程序处理的共同入口。

```text
activity inspect .veripaka/activities/settings-analysis
activity export .veripaka/activities/settings-002 --output reports/settings-selected --ids settings
```

检查可读取进行中的运行及已写文件；参照、比较和导出使用已经结束的记录。导出复制选定文件及记录，不携带整个浏览器配置或临时数据目录。导出前核对全部声明文件的完整性，搬到别处后仍可检查。

选取文件不等于脱敏。记录和文件可能含输入、路径、输出与截图里的敏感内容，分享前阅读两者。摘要帮助发现意外变化，不是签名、权限边界或完整复现保证。

## 读取 CLI 状态

CLI 使用 `veripaka.cli/v0` envelope。`0` 表示请求工作完成，差异存在不改变这一含义；不完整的采集、清理、比较或完整性检查使用 `3`，参数与用法错误另行报告。读取 `data` 中的具体状态与文件，明确断言的退出码和结论继续按其指南解释。
