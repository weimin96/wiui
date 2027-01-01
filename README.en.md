# wiui

[![CI](https://github.com/weimin96/wiui/actions/workflows/ci.yml/badge.svg)](https://github.com/weimin96/wiui/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-weimin96.github.io%2Fwiui-blue.svg)](https://weimin96.github.io/wiui/)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

A React 19 component library and interaction system for dense workbenches, data-intensive applications, and AI-native products. Package name: `@weimin96/wiui`.

## Overview

wiui provides a shared set of UI components, interaction algorithms, and design tokens focused on high-density layouts, keyboard and focus management, async feedback, large data rendering, and AI interfaces. Components ship with their own styles, require no Tailwind setup, and drop into any React 19 project.

This is a `0.1.0-beta.0` preview (npm `beta` tag): all 162 components and Registry Blocks listed in `COMPONENTS.json` are implemented at `preview` maturity.

Live demo: [weimin96.github.io/wiui](https://weimin96.github.io/wiui/)

## Features

- **Component set**: primitives and controls, a form kernel, overlays, `DataTable`, `VirtualList`, spatial workbench pieces (`SplitPanel`, `FloatingWindow`, `Workspace`, `Inspector`), AI-native UI (`StreamingText`, `ExecutionPlan`, `ApprovalCard`, `DiffViewer`), and shadcn Registry Blocks.
- **Accessibility**: WCAG 2.2 AA contrast verification, axe and ARIA contract tests in Chromium, Firefox, and WebKit, plus keyboard navigation and focus restoration.
- **Internationalization**: only `zh-CN` is bundled by default; import `en-US`, `ja-JP`, or `ar-SA` bundles on demand from `@weimin96/wiui/locale/*`. Arabic enables RTL automatically.
- **Theming**: `clean` / `studio` / `expressive` / `touch` presets, light / dark / system color schemes, and three density levels.
- **No Tailwind required**: import the full `styles.css`, a domain entry from `styles/{base,forms,data,workspace,ai,motion,rtl,a11y}.css`, or a per-component `styles/<component>.css`. Component subpath entries are available at `@weimin96/wiui/<component>`.
- **Tooling**: machine-readable `COMPONENTS.json`, W3C DTCG and Figma Variables exports, a read-only MCP server, and a CLI.

## Requirements

- Node.js 24
- pnpm 11.22.0
- React and React DOM 19 (`peerDependencies`)

## Install

The current preview is distributed under the npm `beta` tag:

```sh
npm install @weimin96/wiui@beta
# or pin the preview version
npm install @weimin96/wiui@0.1.0-beta.0
```

## Getting Started

```sh
git clone https://github.com/weimin96/wiui.git
cd wiui
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed in the terminal to browse components and switch variants, themes, and locales. Visit `/?view=lab` for the engineering lab; `pnpm dev:demo` starts the standalone demo app on port 4174.

Install Playwright browsers once before running browser tests:

```sh
pnpm exec playwright install chromium firefox webkit
```

## Usage

```tsx
import { Button, Dialog, UIProvider } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

export function App() {
  return (
    <UIProvider theme="light" density="default">
      <Dialog.Root>
        <Dialog.Trigger>
          <Button variant="primary">New item</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>New item</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Form content</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    </UIProvider>
  )
}
```

Reference the workspace package from another package in the repository:

```json
{
  "dependencies": {
    "@weimin96/wiui": "workspace:*"
  }
}
```

## On-Demand Imports

The root entry supports tree shaking. For smaller dev-time module graphs or precise style control, import a component entry together with its component stylesheet:

```tsx
import { Button } from '@weimin96/wiui/button'
import '@weimin96/wiui/styles/button.css'
```

Heavy components can be loaded lazily:

```tsx
const DataTable = lazy(() =>
  import('@weimin96/wiui/data-table').then(module => ({ default: module.DataTable }))
)
```

Per-component stylesheets are generated from the authored style partials by `scripts/generate-public-entries.mjs`, including the required tokens, foundation rules, states, and keyframes.

## Locales

`zh-CN` is bundled by default. Load other locales explicitly and pass them to `UIProvider`:

```tsx
import { UIProvider } from '@weimin96/wiui'
import { enUS } from '@weimin96/wiui/locale/en-US'

<UIProvider locale="en-US" messages={enUS}>
  <App />
</UIProvider>
```

Available bundles: `locale/zh-CN`, `locale/en-US`, `locale/ja-JP`, `locale/ar-SA`. The `locale` string only drives `Intl` formatting and text direction; `messages` supplies the catalog. When upgrading from 0.0.0, code that only set `locale="en-US"` must now also pass `messages={enUS}` (and switch `messages` together with `locale`); development builds warn when a non-Chinese locale has no catalog.

## Repository Layout

| Path | Description |
| --- | --- |
| `packages/ui` | `@weimin96/wiui`: components, styles, and public types |
| `packages/interaction` | `@weimin96/wiui-interaction`: React-free geometry, snapping, overlay positioning, and persistence algorithms |
| `packages/tokens` | `@weimin96/wiui-tokens`: semantic color, density, and motion variables |
| `apps/playground` | Component browser and engineering lab |
| `demo` | Standalone consumer example without Tailwind |
| `registry` | shadcn Registry Blocks |
| `stories` / `tests` / `e2e` | Storybook stories, Vitest suites, and Playwright tests |

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the component browser |
| `pnpm dev:demo` | Start the standalone demo app |
| `pnpm build` | Typecheck and build the browser and demo |
| `pnpm build:ui` | Build the UI package and generate the API manifest |
| `pnpm lint` / `pnpm typecheck` | Lint and typecheck |
| `pnpm test` | Run Vitest unit tests |
| `pnpm test:e2e` | Playwright interaction and accessibility tests across Chromium, Firefox, and WebKit |
| `pnpm test:visual` | Chromium visual regression |
| `pnpm storybook` / `pnpm build:storybook` | Run or build Storybook |
| `pnpm check:catalog` | Verify catalog entries against public exports |
| `pnpm check:api` | Public API compatibility gate |
| `pnpm check:contrast` | Light / dark semantic color contrast verification |
| `pnpm check:tokens` | Verify exported tokens against CSS presets, density, and motion |
| `pnpm check:ssr` | Pure Node.js SSR render check |
| `pnpm check:consumer` | Blank-consumer install and pack verification |
| `pnpm check:release` | Offline upgrade and rollback drill |
| `pnpm wii help` | CLI for search, info, Registry Block install, and upgrade |
| `pnpm mcp` | Start the read-only MCP server |

`pnpm check` runs the full gate: lint, typecheck, builds, catalog and public type comparison, API compatibility, example compilation, bundle and performance budgets, Next.js SSR / RSC, tokens, contrast, pure-Node SSR, registry validation, unit tests, Storybook, Playwright, consumer packaging, and the offline rollback drill.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) first. Report security issues privately as described in [SECURITY.md](SECURITY.md). See [CHANGELOG.md](CHANGELOG.md) for notable changes and [README.md](README.md) for the Chinese guide.

Licensed under the Apache License 2.0; see [NOTICE](NOTICE) for attribution.

## License

[Apache License 2.0](LICENSE) © 2026 wiui Contributors
