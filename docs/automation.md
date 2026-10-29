# 从普通脚本使用 veripaka core

veripaka 将值得重复的操作和观察保存为白盒源码。脚本直接调用工具与比较函数，core 提供运行记录、文件、独立参照、外部程序调用和结果搬运。稳定流程直接执行，Agent 根据运行材料理解变化并维护流程。

core 与 CLI 可以由普通程序直接调用。Agent 按宿主支持的方式加载 Skill 并调用脚本；Pi 接入是[安装指南](development.md#pi-接入示例)中的一个例子。

**完整 API、CLI 与文件约定见包内[自动化脚本指南](../skills/veripaka/references/automation.md)**。这份指南随 Skill 分发，安装后的 Agent 可以在同一位置读取。

## 公开入口

```js
import {
  defineFlow, runFlow, runFlowFile, withRun,
  createReference, compareCollections,
  inspectCollection, exportCollection,
  jsonValues, textValues, byteValues, runCommand,
} from 'veripaka/core';
```

`defineFlow` 声明普通 ESM 入口，`runFlow` 直接调用它，`runFlowFile` 从文件运行并记录入口摘要。已有脚本可只用 `withRun` 保存关键材料，逐步采用其他设施。TypeScript 使用公开类型，编译后运行 ESM；core 与 CLI 均面向 Node 24。

| 层面 | 文件与职责 |
| --- | --- |
| 可复用流程 | `flow.mjs` 与说明；表达操作、等待、分支、采集与清理 |
| 运行 | `record.json` 与 `artifacts/`；记录本次发生的步骤与输出 |
| 参照 | `reference.json` 与独立文件副本；保留来源与选择理由 |
| 比较 | 新运行及 `artifacts/comparison.json`；保存方法、参数、对应关系和差异 |
| 搬运 | 选定文件与记录的独立副本；搬离原目录后可检查 |

脚本和比较方法直接导入普通工具或库，不按 Actions / Verification 另建两种 Provider 注册体系。文件摘要用于辨认变化；明确验证继续使用自己的冻结范围与执行证据协议。

## 从 CLI 使用

以下命令从仓库构建后的 CLI 调用；安装包也提供 `veripaka` 和相对 Skill launcher：

```text
node dist/src/cli/main.js flow new docs/verification/flows/example
node dist/src/cli/main.js flow run docs/verification/flows/example/flow.mjs --output .veripaka/activities/example-first
node dist/src/cli/main.js activity inspect .veripaka/activities/example-first
node dist/src/cli/main.js reference create .veripaka/activities/example-first --output docs/verification/references/example-v1
node dist/src/cli/main.js flow run docs/verification/flows/example/flow.mjs --output .veripaka/activities/example-second
node dist/src/cli/main.js compare .veripaka/activities/example-second --reference docs/verification/references/example-v1 --output .veripaka/activities/example-analysis --method json
```

生成的初始脚本只保存输入。实际使用前，将它改写为有意义的软件操作，补齐输入与环境条件，再检查采集并选择参照。运行、参照、分析与导出均使用新目录，拒绝原地覆盖。

## 两条实际流程

[HTTP 设置流程](../examples/backend/automation/README.md)使用真实服务，采集初始状态、写入响应、保存后读取及重启实例后的读取。入口是普通 Flow，组合命令可依次采集、选参照和比较。

[浏览器截图流程](../examples/browser/README.md)使用本机 Chrome/Chromium，打开页面、选择主题、点击保存并取得截图。Playwright、PNG 读取和像素比较位于示例侧；关闭浏览器后，可以只用旧文件重新分析。

两条流程共用运行、文件和参照接口，分别按业务需要使用 JSON 和 PNG 比较。出现差异时保留实际材料与方法参数，由开发语境解释；明确要求可连接[Node 验证](development.md#node-command-验证)。

## 开发与检验

用途、接口和条件见[当前预期](state/README.md)，当前工作见 [OVERVIEW](OVERVIEW.md)。仓库测试覆盖并发记录、资源归属、输入与文件错误、终态保护、比较失败、选定导出、真实外部程序及两条示例；独立安装与具体实验事实见[实施记录](implementation/README.md)。
