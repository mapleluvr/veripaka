# Veripaka 自动化首版实现记录

日期：2026-10-16。范围与批次见[实施计划](AUTOMATION_V1_PLAN.md)，公开用法见[自动化说明](../automation.md)和随 Skill 分发的[脚本指南](../../skills/veripaka/references/automation.md)。本记录描述本轮实际实现和检验，不替代跨任务体验质量或长期成本评价。

## 实现与交付

首版以 npm / Pi 包交付：`veripaka/core` 的 ESM 与类型声明、CLI、Skill 及包内参考、HTTP 和浏览器示例。流程保存为普通 `flow.mjs` 和说明；运行、参照、比较与导出拥有独立目录。

| 部分 | 本轮结果 |
| --- | --- |
| 运行 | 普通 JSON 输入与快照、并发步骤和实例关联、说明、JSON / 二进制文件、外部文件导入、终态保护 |
| 生命周期 | 协作取消、登记资源的逆序清理、逐项清理错误、记录写入错误；不自动重试业务操作 |
| 参照 | 选定位置的独立副本、输入与来路、目录不覆盖及不重叠、文件身份校验 |
| 比较 | 按观察 ID 对应、选定位置、JSON / 文本 / 字节方法、普通模块方法、派生文件关联、缺失与不兼容等逐项状态 |
| 外部程序 | executable / argv 调用、无 shell、有界 stdout / stderr、非零退出、启动失败、时限、取消与清理状态 |
| 脚本与 CLI | `defineFlow`、输入解析、直接调用与文件执行、源码摘要；新建、运行、检查、参照、比较和选定导出 |
| 使用指导 | README、设计、阶段及包内参考接到实际入口；既有明确验证继续保有自己的冻结和证据契约 |

代码按职责分在 `src/core/`；CLI 绑定位于 `src/cli/automation.ts`。具体工具与比较库直接导入，没有两套 Provider 注册体系。可读格式使用 `veripaka.activity/v0`、`veripaka.reference/v0`、`veripaka.comparison/v0`。

## 环境与回归

环境为 Windows、Node v24.15.0、本机 Chrome；PNG 比较使用示例依赖 Playwright、pngjs 与 pixelmatch。没有据本轮结果宣称 Linux / macOS 行为已经验收。

最终串行执行：

```text
npm run typecheck
npm test
```

Typecheck 通过；65 项测试，64 通过、0 失败、1 跳过。跳过项是 POSIX 继承管道的子进程时限情形，Windows 的管道关闭行为不同。实际 Windows 子进程取消、超时和清理另有测试；原有 Node 验证、源码漂移、旧结果替入、互斥和取消回归保持通过。

新增消费端检查覆盖：输入被 JSON 悄悄改变的拒绝、记录错误被捕获后的保留、终态后的副作用保护、并发与文件导入、参照独立寿命、未配对文件的完整性、比较选择和算法错误、带原错误的检查与导出、实时读取、中断材料、外部程序、公开 CLI 及源码目录直接运行。带 cause 的错误保留有界原因链和字符串错误码，循环 cause 不会导致记录陷入循环。

## 实际安装与两条流程

`npm run smoke:automation -- --offline` 已实际执行。它构建并打包，在新消费项目离线安装 tarball 与浏览器示例依赖，核对包内 Skill 和参考字节，再走公开 launcher：

1. 生成流程、两次运行、选参照、比较输入变化。
2. 选定导出，删除源目录，重新检查导出内容。
3. HTTP Flow 两次采集并用 JSON 方法比较。
4. 浏览器 Flow 实际打开页面、操作和截图，再由独立进程用模块方法比较。
5. 消费项目编译公开类型，复制后端对象并执行原有冻结验证。

| 实验 | 实际结果 |
| --- | --- |
| 生成脚本保存不同输入 | 1 处变化；初始模板本身只保存输入，不代表完成软件体验 |
| HTTP 同条件重跑 | 4 个观察位置，0 处差异 |
| 浏览器同条件重跑 | 2 个观察位置，0 处差异 |
| 将按钮颜色改为 `#be123c` | 2 处差异，各 5,157 个变化像素 |
| 浏览器路径设为无效后，仅比较旧截图 | 正常完成，证明本次比较不重新启动浏览器 |
| 包内旧 Node 验证 | `scoped-pass`，2 项检查，`sync` 仍未覆盖 |

