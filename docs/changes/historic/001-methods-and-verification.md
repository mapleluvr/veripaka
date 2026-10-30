# 方法保存与有范围的验证

性质：2026-10-30 回溯整理。主要依据为早期设计材料、2026-09-30 的 P001 采纳与 S1、S2 记录。

## 起点与形成的关系

[原始 brief](../../archive/inputs/Draft.txt)关心重复教授模型如何自测、再次组织已有方法的成本。早期方案以 Recipe、Profile 和 CLI 组织方法的保存、查找与应用，也提出过更广的执行、报告和默认套件。它们保存候选设计，不整体代表已经采用或交付的能力。

后续明确验证路径把方法、所测对象、输入与本次执行联系起来：准备时冻结声明范围，执行时采集对应的原生事件，结果保留逐项检查与未覆盖目标。一个被保存的方法、一个通过的测试和一个被完整回答的用户目标分别需要依据。

## 方法探索与限定采纳

[P001](../../archive/proposals/001_TESTING_STRATEGY_DISCOVERY.md)把注意力推进到真实对象上的方法选择：识别关键属性，选择合适的观察和干预，用正常对象及相关变体检验区分力，保存条件、理由与限制。其末尾记录了 2026-09-30 的限定采纳。

该轮[父自检与复审](../../archive/reviews/ROADMAP_REVIEW_2026-09-30.md)允许推进一个纵向切片。原[独立审查](../../archive/reviews/ROADMAP_REVIEWER_2026-09-30.md)的 ALLOW 是设计放行，不是功能或方法效果验收。后续体验基础设施方向取代了 P001 的产品主线；条件化策略、观察选择和方法校准仍按适用情境使用。

## 事实范围与今天的入口

[S1 记录](../../implementation/S1_EVIDENCE_CHECKPOINT.md)保存本地 Node 路径、安装、冷复用及证据负例的实际条件。[S2 首轮记录](../../implementation/S2_START_CHECKPOINT.md)保存工具探测、候选方法、校准与失败样本，并明确 S2 未验收。它们不能为早期方案中的全部执行方式或长期收益背书。

当前明确验证的声明集中在 [verification](../../state/verification.md)。原文中较广的命令建议、Pi 优先设定、阶段编号和 reviewer 安排属于各自的历史范围。

## 原始设计材料

- [初版方案](../../archive/design-proposals/DESIGN_PROPOSAL.md)与[自审 v2](../../archive/design-proposals/DESIGN_V2.md)。
- [目标形态提案](../../archive/design-proposals/TARGET_SHAPE_PROPOSAL.md)与[骨架建议](../../archive/design-proposals/veripaka-target-shape.md)。
- [比较与取舍](../../archive/inputs/edit_proposal.txt)。
