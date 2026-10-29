# veripaka 文档

veripaka 帮助 Agent 将值得重复的软件操作、信息收集和比对写成自动化脚本，并留下可以继续使用的记录。它面向支持加载 Skill 和调用脚本的 Agent，core 与 CLI 独立于宿主。

## 使用

| 要做什么 | 入口 |
| --- | --- |
| 理解项目并开始使用 | [根 README](../README.md) |
| 编写脚本、保存参照、比较和导出 | [自动化说明](./automation.md)与[完整指南](../skills/veripaka/references/automation.md) |
| 加载与修订 Agent 指导 | [veripaka Skill](../skills/veripaka/SKILL.md) |
| 使用 PWCU 包装的 GUI 操作 | [与 PWCU 一起使用](pwcu.md) |
| 运行 HTTP、浏览器或明确断言示例 | [示例索引](../examples/README.md) |
| 构建、安装、取消与恢复 | [开发与运行说明](development.md) |
| 选择安装烟测、证据检查或模型试用 | [仓库脚本](../scripts/README.md) |

Pi 的安装与会话命令是接入示例，其他 Agent 按宿主约定加载 Skill 和调用脚本。

## 理解与维护产物

[OVERVIEW](OVERVIEW.md)是一句话定位与当前工作入口。[state/](state/README.md)集中描述当前采用的预期，按用途、执行、材料、验证和分发组织。实现、测试和后续讨论据此核对同一个产物。

[文档维护说明](maintaining-docs.md)说明状态声明、OpenSpec 变更、临时材料和事实记录的关系。源码仓库中的 `openspec/` 已初始化，承接后续变更；临时计划、草稿和实验输出放在被忽略的 `docs/.temp/`。

## 来路与事实

- [历史提案索引](proposals/README.md)：已经发生的讨论、选择、采纳范围及需求来源。
- [实施记录索引](implementation/README.md)：实际实现、运行、环境、验收和限制。
- [本次文档整理记录](implementation/DOCUMENT_STRUCTURE_2026-10-30.md)：预期声明的来源、迁移映射与检查。
- [英文介绍](intro_draft.txt)：面向首次了解项目的表达。

`VERIPAKA_DESIGN.md` 和 `IMPLEMENTATION_PHASES.md` 原地保留并标记为历史入口，当前预期与工作分别由 `state/` 和 `OVERVIEW.md` 承接。既有原始 brief、提案和阶段编号按当时条件阅读。

原始 evidence 在[源码仓库](https://github.com/mapleluvr/veripaka/tree/main/docs/implementation/evidence)保留，npm 包排除这些档案和本地工作材料。历史记录中涉及源码、测试、原始证据及本机实验的引用，按各自说明在仓库或当时环境阅读。
