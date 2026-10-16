# 使用 Node 测试验证明确要求

需要检验具体要求时，使用项目 Recipe 和 Node 测试，保存本次执行的结果及其覆盖范围。其他操作与观察继续保留在活动记录中。

## 使用包内命令入口

```text
node <this-skill-directory>/../_shared/run-veripaka.mjs <arguments>
```

路径相对于安装后的 `SKILL.md` 解析，不相对于项目工作目录，也不依赖全局 veripaka CLI。需要时传入 `--project <absolute-project-directory>`。读取返回 JSON，不解析日志颜色。

## 选择并执行

1. 读取项目的 `docs/verification/README.md`，或 `.veripaka/config.json` 中显式 `corpusRoot` 的入口。使用 `find <task words> --json`，只对相关方法执行 `recipe show <id> --json`。
2. 阅读输入文件，确认用户目标对应哪些检查。Recipe 的 `claims` 列出待验证要求；选用能够回答实际要求的方法，并保留未覆盖目标。构建和类型检查只能支持各自范围内的结论。
3. 执行 `apply <recipe-or-profile> --input <project-relative-input-file> --json`。这只创建冻结计划，不执行测试。前提不足时处理具体缺口，不擅自启用任意命令。
4. 从 JSON 取得 run ID，执行 `run <runId> --json`。命令运行自动采集与汇总。工具输出被截断时读取返回的本地结果文件。
5. 报告对象、运行类型（`kind`）、结论（`verdict`）、判断依据（`verdictBasis`）、逐项结果和未覆盖目标。退出码 0 不表示整个用户目标都通过。

这条路径检查本地源码，运行项目中显式启用的命令，并按文件和唯一的顶层测试名识别 `node:test` 检查。测试框架负责发现、执行和断言，Veripaka 将本次测试事件与计划中的检查对应。

## 取消与修订

停止这次运行时使用 `run cancel <runId> --json`。返回 exit 3 和 `cancellation-requested` 只表示请求接收；等待原运行的终态，检查清理情况。不要通过强杀 CLI 或删除锁制造完成态。

源码、测试、方法、输入或判据改变后重新 `apply`。不编辑 plan/result JSON，不伪造 invocation，不将手写 PASS 导入为执行证据，也不为获得绿色结果静默改变必需检查。

## 编写断言方法

`init` 与 `recipe new <id>` 创建草稿，保留已有文件。补充所测对象、命令绑定、待验证要求，以及 `expected` 中的预期结果和 `source` 中的判断依据。配置稳定的测试文件路径与顶层测试名，再写清操作、清理和限制。启用命令前确认任务授权。

`recipe lint` 检查结构与引用。分别在正常对象和相关行为已被破坏的对象上运行，检查方法能否区分这些情形。记录适用条件、调整方式和未覆盖范围，根据实际校准情况维护 Recipe 状态。

截图、日志和模型解释可以参与活动与判断，但本次可执行断言依赖相应采集链和原生测试结果。使用来源有限的材料时如实限定，不以导入方式冒充受管执行。
