# 体验活动与白盒自动化

性质：2026-10-30 回溯整理。主要依据为 2026-10-16 的 P002 采纳、文档重构、两轮试写与自动化首版记录。

## 从验证主线展开为体验活动

[P002](../../archive/proposals/002_EXPERIENCE_INFRASTRUCTURE_REFACTOR.md)采用的定位是帮助 Agent 实际接触软件、形成路径，并留下过程。委托可以只给用途和关注范围；路径在操作与反馈中形成。状态、经历、调整和差异本身具有保留价值，是否被解释为问题不构成保存前提。

参照用于显示变化，不预先认证旧状态为正确答案。操作与采集完成、比较得到差异，以及变化是否符合开发意图，分别表达。明确断言继续采用相应证据和限定范围。

P002 的原采纳范围是产品定位与文档重构，其代码核对基于 `6cd73cb`。它没有替后续 core 接口定型，也没有直接证明自动化功能可用。[当次文档记录](../../implementation/DOCUMENT_REFACTOR_2026-10-16.md)保存实际改写和检查。

## 自动化怎样成为代码中心

后续工作把长期便利落实到普通源码：Agent 选择值得重复的部分，写成可检查、可修改、可直接执行的脚本。稳定步骤运行时直接调用工具，减少重复编排；过程记录支持理解结果、维护脚本和再次比较。

Actions 和 Verification 可以解释操作与分析各自的用途，实际模块按依赖和资源关系组织。脚本直接组合函数、SDK、库或外部命令，普通比较模块可以读取保存的材料。这里采用的是调用契约和文件关系，而不是两套 Provider 注册体系。

[首轮 HTTP 脚本](../../implementation/AUTOMATION_SCRIPT_DRAFT_2026-10-16.md)暴露记录、参照和资源处理的重复工作。[候选 core](../../implementation/CORE_AUTOMATION_DRAFT_2026-10-16.md)用 HTTP 和真实浏览器两条流程检验共用接口，确认观察 ID 对应、独立参照、采集与比较分离、中断材料及资源归属等关系。

## 交付与未被证明的部分

[首版计划](../../archive/plans/AUTOMATION_V1_PLAN.md)将 SDK、Flow、CLI、包内指导和可携带产物组织为一条交付路径。[实现记录](../../implementation/AUTOMATION_V1_2026-10-16.md)保存实际安装、回归、浏览器变化、一次模型使用样本及未定位的并行 HTTP 失败。

这些事实证明相应条件下的接口和流程可以使用；跨项目迁移、长期维护成本与净收益仍按实际复用评价，不由功能通过推导。

当前关系见[用途与活动](../../state/product.md)、[脚本与执行](../../state/execution.md)及[材料与比较](../../state/materials.md)。迁移前的[活动设计](../../archive/experience-design/VERIPAKA_DESIGN.md)和[阶段路线](../../archive/experience-design/IMPLEMENTATION_PHASES.md)保存当时的组织方式。
