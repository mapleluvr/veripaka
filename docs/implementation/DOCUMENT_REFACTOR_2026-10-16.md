# 文档重构记录 · 2026-10-16

本次按 [P002](../archive/proposals/002_EXPERIENCE_INFRASTRUCTURE_REFACTOR.md)重组产品文档与 Skill。代码基线为 `6cd73cbd494abde49b0b849e68b3e3ed72e99e0f`，工作区包含该次提案及文档修改；本记录保存这次变更与检查，不代表浏览器或桌面体验已获运行验收。

## 变更与保留

[主设计](../archive/experience-design/VERIPAKA_DESIGN.md)从触发后的体验活动展开，组织路径、器官、中立参照、过程物料与不同程度的自动化。明确断言保留为一条具体路径，继续使用原有真实性、冻结和生命周期要求。

README、文档入口、Introduction、阶段、开发说明、Skill 与后端示例入口一起调整。Skill 的 Node 操作移至专用参考，正文从实际体验与留存起笔。产品文档描述成果的工作方式，任务依赖进入阶段，实测继续独立记录。

P002 记录产品与文档范围的采纳；P001 原地标记 DEPRECATED，保留历史采纳正文。源码、schema、测试、launcher、示例业务约定与 Recipe 内容没有修改，旧实施记录和原始 evidence 保持原位。

## 修改前备份

本地备份：`.temp/doc-refactor-backups/20261016-104326/`。

- `files/` 保存 27 个修改前文件，包含当时未提交的 P002 草稿。
- `manifest.json` 保存路径、长度和 SHA-256，复制后及修改后均核对备份字节。
- `HEAD.txt`、`git-status.txt` 与 `uncommitted.patch` 保存起点。
- `docs/implementation/evidence/` 不重复复制；原始材料没有移动或修改。

备份是本机恢复材料，不作为需要提交的新文档目录。

## 实际检查

| 检查 | 结果与范围 |
| --- | --- |
| `npm run typecheck` | 通过 |
| `npm test` | 22 项通过，0 失败，包含真实服务反例、证据关联、取消与清理，以及 Pi harness 的本地协议测试 |
| Markdown | 修改文档及参考主动探测无诊断 |
| 文档链接 | 检查源码中的本地目标和标题片段；结果保存于 `document-checks.json` |
| 备份与范围 | 27 份备份的长度和 SHA-256 匹配；选定的 11 份历史、原始需求、行为约定、方法和 launcher 与备份一致，源码及原证据无 diff |
| 实际打包 | 生成 tarball，在独立消费目录安装；包内 Skill 和两份参考与源码 SHA-256 一致 |
| 包内操作 | 相对 launcher 完成 lint、find、show、apply、run；两项检查通过，`sync` 仍显式未覆盖，材料关联为 verified |

验证制品保存在 `.temp/doc-refactor-validation/`。消费目录为其中的 `consumer-20261016-110146/`，保留 lint、find、show、两次计划与原始结果，以及 `validation-summary.json`。

首次外层校验误用中文文本匹配英文 fixture，导致验证脚本报错；该次原生运行实际已通过。读取完整结果后，将校验改为稳定 goal ID、空 claims 和非空 uncovered 字段，并新建计划复验。两次原始结果均保留，没有改动产品或判据来取得通过。

本轮没有调用 Pi 模型，也没有执行浏览器或桌面活动。这里的测试与包内命令结果不能替代对体验展开、比较或产品收益的检验；相关建设与检查沿[实施阶段](../archive/experience-design/IMPLEMENTATION_PHASES.md)推进。
