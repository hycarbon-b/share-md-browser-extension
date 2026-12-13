<div align="center">

# share-md

[English](README.md) | 简体中文

**将 AI 对话下载为 Markdown，或保存到 Share-MD 的指定文件夹。**

本插件基于 [pinguarmy/ai-chat-exporter](https://github.com/pinguarmy/ai-chat-exporter) 二次开发，保留上游 MIT 许可。

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![CI](https://github.com/pinguarmy/ai-chat-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/pinguarmy/ai-chat-exporter/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WXT](https://img.shields.io/badge/Built_with-WXT-67d55e.svg)](https://wxt.dev)

[安装](#安装) · [使用方法](#使用方法) · [隐私](#隐私) · [反馈与支持](#反馈与支持) · [参与开发](#参与开发)

</div>

---

## 安装

**[0.0.1](docs/releases/0.0.1.md)** 可在 Chrome 和 Edge 本地试用。Share-MD 版尚未上架；上游商店版本不含 Share-MD 导入功能。

1. 使用 `package.json` 支持的 Node.js 版本，运行 `npm ci`。
2. 运行 `npx wxt build -b chrome`，或用 `npx wxt build -b edge` 构建 Edge 版。
3. 在 `chrome://extensions` 或 `edge://extensions` 启用开发者模式，加载 `build/chrome-mv3` 或 `build/edge-mv3`。
4. 加载或重新加载扩展后，刷新已打开的 AI 对话页。

生产构建需要主站先部署 `/extension/import`。本地联调运行 `npx wxt build -b chrome --mode development`，加载 `build/chrome-mv3-dev`，让本地 Worker 监听 `http://127.0.0.1:8787`。

## 使用方法

1. 在 ChatGPT、Gemini、Claude、DeepSeek 或 Grok 中打开一段对话。
2. 点击浏览器工具栏或对话页右下角的 Share-MD 图标。
3. 选择 **「导出 Markdown」** 下载到本地，或选择 **「导入到 Share-MD」**。如有需要，先登录，再选择可写文件夹并确认。导入会新建一份 Markdown，不覆盖已有文件，也不触发站点构建。
4. 点击齿轮打开设置。

快捷面板不提供批量导出和预览。无法验证完整对话时，不会把当前页面当成完整记录导出。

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
