# Veripaka 文档

Veripaka 帮助 Agent 实际使用软件、观察反馈，并留下可以继续使用的记录。体验路径、工具、状态比较和自动执行的步骤，共同支持这些活动。

## 从工作进入

| 要做什么 | 入口 |
| --- | --- |
| 理解产品并开始使用 | [根 README](../README.md) |
| 理解体验路径、工具、参照、记录与验证怎样配合 | [软件体验活动设计](VERIPAKA_DESIGN.md) |
| 使用和修订 Agent 指导 | [Veripaka Skill](../skills/veripaka/SKILL.md)及其参考 |
| 安排建设、检验与后续取舍 | [实施阶段](IMPLEMENTATION_PHASES.md) |
| 将重复流程写成脚本、保存参照、比较已有材料 | [自动化开发说明](automation.md) |
| 运行 HTTP、浏览器或明确断言示例 | [示例索引](../examples/README.md) |
| 构建、安装、编写断言方法、取消与恢复 | [开发与运行说明](development.md) |
| 选择安装烟测、证据检查或模型试用 | [仓库脚本](../scripts/README.md) |
| 阅读对外表达 | [Introduction](intro_draft.txt) |
| 了解取舍来路 | [提案索引](proposals/README.md) |

主设计描述成果的工作方式，阶段文件组织任务与依赖。Skill 和操作说明帮助实际工作，实施记录保存发生过什么。各文档按用途维护，避免在产品介绍中反复夹入临时施工状态。

## 实施记录与历史

[自动化首版记录](implementation/AUTOMATION_V1_2026-10-16.md)保存 core、白盒脚本、CLI、独立参照及导出的实现和消费端检查；[实施计划](implementation/AUTOMATION_V1_PLAN.md)说明交付范围与各批验收。记录包含一次实际安装后的模型试用，以及未被后续成功覆盖的失败。

[文档重构记录](implementation/DOCUMENT_REFACTOR_2026-10-16.md)保存 2026-10-16 的迁移范围、修改前备份、文档检查和实际包内验证。[候选 core 试写记录](implementation/CORE_AUTOMATION_DRAFT_2026-10-16.md)保存 HTTP 与浏览器流程共用接口、分离采集与比较、受控变化及独立安装的实际结果。

[S1 验收记录](implementation/S1_EVIDENCE_CHECKPOINT.md)保存本地 Node 验证、安装与冷复用在声明环境中的事实及原始材料。[早期 S2 记录](implementation/S2_START_CHECKPOINT.md)保存 2026-09-30 路线下的能力探测、候选方法和校准，按它当时的问题范围理解。

[图像读取复验](implementation/IMAGE_READ_REVALIDATION_2026-09-30.md)与[此前传输诊断](implementation/IMAGE_TRANSPORT_DIAGNOSIS_2026-09-30.md)保存具体环境中的失败和恢复经历。新活动核实自己的工具与对象，历史记录既提供线索，也保留其条件。

[P002](proposals/002_EXPERIENCE_INFRASTRUCTURE_REFACTOR.md)记录体验基础设施的重构取舍，采纳内容进入主设计、阶段和 Skill。[原始 brief](Draft.txt)作为需求来源保留。被取代的提案原地标记 DEPRECATED，完整清单见提案索引。

历史验收、校准和原始 evidence 不因目的或路线修订而改写。新的运行与检验形成新的记录，使后来者能够区分当时的观察、解释与后续决定。原始档案在[源码仓库](https://github.com/mapleluvr/veripaka/tree/main/docs/implementation/evidence)中保留，不随 npm 包分发；提案和实施记录引用的源码、测试与原始材料请在仓库中阅读。本地 `.temp/` 实验目录也不属于交付内容。
