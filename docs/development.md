# veripaka 开发与运行说明

本文说明构建、安装、过程材料、Node 断言验证及运行恢复。产品的用途、行为与接口见[当前预期](state/README.md)，当前工作见 [OVERVIEW](OVERVIEW.md)，文档分工见[维护说明](maintaining-docs.md)。

## 本地开发

使用 Node.js 24.x 与 npm，版本范围以 [package.json](../package.json) 为准。从公开仓库取得源码：

```sh
git clone https://github.com/mapleluvr/veripaka.git
cd veripaka
npm ci
npm run typecheck
npm test
```

`npm test` 先构建，再运行仓库测试；仅构建使用 `npm run build`。浏览器回归使用本机 Chrome/Chromium，可设置 `VERIPAKA_BROWSER_EXECUTABLE` 指定路径；安装与示例见[浏览器流程](../examples/browser/README.md)。这些流程不需要模型服务。Windows / Node 24 的历史运行条件及证据见 [S1 记录](implementation/S1_EVIDENCE_CHECKPOINT.md)。

完整安装烟测使用 `npm run smoke:automation`：构建、生成真实 tarball，在独立消费目录安装，检查生成脚本、HTTP、浏览器截图、事后比较、公开类型、选定导出和旧 Node 验证。需要本机浏览器与 npm 依赖来源；缓存齐全时可用 `npm run smoke:automation -- --offline`。原始调用与结果保存在 `.temp/automation-smoke/<timestamp>/`，与模型试用分别进行。

## 提交与打包

