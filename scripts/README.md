# 仓库检查脚本

这些脚本检查 veripaka 的实现与交付。项目的可复用体验流程放在项目方法目录中；实际调用示例见 [examples/](../examples/README.md)。

| 脚本 | 用途 | 运行条件与输出 |
| --- | --- | --- |
| [automation-smoke.mjs](automation-smoke.mjs) | 构建后的真实 tarball 在独立项目中安装，检查公开类型、Flow、HTTP、浏览器截图、比较、导出和既有验证 | 从根目录用 `npm run smoke:automation`；需要浏览器和 npm 依赖来源，不调用模型；输出 `.temp/automation-smoke/` |
| [evidence-checkpoint.mjs](evidence-checkpoint.mjs) | 对后端验证执行正常路径、真实行为破坏、证据缺失、旧报告替入和导入观察等检查 | 先构建，再运行 `node scripts/evidence-checkpoint.mjs`；输出 `.temp/evidence-<timestamp>/` |
| [pi-smoke.mjs](pi-smoke.mjs) | 在独立消费项目中，用实际安装后的 Skill 进行一次模型试用 | 使用指定 Pi CLI 和仓库约定的模型配置；输出 `.temp/pi-smoke/`，结束后复核事件和产物 |

## 安装烟测

```sh
npm run smoke:automation
```

npm 缓存齐全时加 `-- --offline`。脚本使用新消费目录，保留每次调用和截图等材料；不会向公共 registry 发布本项目。

## 模型试用（Pi 示例）

```text
node scripts/pi-smoke.mjs <consumer> <pi-cli.js> <label> [task-file]
```

消费项目先安装实际 tarball，并准备任务所需依赖。省略 `task-file` 时执行既有设置方法的冷复用任务；提供文件时按其中任务展开。label 使用小写字母、数字和短横线，每次尝试创建独立目录。

模型、隔离、凭据来源和重试规则见[开发说明](../docs/development.md#仓库-e2e-模型约定)。脚本会实际调用模型，不在普通构建与安装烟测中自动运行。凭据不写入任务或仓库。会话终态和退出码只是待复核信息，活动质量与结果根据真实工具事件和产物判断。
