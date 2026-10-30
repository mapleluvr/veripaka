# 使用 Node 测试验证明确要求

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

## 选择与执行

### 阅读、创建与选择

| 命令 | 作用 |
| --- | --- |
| `init` | 创建不覆盖已有文件的项目验证入口、绑定配置和本地忽略规则 |
| `recipe new <id>` | 创建断言方法草稿 |
| `recipe list` / `recipe show <id>` | 列出或读取方法 |
| `recipe lint [id]` | 检查结构与引用，不执行产品行为或认证方法质量 |
| `find <query>` | 检索本地 Recipe 元数据与正文，提供绑定提示 |

先读取目标项目的 `docs/verification/README.md`，或 `.veripaka/config.json` 中显式 `corpusRoot` 对应的入口。脚手架需要补充：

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

使用[后端示例](../../../examples/backend/docs/verification/README.md)时，选择 `backend`，输入为 `verification-input.json`。运行拥有私有数据目录和动态回环端口，结果保留跨设备同步等未覆盖目标。

### 读取结果

stdout 是 `veripaka.cli/v0` JSON，包含 `ok`、`command` 及 `data` 或 `error`。读取对象、逐项检查、`kind`、`verdict`、`verdictBasis` 和未覆盖目标，不仅判断退出码。工具输出被截断时，读取返回的本地结果文件。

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

结果、计划和执行关联由 CLI 生成，不手写 plan/result 或伪造 invocation，也不为得到绿色结果静默改变必需检查。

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

截图、日志和模型解释可以参与活动与判断；本次可执行断言依赖对应采集链和原生测试结果，导入观察保留来源与限定。其他软件操作及材料比较见[自动化脚本指南](./automation.md)。
