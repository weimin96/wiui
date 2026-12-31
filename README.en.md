# Wii UI

A React 19 + TypeScript component library and interaction system designed for professional workbenches, data-intensive enterprise apps, and AI-native products.

> Note: Package name (`@wii/*`) and version (`0.0.0`) are currently in private preview. All 160 cataloged components and Registry Blocks are implemented at `preview` maturity.

## Highlights

- **160 Components & 6 Registry Blocks**: Core primitives, Form kernel with fine-grained field subscriptions, custom popovers (`DatePicker`, `TimePicker`, `ColorPicker`), enterprise `DataTable` & `VirtualList`, spatial workbench (`SplitPanel`, `FloatingWindow`, `MagneticWorkspace`, `PropertyGrid`, `ShortcutRecorder`), and AI-native UI (`StreamingMarkdown`, `MessageBranch`, `ExecutionPlan`, `ApprovalCard`, `DiffViewer`).
- **Accessible & Internationalized**: Automated WCAG 2.2 AA contrast verification (`pnpm check:contrast`), axe and ARIA contract audits in Chromium, Firefox and WebKit, `LocaleProvider` (`zh-CN`, `en-US`, `ja-JP`, `ar-SA` with automatic RTL), and `Clean` / `Studio` / `Expressive` / `Touch` visual presets.
- **Zero-Tailwind-Required & Domain CSS**: Import `@wii/ui/styles.css` or load only what you need via `@wii/ui/styles/{base,forms,data,workspace,ai,motion}.css`.
- **AI & Designer Ecosystem**: Machine-readable `COMPONENTS.json`, W3C DTCG (`tokens.dtcg.json`) & Figma Variables (`figma-variables.json`) exports, read-only MCP server (`pnpm mcp`), and CLI (`pnpm wii`).

## Quick Start

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Key Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Launch the interactive component browser & Theme Token Editor |
| `pnpm check:docs` | Validate `COMPONENTS.json`, `COMPONENTS.md`, and all local documentation links |
| `pnpm check:contrast` | Verify 22 light/dark WCAG 2.2 AA token contrast pairs |
| `pnpm check:tokens` | Check exported token values against CSS presets, density and motion |
| `pnpm check:ssr` | Pure Node.js SSR render check (zero `window`/`document` globals) |
| `pnpm tokens:export` | Export W3C DTCG & Figma Variables JSON from `packages/tokens/theme.css` |
| `pnpm mcp` | Start the read-only Wii UI stdio MCP server |
| `pnpm wii help` | Run the Wii UI CLI (`search`, `info`, `list`, `add`, `diff`, `theme`, `audit`, `doctor`) |
| `pnpm test` | Run Vitest unit, SSR, property-based, and tooling test suites |
| `pnpm test:e2e` | Run Playwright interaction and accessibility audits in Chromium, Firefox and WebKit |

## Documentation

- Chinese README & full architecture index: [README.md](README.md)
- Component catalog: [COMPONENTS.md](COMPONENTS.md) & [COMPONENTS.json](COMPONENTS.json)
- Contributing & Code of Conduct: [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Security & Changelog: [SECURITY.md](SECURITY.md), [CHANGELOG.md](CHANGELOG.md)
