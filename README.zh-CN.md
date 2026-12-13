<div align="center">

# Share-MD 对话导出

[English](README.md) | 简体中文

**将 AI 对话下载到本地，或把选中的消息导入 Share-MD。**

本插件基于 [pinguarmy/ai-chat-exporter](https://github.com/pinguarmy/ai-chat-exporter) 二次开发，保留上游 MIT 许可。

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![CI](https://github.com/pinguarmy/ai-chat-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/pinguarmy/ai-chat-exporter/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WXT](https://img.shields.io/badge/Built_with-WXT-67d55e.svg)](https://wxt.dev)

<br/>

![在 ChatGPT 页面上使用 AI Chat Exporter 弹窗](store-assets/screenshots/ai-chat-exporter-chatgpt.png)

[安装](#安装) · [功能](#功能) · [使用方法](#使用方法) · [隐私](#隐私) · [反馈与支持](#反馈与支持) · [参与开发](#参与开发)

</div>

---

## 安装

本 fork 尚未上架；上游商店版本不含 Share-MD 导入功能。

1. 使用 `package.json` 支持的 Node.js 版本，运行 `npm ci`。
2. 运行 `npx wxt build -b chrome`，或用 `npx wxt build -b edge` 构建 Edge 版。
3. 在 `chrome://extensions` 或 `edge://extensions` 启用开发者模式，加载 `build/chrome-mv3` 或 `build/edge-mv3`。
4. 在快速导出或预览页点 **「导入到 Share-MD」**。如未登录，先登录，再选择可写文件夹并确认。每次导入一份 Markdown，不覆盖已有文档、不触发站点构建；本地下载保持不变。

生产构建需要主站先部署 `/extension/import`。本地联调运行 `npx wxt build -b chrome --mode development`，加载 `build/chrome-mv3-dev`，让本地 Worker 监听 `http://127.0.0.1:8787`。

## 支持的平台与格式

- **平台：** ChatGPT、Gemini、Claude、DeepSeek、Grok。
- **阅读版 PDF：** 适合打印，保留标题、列表、代码块、LaTeX 公式、图片和分页。
- **可编辑 Markdown：** 结构清晰的 `.md`，保留代码块和 LaTeX，可选附带元数据。
- **归档 ZIP：** 在 Markdown 之外附带 `references.json`、`trace.json`、记录各文件哈希的 `manifest.json` 以及内嵌的产物文件。外部附件不会被下载，清单中会明确注明。

## 功能

- **单个对话或批量导出。** 导出当前打开的对话，也可以加载已登录账号的历史记录，按搜索、日期和数量规则一次导出多个对话。
- **预览与按消息选择。** 可复制或下载全部消息、手动勾选的消息，或只取最后一条回答。部分导出一定会标明“部分”。
- **关注完整性。** 能验证服务商返回的数据时才按完整记录导出，无法验证时会明确提示。仅来自当前页面的快照不会被当作完整归档，详见[使用指南](docs/user-guide.md#capture-the-visible-page)（英文）。
- **定时自动导出。** 可选功能，仅导出 Markdown，在浏览器和扩展保持运行时按设定的周期执行。
- **文件名与保存位置。** 文件名模板支持 `{date}`、`{title}`、`{platform}`、`{last_message_datetime}` 等变量；可保存到下载目录根部、按平台分文件夹或自定义文件夹，中日韩等 Unicode 标题会原样保留。
- **分享副本。** 可在分享前隐藏常见的密钥和凭据格式。这只是启发式处理，并非匿名化，分享前请自行检查。
- **可选的本地恢复**，针对页面快照，默认关闭。
- **免费开源。** MIT 许可，无需扩展账号，没有统计分析，也没有付费导出次数限制。

## 使用方法

1. 在 ChatGPT、Gemini、Claude、DeepSeek 或 Grok 中打开一个对话。
2. 点击浏览器工具栏中的 **AI Chat Exporter** 图标。
3. 选择“可编辑 Markdown”、“阅读版 PDF”或“归档 ZIP”，确认文件名和输出范围说明后点击导出。
4. 想一次导出多个对话，切换到“批量”标签页，勾选对话后点击导出所选。

选择与预览、批量与后台导出、文件名变量、下载文件夹和定时导出等更多细节，见[使用指南](docs/user-guide.md)（英文）。

## 隐私

本地导出在浏览器内生成。只有点击 **「确认导入」** 时，才会将 Markdown 发送到 Share-MD。插件不使用分析或追踪。详见[隐私政策](PRIVACY.md)。

## 反馈与支持

请在 [Share-MD Issues](https://github.com/hycarbon-b/share-md/issues) 提交问题，不要附上私人聊天、凭据或未打码的导出文件。

## 参与开发

需要 Node 22（见 `.nvmrc`）：

```bash
npm ci
npm run dev        # WXT 开发模式
npm test           # 单元与 jsdom 测试
npm run lint       # 类型检查、ESLint、Prettier 检查
npm run build      # 生成 Chrome/Edge、Firefox 和源码审查包
```

`npm run test:browser` 会加载未打包的扩展做冒烟测试，需要先执行构建，不会登录任何服务商。单元测试通过并不能证明各平台的线上适配可用。

开发文档均为英文，入口如下：

| 文档 | 内容 |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 环境搭建、脚本、代码风格、提交 PR、构建产物 |
| [GUIDE.md](GUIDE.md) | 架构与服务商数据完整性模型 |
| [docs/MAINTENANCE.md](docs/MAINTENANCE.md) | 验证与发布检查 |
| [docs/release-workflow.md](docs/release-workflow.md) | 三商店与 GitHub 发布流程（中文，发布前必读） |
| [docs/README.md](docs/README.md) | 全部文档索引 |

源码目录分层：`src/core/`（纯逻辑、导出器、i18n，不使用 `chrome.*`）、`src/providers/`（各平台解析器与接口）、`src/platform/`（浏览器扩展适配层）、`src/background/`（后台 service worker）、`src/components/`（弹窗与设置页界面）、`src/contents/`（每个平台一个内容脚本）、`src/tabs/`（预览、导出工作区、恢复页）。详见 [src/README.md](src/README.md)。

欢迎贡献：Fork 后新建分支，运行 `npm test` 与 `npm run lint`，再提交 Pull Request，流程见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

[MIT](LICENSE)

## 致谢

- 基于浏览器扩展框架 [WXT](https://wxt.dev/) 构建
- 界面设计参考了 [Linear](https://linear.app/) 与 [Notion](https://notion.so/)
- PDF 生成使用 [jsPDF](https://github.com/parallax/jsPDF) 与 [html2canvas](https://github.com/niklasvh/html2canvas)

---

<div align="center">

由 [pinguarmy](https://github.com/pinguarmy) 开发并维护。如果它帮你省了时间，欢迎在 GitHub 上点个 Star。

</div>
