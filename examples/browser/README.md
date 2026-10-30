# 浏览器操作、截图和事后比较

该流程打开一个本地设置页，保存初始截图，选择 Dark 并保存，再取得操作后截图。浏览器操作使用 Playwright，图像比较使用 pngjs 与 pixelmatch；两者通过普通 JavaScript 组合，core 负责记录、文件和参照。

## 从统一 CLI 使用

[流程源码](automation/flow.mjs)默认导出 `defineFlow`，浏览器控制与截图仍直接调用 Playwright。依赖准备后，在仓库根目录运行：

```sh
node dist/src/cli/main.js flow run examples/browser/automation/flow.mjs --output .veripaka/activities/browser-cli-first
node dist/src/cli/main.js reference create .veripaka/activities/browser-cli-first --output .veripaka/references/browser-cli-v1
node dist/src/cli/main.js flow run examples/browser/automation/flow.mjs --output .veripaka/activities/browser-cli-second
node dist/src/cli/main.js compare .veripaka/activities/browser-cli-second --reference .veripaka/references/browser-cli-v1 --output .veripaka/activities/browser-cli-analysis --method examples/browser/automation/images.mjs
```

比较模块直接导出方法，无需注册 Provider。下面的独立示例命令可额外调整颜色、宽度，并组合保存参照。

## 准备与采集

在仓库根目录使用 Node.js 24：

```sh
npm ci
npm run build
node examples/browser/automation/capture.mjs --output .veripaka/activities/browser-first --save-reference .veripaka/references/browser-example
node examples/browser/automation/capture.mjs --output .veripaka/activities/browser-second
```

[采集脚本](automation/capture.mjs)使用本机 Chrome 或 Chromium，可用 `VERIPAKA_BROWSER_EXECUTABLE` 指定可执行文件；Windows 自动查找常用 Chrome、Edge 路径，Linux 与 macOS 也提供常用路径。每次启动独立无头浏览器和本地 HTTP 服务，不连接现有用户配置。

`playwright-core`、`pngjs`、`pixelmatch` 是示例依赖，在仓库中以开发依赖安装。在独立消费项目使用安装包里的示例时，显式安装它们：

```sh
npm install --save-dev playwright-core pngjs pixelmatch
node node_modules/veripaka/examples/browser/automation/capture.mjs --output .veripaka/activities/browser-first --save-reference .veripaka/references/browser-example
```

页面位于 [app.mjs](app.mjs)。浏览器真正通过 HTTP 打开页面，选择主题、点击按钮、等待页面反馈，再截图。截图条件固定视口、缩放、语言和时区；输入记录中保留这些设置。比较其他操作系统、浏览器或字体环境时，同时检查环境差别。

## 关闭浏览器后比较

采集命令结束时已经关闭本次创建的浏览器和服务。另起进程执行：

```sh
node examples/browser/automation/compare.mjs --current .veripaka/activities/browser-second --reference .veripaka/references/browser-example --output .veripaka/activities/browser-analysis
```

[比较脚本](automation/compare.mjs)读取已有 PNG，不启动浏览器。可以删除首次采集目录，参照仍保有自己的图片副本。每次比较使用新的输出目录，不改写输入或旧结果。本示例的运行和参照都放在默认忽略的 `.veripaka/`；需要版本管理的参照可另选 `docs/verification/references/`，检查图片和记录后再提交。

[图像比较](automation/images.mjs)检查尺寸，再按记录的 pixelmatch 参数计算像素差异。有变化时输出差异 PNG，将其 ID 关联到对应观察；尺寸不同为 `incompatible`，文件缺失或损坏为比较错误。这些状态不会被写成“没有变化”。

```text
<browser-analysis>/
  record.json
  artifacts/
    comparison.json
    initial.diff.png          # 对应位置有变化时保存
    saved.diff.png
```

`comparison.json` 保留双方记录摘要、输入、方法及参数，列出各位置状态。`completed` 表示所有位置比较完成；出现差异仍返回退出码 `0`。不能完整比较时，命令返回 `1` 并保留具体限制。

## 用实际变化检查流程

另采集一组不同按钮颜色的页面：

```sh
node examples/browser/automation/capture.mjs --output .veripaka/activities/browser-changed --accent '#be123c'
node examples/browser/automation/compare.mjs --current .veripaka/activities/browser-changed --reference .veripaka/references/browser-example --output .veripaka/activities/browser-changed-analysis
```

两个观察位置都能呈现按钮区域变化。颜色选择在页面生成时生效，截图来自实际渲染。若使用 `--width 900`，图像尺寸与原参照不同，结果会标明不能直接比较。

差异图显示本次图像算法识别的变化，不替代对交互、可访问性或视觉质量的判断。像素阈值也是比较条件，调整后使用新结果目录并保留参数。明确要求另由适当的检查承担。

流程将自己创建的资源登记为清理对象，异常时也尝试关闭。取消为协作信号，页面操作依赖工具自身超时；不会自动重试点击、恢复原用户状态或终止所有无响应进程。core 的调用方式见[自动化开发说明](../../skills/veripaka/references/automation.md)。
