# veripaka 开发与安装

本文说明本地构建、安装、打包和仓库模型验收配置。编写、运行和比较见[自动化脚本指南](../skills/veripaka/references/automation.md)，Recipe、冻结验证和运行恢复见[Node 验证指南](../skills/veripaka/references/node-verification.md)。产品的用途、行为与接口见[当前预期](state/README.md)，当前工作见 [OVERVIEW](OVERVIEW.md)，文档分工见[维护说明](maintaining-docs.md)。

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
