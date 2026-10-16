# veripaka

![veripaka](assets/logo/veripaka-title.png)

aka pi rev(iew)

![version: 0.1.0-alpha.1](https://img.shields.io/badge/version-0.1.0--alpha.1-6891dc)
![Node.js 24](https://img.shields.io/badge/Node.js-24-c9e3f9?logo=nodedotjs&logoColor=6891dc)
![Pi Skill](https://img.shields.io/badge/Pi-Skill-6891dc)

[快速开始](#快速开始) ｜ [在 Pi 中使用](#在-pi-中使用) ｜ [示例](examples/README.md) ｜ [文档](docs/README.md) ｜ [建设路线](docs/IMPLEMENTATION_PHASES.md)

Veripaka 帮助 Agent 实际使用软件，并将值得重复的操作和观察保存为白盒自动化脚本。

Agent 从软件用途和当前委托出发，形成体验路径，选择工具，实际操作并根据反馈调整。Skill 帮助作出这些选择，core 和 CLI 支持编写与执行普通脚本、保存文件、选择独立参照、重新比较和导出结果。稳定步骤以后直接运行，Agent 关注变化和需要判断的部分，减少反复安排操作、组织比较与整理过程的劳动。

computer-use 操作桌面、CDP 控制浏览器、使用 CLI 或 SDK、向服务发出请求，以及运行 `npm test`，都是接触软件的方式。选择取决于软件用途、活动情境和实际可用的工具。

## 从一段体验开始

以设置界面为例，Agent 可以打开页面，保存初始界面，修改主题，点击保存，离开后再进入。在相关操作后取得截图和状态；反馈也可能促使它停留、重试或换一种方式观察。

代码变更后，再经过相关路径，与先前记录比较。假设旧版本用弹窗显示保存结果，新版本改用按钮内反馈，局部差异就把这一变化暴露出来。

自动比较显示哪里发生了变化，Agent 或人结合开发意图理解它。原来的截图提供比较起点；新行为可能符合意图，可能值得继续观察，也可能比原描述更合适。

操作、反馈、状态和差异都可以帮助后来者理解软件。活动可以产生判断、测试或 Recipe，也可以留下尚待讨论的观察、中断和继续操作的线索。

## 一起工作的几部分

- **启发与路径**：从委托和软件用途出发，选择怎样进入、操作和观察，并根据实际经历调整。
- **工具与操作**：连接实际软件，完成点击、输入、命令或请求等操作，取得相应反馈。
- **参照与比较**：保存可再次取得的状态或过程，比较变化，保留比较条件和材料。
- **自动化与协作**：准备、操作、采集、重放、比较和判断可以采用不同程度的自动化，也可以由人与 Agent 共同参与。
- **过程与复用**：留下可回看、可接续的经历，将值得复用的部分整理为带条件和理由的方法。

Veripaka 使用 Pi 的会话、模型和工具权限，沿用项目已有工具与测试框架。开放观察、状态比较和明确验证可以根据活动需要共同使用。

## 快速开始

### 准备环境

从[公开仓库](https://github.com/mapleluvr/veripaka)克隆构建，需要 Node.js 24.x 与 npm，版本范围见 [package.json](package.json)：

```sh
git clone https://github.com/mapleluvr/veripaka.git
cd veripaka
npm ci
npm run build
```

构建后可直接加载 Skill，或将 `npm pack` 生成的包安装到目标项目；步骤见[开发与运行说明](docs/development.md#本地打包与-pi-安装)。

### 在 Pi 中使用

在目标项目目录启动 Pi，显式加载 Skill。将路径替换为实际仓库位置：

```sh
pi --skill /absolute/path/to/veripaka/skills/veripaka/SKILL.md
```

Windows 路径可以写成 `D:/Projects/veripaka/skills/veripaka/SKILL.md`；含空格时加引号。

进入会话后：

```text
/skill:veripaka 体验这个项目的设置功能。从实际入口展开路径，使用可用的操作和观察工具，留下过程，并与适当的参照比较。先描述实际经历和差异，再结合开发意图解释。
```

Skill 按需加载[路径与观察指导](skills/veripaka/references/strategy-discovery.md)。浏览器、桌面等能力由会话可用的工具提供；按工具自身的说明连接和使用。日常体验保留所需工具和扩展，`--no-extensions` 用于需要隔离扩展的测试场景。

`--skill` 使 Skill 可用，`/skill:veripaka` 显式展开正文。操作授权来自任务与宿主，方法文件和参考材料不会自行授予权限。

### 将重复流程写成脚本

Agent 用普通 JavaScript 将值得重复的操作保存为白盒脚本。`defineFlow` 声明入口，`flow run` 执行；`veripaka/core` 关联步骤、输出、参照和比较结果。已有工具和测试继续承担具体工作，循环与分支留在源码中。

```sh
node dist/src/cli/main.js flow new docs/verification/flows/example
```

生成的脚本只保存输入。补入真实操作后，使用 `flow run <file.mjs>`，检查采集，再以 `reference create` 选择参照；后续运行使用 `compare` 比较，`activity inspect/export` 检查或选定导出。

[HTTP 设置流程](examples/backend/automation/README.md)与[浏览器截图流程](examples/browser/README.md)展示两种实际用法。采集和比较可以分别运行；比较旧截图不再启动浏览器，差异结合开发意图解释。API、命令及文件约定见[自动化开发说明](docs/automation.md)。

### 走一条明确断言的路径

已有明确要求时，可以使用项目 Recipe 和 CLI。仓库的[设置服务示例](examples/backend/docs/verification/README.md)通过真实 HTTP 请求和私有文件存储，检查非法主题拒绝及跨服务重启的持久化。

从仓库根目录执行：

```sh
node dist/src/cli/main.js --project examples/backend recipe lint --json
node dist/src/cli/main.js --project examples/backend find settings --json
node dist/src/cli/main.js --project examples/backend apply backend --input verification-input.json --json
```

`apply` 只准备冻结计划。从 JSON 的 `data.runId` 取得运行 ID，替换下面的 `RUN_ID`：

```sh
node dist/src/cli/main.js --project examples/backend run RUN_ID --json
```

`--input` 相对于项目目录解析，示例输入已在项目中。测试拥有自己的回环端口和临时数据目录，运行材料保存在 `examples/backend/.veripaka/runs/<run-id>/`。

读取逐项结果、结论范围和未覆盖目标，而不只看退出码。示例保留“跨设备同步”未覆盖；一次通过不会自动使两条 `trial` Recipe 晋级。CLI 协议、编写方法及取消恢复见[开发与运行说明](docs/development.md)。

## 留下过程与方法

项目的 `docs/verification/` 保存可审阅、可版本管理的方法与参照，`.veripaka/` 保存本地活动和运行材料。活动记录关联对象、操作、观察、比较与相关文件，便于另一个会话理解和继续。

Recipe 保存值得复用的路径或方法，说明何时考虑、想了解什么、怎样操作和观察、为什么有用，以及限制。已有项目测试可以直接使用；过程记录也可以供后续比较和继续操作。

明确验证有自己的要求：冻结检查范围，关联本次执行与实际对象，按判据形成局部结论。截图和观察可以作为过程材料保留，但不能仅凭文件存在就证明某项断言通过。参照、差异和判断保持各自的含义。

## 仓库布局

```text
src/core/           自动化 SDK，公开为 veripaka/core
src/cli/            CLI 入口；其他 src/ 子目录保留方法库与冻结验证
skills/             Pi Skill、随包参考和相对 launcher
examples/           HTTP 与浏览器流程、设置服务及明确断言示例
tests/              core、CLI、生命周期和实际示例回归
scripts/            安装烟测、证据检查与模型试用脚本
docs/               使用、设计、建设路线、提案与实施记录
assets/logo/        仓库图形资源
```

先从[示例索引](examples/README.md)选择一条流程；维护和验收入口见[脚本说明](scripts/README.md)。`docs/proposals/` 与 `docs/implementation/` 保留取舍及实测，`.claudes_proposal/` 只保留旧提案，现行使用入口在本文和文档索引。

`node_modules/`、`dist/`、`.temp/` 和本地 `.veripaka/` 输出由 `.gitignore` 排除，备份和实验记录保留在本机。需要版本管理的方法、脚本和选定参照放在项目方法目录；分享前检查其内容。仓库保留历史 evidence 的原始字节，npm 包排除这些档案，并仅携带 README 使用的标题图。

## 设计、建设与参与

[设计](docs/VERIPAKA_DESIGN.md)描述设施怎样协作，[建设路线](docs/IMPLEMENTATION_PHASES.md)组织实施与检验，[实施记录](docs/README.md#实施记录与历史)保存具体条件下的运行事实。

欢迎带来真实软件、体验路径、过程材料、比较方式和复用经历。正常变化、未决现象、中断与失败都有用途。讨论时尽量保留操作条件和相关材料，让他人可以接着工作。

```sh
npm run typecheck
npm test
```

修改执行、采集、比较或判定行为时，补充对应回归，并在独立项目中检查实际安装包与 Skill。文档总入口见 [docs/README.md](docs/README.md)。

---

实际体验，留下过程，让变化显现。