仓库目录分工见[根 README](../README.md#仓库布局)，可执行检查入口见[脚本说明](../scripts/README.md)。源代码、测试、Skill、说明和用于复用的流程进入版本管理；构建产物、依赖、tarball、本地活动与实验备份由 `.gitignore` 排除。

- `.veripaka/config.json` 可保存不含凭据的共享方法库指针，其他本地运行内容默认忽略。
- `.env`、本机权限设置和会话目录保持本地；共享环境模板使用 `.env.example` 等文件名，不填写真实凭据。
- 截图、日志和参照不按文件扩展名一概忽略。示例先输出到 `.veripaka/`；确实需要复用的文件可另存方法目录，审阅输入、图像和记录后提交。
- `docs/implementation/evidence/` 是已有清单约束的历史档案，保留原字节及路径，不在清理时删除或重新格式化。新的临时实验使用 `.temp/`。

准备提交时查看完整新增文件和差异，检查具体文件的忽略规则：

```sh
git status --short --untracked-files=all
git diff --check
git check-ignore -v .veripaka/activities/example/record.json
```

按改动运行相应检查：代码和执行契约运行 typecheck 与回归；打包或安装入口变化再运行实际安装烟测；文档检查链接和命令。npm 包携带公开运行代码、Skill、指南、脚本和示例，排除本地运行及原始 evidence，logo 仅携带 README 使用的图片。用 `npm pack --dry-run --json` 查看实际文件清单。GitHub 公开仓库是源码获取与协作入口，构建、打包和独立项目安装按下面步骤进行。

## 本地打包与安装

从源码生成 tarball：

```sh
npm pack
```

在独立项目中安装实际生成的文件：

```sh
npm install --ignore-scripts --no-audit --no-fund /absolute/path/to/veripaka-0.1.0-alpha.1.tgz
```

Agent 按宿主支持的方式加载 `node_modules/veripaka/skills/veripaka/SKILL.md`，并使用宿主提供的脚本执行与操作工具。普通程序可以直接导入 `veripaka/core`，或调用 `node node_modules/veripaka/dist/src/cli/main.js`。Skill、core 和 CLI 不依赖特定 Agent 宿主。

包携带参考文件和相对 launcher。安装检查使用真实 tarball 和独立目录，核对正文、参考与包内 `dist/src` 的路径；模型试用另行复核实际读取的文件、工具调用及留下的产物。

### Pi 接入示例

Pi 可以在目标项目中声明已安装的包：

```sh
pi install ./node_modules/veripaka -l --approve
```

该命令在项目的 `.pi/settings.json` 中声明包。`--approve` 表示信任本次读取的项目配置，应在审阅后使用。`pi install` 是包管理命令，不混入会话隔离参数。

也可以直接加载源码中的 Skill，在目标项目目录启动：

```sh
pi --skill /absolute/path/to/veripaka/skills/veripaka/SKILL.md
```

在 Pi 中使用 `/skill:veripaka <委托>` 显式展开正文。日常活动保留需要的工具与扩展；`--no-extensions` 会影响发现和加载的扩展，也会影响依赖这些扩展的工具，适用于有意隔离的 Pi 测试场景。其他宿主按各自的约定加载 Skill，无需使用 Pi 的命令或配置。

## 活动与材料

Agent 和宿主工具在 `.veripaka/activities/<unique-id>/` 组织本地活动，短记录关联路径、动作、观察、比较及相关文件。使用不同活动目录避免覆盖；按项目约定配置忽略规则、权限和保留周期。

先选适合当前任务的工具，再按其公开接口操作和采集。截图、trace、状态读数和日志可以留在独立制品目录，记录中提供可解析的位置。各工具管理资源和输出的方式沿用其约定，记录中将相关操作与输出关联。

长期参照保存到方法库的 `references/`，或使用独立、稳定且可访问的制品引用。选择时保留来源、条件、内容身份和理由；运行目录清理不删除正在使用的参考。导出按范围选取材料，检查凭据、个人数据、本机路径与派生处理。

明确验证的 `.veripaka/runs/` 由 CLI 管理。活动记录可以引用 run 和 result，但不手写或覆盖机器计划、执行事件和判定来伪造关联。

## 重复执行一段操作并比较

普通脚本从 `veripaka/core` 导入 `defineFlow`、运行、文件保存、参照、比较及外部程序接口，直接组合已有工具。CLI 提供 `flow new/run`、`reference create`、`compare` 和 `activity inspect/export`，使用新目录保存结果。公开类型、参数、产物格式和资源归属见[自动化开发说明](./automation.md)及其包内参考。

[HTTP 设置流程](../examples/backend/automation/README.md)采集服务响应，[浏览器流程](../examples/browser/README.md)执行实际页面操作并截图。采集与比较各有独立记录；比较可以在另一个进程中读取旧文件，不再次操作软件。参照具有独立寿命，差异保留自己的含义。

需要验证明确要求时，采用下面的 Node command 路径。活动记录可以同时引用流程比较和断言结果，分别说明它们实际支持什么。[首轮脚本记录](implementation/AUTOMATION_SCRIPT_DRAFT_2026-10-16.md)保留当时接口与结果；后续接口使用本节链接的说明。

## Node command 验证

这条路径使用 local checkout、显式启用的 Node-test command，以及唯一命名的顶层测试。项目原有框架拥有发现、执行和断言，veripaka 将原生事件关联到冻结检查。

从源码调用：

```text
node <veripaka-repository>/dist/src/cli/main.js --project <project-directory> <command> --json
```

从安装后的 Skill 调用：

```text
node <skill-directory>/../_shared/run-veripaka.mjs --project <project-directory> <command> --json
```

相对 launcher 从 Skill 所在目录解析，不依赖全局 PATH。`--input` 相对于 `--project` 解析。

### 阅读、创建与选择

| 命令 | 作用 |
| --- | --- |
| `init` | 创建不覆盖已有文件的项目验证入口、绑定配置和本地忽略规则 |
| `recipe new <id>` | 创建断言方法草稿 |
| `recipe list` / `recipe show <id>` | 列出或读取方法 |
| `recipe lint [id]` | 检查结构与引用，不执行产品行为或认证方法质量 |
| `find <query>` | 检索本地 Recipe 元数据与正文，提供绑定提示 |

先读取目标项目的 `docs/verification/README.md`，或显式 `corpusRoot` 对应的入口。脚手架需要补充：

1. `project.yaml` 中的对象、声明源码范围与获授权启用的命令。
2. Recipe 的适用条件、必需 claim、expected/source、测试文件与唯一顶层测试名。
3. 操作、清理、误导性通过情形与不覆盖范围。
4. 输入文件中的问题到 claim 映射，保留未覆盖问题。

判据有明确来源，正文引用它而不另维护一份容易漂移的阈值。检查正常对象和破坏相关真实行为的对象，保留方法成立的条件；一次业务通过不自动晋级方法。

### 准备与运行

```text
apply <recipe-or-profile> --input <project-relative-file> --json
run <returned-run-id> --json
```

`apply` 只生成冻结计划，不执行测试。`run` 执行已启用的绑定、采集原生测试事件并汇总。绑定采用 executable、argv 与 cwd，不从 Markdown 代码块提取命令。

使用[后端示例](../examples/backend/docs/verification/README.md)时，选择 `backend`，输入为 `verification-input.json`。运行拥有私有数据目录和动态回环端口，结果保留跨设备同步等未覆盖目标。

### 读取结果

stdout 是 `veripaka.cli/v0` JSON，包含 `ok`、`command` 及 `data` 或 `error`。读取对象、逐项检查、`kind`、`verdict`、`verdictBasis` 和未覆盖目标，不仅判断退出码。

| 退出码 | 含义 |
| --- | --- |
| `0` | 管理操作完成，或明确验证在声明范围内通过 |
| `1` | 必需检查存在有效断言失败 |
| `2` | 请求、配置或命令使用错误 |
| `3` | 不能完成判定，或取消请求、仅采集等非最终状态 |

`scoped-pass` 仅覆盖声明且实际检查的范围。原生事件必须与冻结测试文件和顶层测试名匹配，零用例、全 skip、缺失检查或只打印 PASS 都不构成通过。更多观察可以留下，但不静默改变本次必需集合。

## 取消与恢复

以下参数加到所使用的 CLI 或 Skill launcher 后，始终指向原项目。

### 协作取消

```text
run cancel <run-id> --json
```

请求返回 exit `3` 和 `cancellation-requested`，只表示请求接收。原运行者持有执行锁并负责清理自己的进程树；等待其终态，检查相应 `execution.json` 的 `cleanup`。

未开始或已终态的运行拒绝取消；竞态下原运行可能已完成。不要用强杀 CLI 或删除锁替代协作取消。强杀后需要核实锁、进程和实际副作用，再决定恢复。

### 仅采集与手动完成

正常 `run` 自动采集和汇总。恢复或测试时可以分开：

```text
run <run-id> --capture-only --json
run finalize <run-id> --json
```

`--capture-only` 返回 exit `3` 和 `captured-not-finalized`，不是通过。`run collect <run-id> --input <file>` 接收导入观察，不把调用者 JSON 变成本次受管执行证据。

### 锁、漂移与完整性

同项目受管执行互斥。恢复疑似过期锁前，检查 `.veripaka/locks/execution/owner.json` 及其拥有的进程；不能仅凭锁龄抢占。清理状态未知时先查明资源，不恢复旧通过。

源码、测试、方法、输入或配置改变后重新 `apply`，不修改旧计划绕过漂移。终态再次读取时检查当前完整性。声明源码域不是自动依赖分析，源码与实际服务的关系需要按对象建立；仅有 URL 或 Git HEAD 不足以证明运行了当前 checkout。

项目锁不覆盖所有共享桌面或跨项目资源。路径检查、摘要和约定也不构成 OS 沙箱，不能防御相同系统权限下的恶意篡改。

## 仓库 E2E 模型约定

本节用于仓库实现检验，不是普通活动的模型选择或启动模板。模型会话使用操作者指定的配置：

```text
pi --model Mapleluv-ChatCompletions/deepseek-flash:max --no-extensions --no-session --print <task>
```

不添加 `-e`，不回退模型。凭据保留在 provider 配置中。按任务显式提供必要的工具入口；测试隔离与日常体验的配置分别安排。需要隔离 Skill 时使用 `--no-skills --skill <installed-path>`，显式展开正文使用 `/skill:veripaka`。

访问和传输故障记录每次尝试，适当退避并充分重试。重放可能有副作用的调用前确认清理状态。功能或行为失败另行调查，不作为传输重试，也不重跑到绿后丢弃失败样本。

图像能力以实际输入检验。单次错误不构成能力缺失的结论；重复同一路径，并用真实图像直接读取探测，分辨模型、传输与工具问题。历史 S1 的 `:high` 配置按原记录保留。

烟测脚本：

```text
node scripts/pi-smoke.mjs <consumer> <pi-cli.js> <label> [task-file]
```

脚本固定使用 `:max`，每次调用创建独立尝试目录，保留提示、Skill 字节、参数、原始事件和错误。不传 `task-file` 时执行冷复用任务；传入时按任务文件安排操作。终态表示需要结合记录复核，不认证活动质量或方法有效性，也不自动重放。
