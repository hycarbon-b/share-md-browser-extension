<div align="center">

# share-md

English | [简体中文](README.zh-CN.md)

**Export an AI conversation to Markdown or save it in Share-MD.**

This is the Share-MD fork of [pinguarmy/ai-chat-exporter](https://github.com/pinguarmy/ai-chat-exporter), under the upstream MIT license.

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![CI](https://github.com/pinguarmy/ai-chat-exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/pinguarmy/ai-chat-exporter/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WXT](https://img.shields.io/badge/Built_with-WXT-67d55e.svg)](https://wxt.dev)

[Install](#install) · [Quick Export](#quick-export) · [Privacy](#privacy) · [Support](#support) · [Development](#development)

</div>

---

## Install

Version **[0.0.1](docs/releases/0.0.1.md)** is available for local Chrome and Edge testing. This fork is not in the browser stores yet. Upstream store packages do not include Share-MD import.

1. Use a Node version supported by `package.json` and run `npm ci`.
2. Run `npx wxt build -b chrome` (or `npx wxt build -b edge`).
3. In `chrome://extensions` or `edge://extensions`, enable Developer mode and load `build/chrome-mv3` or `build/edge-mv3` as an unpacked extension.
4. Refresh an existing AI conversation after loading or reloading the extension. Open the toolbar popup or the floating Share-MD icon, then choose **Export to Markdown** or **Export to Share-MD**. For Share-MD, sign in if needed, choose a writable folder, and confirm. It imports one Markdown file without overwriting or starting a site build.

The production build needs the Share-MD `/extension/import` route deployed. Build against a local Share-MD Worker at `http://127.0.0.1:8787` with `npx wxt build -b chrome --mode development`, then load `build/chrome-mv3-dev`.

## Supported platforms and formats

- **Platforms:** ChatGPT, Gemini, Claude, DeepSeek and Grok.
- **Reading PDF:** print-ready, with headings, lists, code blocks, LaTeX, images and page breaks.
- **Editable Markdown:** structured `.md` with code blocks, LaTeX and optional metadata.
- **Archive ZIP:** Markdown plus `references.json`, `trace.json`, a `manifest.json` that hashes each payload, and inline artifact files. External attachments are not downloaded and the manifest says so.

## Quick Export

1. Open a conversation on ChatGPT, Gemini, Claude, DeepSeek or Grok.
2. Open the Share-MD toolbar popup or the floating icon on the conversation page.
3. Choose **Export to Markdown** to download locally, or **Export to Share-MD** to select a destination folder. The settings icon opens extension preferences.

The quick panel only exports conversations the provider reader can verify. The upstream bulk and preview engines remain in the source tree but are not exposed in the quick panel.

## Privacy

Local exports are generated in the browser. Choosing **Export to Share-MD** opens the folder picker; the Markdown is sent to Share-MD only after you confirm. The extension has no analytics or tracking. See [Privacy Policy](PRIVACY.md).

## Support

Report Share-MD issues in [the Share-MD repository](https://github.com/hycarbon-b/share-md/issues). Do not attach private conversations, credentials, or unredacted exports.

## Development

Node 22 (`.nvmrc`):

```bash
npm ci
npm run dev        # WXT dev mode (hot reload)
npm test           # unit suite (node by default, jsdom per file)
npm run lint       # typecheck (src and tests), ESLint, Prettier check
npm run build      # Chrome/Edge, Firefox and source-review packages
```

`npm run test:browser` runs an unpacked-extension smoke test and needs a prior build; it does not log into providers. Unit tests passing does not prove a live provider integration works.

| Read this | For |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Setup, scripts, code style, pull requests, build outputs |
| [GUIDE.md](GUIDE.md) | Architecture and the provider data-integrity model |
| [docs/MAINTENANCE.md](docs/MAINTENANCE.md) | Verification and release gates |
| [docs/release-workflow.md](docs/release-workflow.md) | Publishing to Chrome, Firefox, Edge and GitHub (read before any release) |
| [docs/README.md](docs/README.md) | Index of all documentation |

### Project structure

```
src/
├── core/          pure logic: conversation model, integrity, exporters, filenames, i18n (no chrome.*)
├── providers/     provider parsers and APIs, shared parser runtime
├── platform/      browser-extension adapters (storage, downloads) and typed background messages
├── hooks/         shared React hooks
├── background/    service worker modules (entry: index.ts)
├── components/    popup/ and options/ UI
├── contents/      one content script per provider
├── tabs/          preview, export workspace and recovery pages
└── styles/
tests/             Vitest suite mirroring src/ (see tests/README.md)
scripts/           build, verification, publishing
store-assets/      store screenshots and promotional art
docs/              user guide, maintenance, release and design docs
```

Layer rules and where new code goes: [src/README.md](src/README.md).

## Contributing

Contributions are welcome. Fork, branch, run `npm test` and `npm run lint`, and open a pull request; see [CONTRIBUTING.md](CONTRIBUTING.md) for the process and the list of good first issues.

## License

[MIT](LICENSE)

## Acknowledgments

- Built with [WXT](https://wxt.dev/), the browser extension framework
- UI design inspired by [Linear](https://linear.app/) and [Notion](https://notion.so/)
- PDF generation via [jsPDF](https://github.com/parallax/jsPDF) + [html2canvas](https://github.com/niklasvh/html2canvas)

---

<div align="center">

Built and maintained by [pinguarmy](https://github.com/pinguarmy). If this saved you time, a GitHub star helps others find it.

</div>