直接读取了保存后的差异 PNG，突出变化位于按钮区域。视口变化的不兼容、默认状态变化和省略持久化写入分别由真实示例回归检查。

包通过文件清单排除本地活动、临时数据和历史 evidence。开发侧的浏览器依赖由消费项目显式安装，core 不将其作为必需运行依赖。搬运记录保留选择和来源，选择不等于脱敏。

## 一次安装后模型试用

使用指定的 `Mapleluv-ChatCompletions/deepseek-flash:max`，未更换模型配置。Pi 记录的响应路由为 `cb/deepseek-v4.1-flash`；请求、模型标识与原始事件分别保留。会话使用安装后的 Skill，在已经准备依赖和示例服务的独立消费目录中编写脚本。

复核原始工具事件，确认模型实际读取包内 `SKILL.md` 和 `references/automation.md`。它创建新的 `flows/settings-contract/flow.mjs` 及说明，执行真实 HTTP 的读取、无效值提交、读取、保存、再读和重建服务实例后的读取；没有修改被测服务。

对模型产物独立读取和检查：三次采集、两次比较均有完整文件，执行和清理完成，私有数据已删除。六个位置同输入重跑为 0 处差异；改为 `light` 后，`save-response`、`after-save`、`after-restart` 三处变化。服务源码摘要与仓库原文件一致。

原始会话为 60 次工具调用，最终 `agent_settled`。期间出现一次 provider 500，Pi 在同一配置下恢复，原始错误未从统计中删除。会话结束本身不作通过依据，上述产物复核另存 `model-review.json`。

这是一条在熟悉对象和准备环境中的使用样本。没有据此认证开放路径探索、跨领域迁移或长期净收益；没有进行同任务的无 Veripaka 成本对照，也没有账单测量。

## 反馈与未掩盖的失败

独立安装第一次暴露图片模块只有命名导出，统一 CLI 不能加载。将真实 CSS 变化测试改为公开 `compare --method <module>` 后复现，再补齐默认导出；原失败日志保留。

源码目录直接运行暴露后端独立 `package.json` 隐藏仓库自引用。新增直接运行回归复现；示例内的小型 SDK 解析辅助在安装环境使用公开导入，在源码环境读取同一个 ESM 导出。没有要求用户为开发安装自己，也没有改变 core 的公开入口。

一次与安装验收并行的完整回归中，HTTP 示例出现 `fetch failed`，该次执行为失败，未生成参照。测试 fixture 按原清理规则删除，保留下来的是失败日志，不能补造该次现场。随后 150 次隔离运行未复现，最终串行回归和安装烟测通过；本轮没有确定那次请求的底层原因，也没有用自动重试掩盖它。另修正已确认的诊断信息丢失：工具异常的 cause 和错误码现在能进入记录，并有单独回归。

主动 LSP 探测与 Typecheck 未发现新的类型错误；部分服务器对无诊断文件不能确认覆盖。已有通用风格和复杂度提示不等同功能验收。子进程调用规则和字符串排序规则在核对接口及真实调用后标记为误报；历史 Python evidence 的诊断未通过改写历史材料消除。

## 本地材料与再次运行

修改前 663 个文件与摘要保存在：

```text
.temp/full-core/20261016-161250/before/
.temp/full-core/20261016-161250/worktree-before.json
```

本轮材料目录为 `.temp/full-core/20261016-161250/`：红测试、安装首次失败、`tests-final.log` 的 HTTP 失败、`tests-serial.log` 的最终回归、`http-stress-summary.json`、`installed-summary.json`、`model-review.json` 和各检查脚本均按原内容保留。

模型原始事件在 `.temp/pi-smoke/automation-v1/attempt-LHwtax/`。当时消费项目是 `.temp/full-core/20261016-161250/consumer-1792140379215/`，模型源码和活动在其 `flows/settings-contract/` 与 `.veripaka/activities/settings-contract/`。

可重复安装烟测的源码是 [scripts/automation-smoke.mjs](../../scripts/automation-smoke.mjs)，每次新建 `.temp/automation-smoke/<timestamp>/`，保存 `calls.json`、`summary.json`、tarball、消费项目、截图与差异图。它不调用模型；有浏览器和依赖来源时执行 `npm run smoke:automation`，缓存齐全可加 `-- --offline`。本地材料不随 npm 包分发，清理 `.temp` 前按需要另行保存。
