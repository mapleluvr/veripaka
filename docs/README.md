# veripaka 文档

## 使用

| 要做什么 | 入口 |
| --- | --- |
| 理解项目并开始使用 | [根 README](../README.md) |
| 编写脚本、保存参照、比较和导出 | [自动化脚本指南](../skills/veripaka/references/automation.md) |
| 使用 Recipe 验证明确要求与恢复运行 | [Node 验证指南](../skills/veripaka/references/node-verification.md) |
| 加载与修订 Agent 指导 | [veripaka Skill](../skills/veripaka/SKILL.md) |
| 使用 PWCU 包装的 GUI 操作 | [与 PWCU 一起使用](pwcu.md) |
| 运行 HTTP、浏览器或明确断言示例 | [示例索引](../examples/README.md) |
| 构建、安装与仓库维护 | [开发说明](development.md) |
| 选择安装烟测、证据检查或模型试用 | [仓库脚本](../scripts/README.md) |

Pi 的安装与会话命令是接入示例，其他 Agent 按宿主约定加载 Skill 和调用脚本。

## 理解与维护产物

[OVERVIEW](OVERVIEW.md)是一句话定位与当前工作入口。[state/](state/README.md)集中描述当前采用的预期，按用途、执行、材料、验证和分发组织。实现、测试和后续讨论据此核对同一个产物。

[文档维护说明](maintaining-docs.md)说明状态声明、OpenSpec 变更、临时材料和事实记录的关系。源码仓库中的 `openspec/` 已初始化，承接后续变更；临时计划、草稿和实验输出放在被忽略的 `docs/.temp/`。

## 来路与事实

- [历史变更](changes/README.md)：按主题回溯方法验证、体验自动化、宿主与文档分工的形成和调整。
- [分类归档](archive/README.md)：旧输入、设计候选、提案、阶段、完成的计划和审查原稿。
- [实施记录](implementation/README.md)：实际实现、运行、环境、验收和限制。

历史摘要注明整理时间与依据，原稿保留原采纳范围；引用直接指向归档正文。当前预期与工作分别由 `state/` 和 `OVERVIEW.md` 承接。

原始 evidence 在[源码仓库](https://github.com/mapleluvr/veripaka/tree/main/docs/implementation/evidence)保留，npm 包排除这些档案和本地工作材料。历史记录中涉及源码、测试、原始证据及本机实验的引用，按各自说明在仓库或当时环境阅读。
