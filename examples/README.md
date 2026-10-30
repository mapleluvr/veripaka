# 运行示例

先在仓库根目录使用 Node.js 24 执行 `npm ci` 和 `npm run build`，再选择要走的路径。示例说明中的仓库命令均从根目录运行。

| 想了解什么 | 入口 | 运行条件 |
| --- | --- | --- |
| 通过 HTTP 操作、采集响应、选参照并重复比较 | [设置服务自动化](backend/automation/README.md) | Node.js；服务使用动态回环端口和私有数据 |
| 操作真实网页、保存截图、关闭浏览器后再比较 | [浏览器流程](browser/README.md) | 本机 Chrome/Chromium；Playwright、pngjs、pixelmatch 作为示例依赖 |
| 了解服务和两种使用方式的关系 | [设置服务](backend/README.md) | 同一个服务可用于开放观察和明确断言 |
| 对已有明确要求执行冻结验证 | [Node 验证方法](backend/docs/verification/README.md) | 项目中的 Recipe、输入映射和原生 Node 测试 |

## 脚本、工具与 core

流程是普通 JavaScript 源码，可以直接阅读、调整和重跑。浏览器控制使用 Playwright，PNG 比较使用普通模块；它们随示例交付，`veripaka/core` 提供记录、文件、参照、比较关联和清理，不注册两种 Provider。

JSON、UTF-8 文本和字节比较可从 core 直接使用。图片等领域比较由脚本传入方法，或通过 CLI 的 `--method <module.mjs>` 加载。详见[自动化说明](../skills/veripaka/references/automation.md)。

## 输出与参照

仓库示例默认把运行、分析和示例参照写到 `.veripaka/`，由根 `.gitignore` 排除。每次使用新的目录；参照是独立副本，原采集清理后仍能使用。

决定长期维护的脚本和参照可以保存到项目的 `docs/verification/`。提交前检查截图、输入、环境和本机路径；不要把本地运行目录整体加入方法库。差异表示所选方法观察到的变化，其开发含义由 Agent 或用户结合任务解释。

安装后的包携带这两条示例。独立项目使用浏览器示例时，需要自行安装相应依赖，步骤见浏览器说明。完整包内检查使用仓库的 `npm run smoke:automation`，不调用模型。
