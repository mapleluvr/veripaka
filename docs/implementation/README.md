# 实施与检验记录

这里保存实际发生的实现、运行和检验。每条记录按其版本、环境与问题范围理解。当前采用的产品预期见 [state/](../state/README.md)，工作入口见 [OVERVIEW](../OVERVIEW.md)。

## 自动化与文档

| 记录 | 可查内容 |
| --- | --- |
| [历史文档归位](HISTORY_ORGANIZATION_2026-10-30.md) | 分类、旧路径迁移、正文保留及检查 |
| [文档结构整理](DOCUMENT_STRUCTURE_2026-10-30.md) | state-evo 分工、状态声明来源、OpenSpec 初始化及检查 |
| [自动化首版](AUTOMATION_V1_2026-10-16.md) | core、CLI、实际安装、HTTP 和浏览器流程、模型样本及失败记录 |
| [候选 core 试写](CORE_AUTOMATION_DRAFT_2026-10-16.md) | 两种流程共用接口、分离采集与比较的实验 |
| [首轮脚本试写](AUTOMATION_SCRIPT_DRAFT_2026-10-16.md) | HTTP 流程、参照、受控变化及材料保护 |
| [文档重构](DOCUMENT_REFACTOR_2026-10-16.md) | 当时的产品表达调整、迁移范围及检查 |

## 执行、冷复用与校准

| 记录 | 可查内容 |
| --- | --- |
| [S1 验收](S1_EVIDENCE_CHECKPOINT.md) | Windows / Node 24 的明确验证、独立安装、原生事件与冷复用 |
| [早期 S2](S2_START_CHECKPOINT.md) | 当时的方法探索、能力探测和校准 |
| [图像读取复验](IMAGE_READ_REVALIDATION_2026-09-30.md) | 指定条件下的图像调用与恢复记录 |
| [传输诊断](IMAGE_TRANSPORT_DIAGNOSIS_2026-09-30.md) | 此前故障、探测与判断的范围 |

## 计划与设计审查

这些材料已归入 archive，保留当时的安排、放行和适用条件；执行事实继续在上面的记录中阅读。

- [首版实施计划](../archive/plans/AUTOMATION_V1_PLAN.md)。
- [路线自检与复审](../archive/reviews/ROADMAP_REVIEW_2026-09-30.md)。
- [原始独立审查](../archive/reviews/ROADMAP_REVIEWER_2026-09-30.md)。

原始 `evidence/` 档案按既有清单保留字节和路径，可在[源码仓库](https://github.com/mapleluvr/veripaka/tree/main/docs/implementation/evidence)读取。`.temp/` 及本机环境位置按记录中的说明使用。

功能测试、准备环境中的一次模型使用、跨项目维护与长期净收益具有不同的证据范围。首版记录中的未定位失败继续保留；后来的成功运行按自己的条件记录。
