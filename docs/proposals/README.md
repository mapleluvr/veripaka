# 提案索引与采纳记录

提案保存目的、取舍与讨论来路。接受的内容进入[主设计](../VERIPAKA_DESIGN.md)和[实施阶段](../IMPLEMENTATION_PHASES.md)，实际运行另写实施记录。

## 采纳的重构

| ID | 提案 | 状态与承接 |
| --- | --- | --- |
| P002 | [Veripaka Refactor Proposal：为软件体验活动提供启发与基础设施](002_EXPERIENCE_INFRASTRUCTURE_REFACTOR.md) | **ACCEPTED（产品定位与文档重构）**。目的、路径、体验器官、中立参照、过程物料及自动化方向进入主设计、阶段与 Skill；详见提案采纳记录 |

产品介绍与设计直接描述成果的工作方式，实施阶段安排建设与检验。提案中的代码核对保留相应版本与时间条件，不随产品介绍重新改写成运行事实。

## 历史提案：DEPRECATED

以下材料原地保留，顶部弃用标记优先于正文中的历史状态。

| 历史材料 | 保留的来路 |
| --- | --- |
| [P001 · 面向真实对象的测试策略探索](001_TESTING_STRATEGY_DISCOVERY.md) | 2026-09-30 的限定采纳、条件化策略与迁移讨论；产品主线由 P002 承接，原 §8 保存历史采纳范围 |
| [DESIGN_PROPOSAL.md](../DESIGN_PROPOSAL.md) | 初版结构、CLI 与路线建议 |
| [DESIGN_V2.md](https://github.com/mapleluvr/veripaka/blob/main/.claudes_proposal/DESIGN_V2.md) | 对初版的自审与收窄；原文件保留在仓库历史目录 |
| [TARGET_SHAPE_PROPOSAL.md](../TARGET_SHAPE_PROPOSAL.md) | 目标形态与工作台建议 |
| [veripaka-target-shape.md](../veripaka-target-shape.md) | 方法库、有界应用与骨架的历史来源 |
| [edit_proposal.txt](../edit_proposal.txt) | 两份目标形态方案的比较与合并取舍 |

历史方案、[原始 brief](../Draft.txt)和本地调研保存各自来路。原有 reviewer 安排与阶段编号按当时范围理解，不作为新的通用门禁。验收结果及原始 evidence 继续在 `docs/implementation/` 保存。

## 文件与状态约定

新提案放在 `docs/proposals/`，采用 `NNN_TITLE.md`，初始状态为 PROPOSED。说明目的、建议、关键依据和待决定事项，按内容需要组织，不套固定章节数量。

明确接受后记录采纳范围及承接位置。产品关系进入主设计，任务与依赖进入阶段文件，实际结果进入实施记录。提案保留取舍依据，不成为另一份平行规格。升级为实现规格是显式决定。

| 状态 | 含义 |
| --- | --- |
| **PROPOSED** | 待讨论的建议 |
| **ACCEPTED** | 已明确接受，并记录范围与承接位置 |
| **DEPRECATED** | 已封存或被替代，保留历史与原引用 |

可以部分采纳，保留未决定的工程选择。被取代的提案原地标记 DEPRECATED，不搬迁或删除来破坏旧引用。`.claudes_proposal/` 只保留既有历史，新增提案不按模型或作者另建目录。
