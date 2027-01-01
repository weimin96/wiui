# WiUI

[![CI](https://github.com/weimin96/wiui/actions/workflows/ci.yml/badge.svg)](https://github.com/weimin96/wiui/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-weimin96.github.io%2Fwiui-blue.svg)](https://weimin96.github.io/wiui/)
[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

[简体中文](README.md) | **English**

> **A React 19 UI and interaction system for AI-native applications, professional workspaces, and data-intensive software.**

## Overview

WiUI (`@weimin96/wiui`) pairs a self-contained React 19 component library with framework-agnostic interaction algorithms (`@weimin96/wiui-interaction`) and W3C DTCG / Figma design tokens (`@weimin96/wiui-tokens`). It is organized around four capability pillars:

- **WiUI Core**: Accessible primitives, typed `Form` & `SchemaForm`, overlay/focus management, and 4 visual presets (`clean`, `studio`, `expressive`, `touch`).
- **WiUI Data**: 2D virtualized `DataGrid` with row/column identity safety, pinned columns, server-side block caching (`createGridDataSource`), multi-column `DataTable`, `TreeGrid`, `QueryBuilder`, `JSONEditor`, `Sparkline`, `Trend`, and `Heatmap`.
- **WiUI Workspace**: Spatial `DockLayout` with layout undo/redo, `SplitPanel`, `FloatingWindow`, `PropertyGrid`, `MultiObjectInspector`, `LayerPanel`, `HistoryPanel`, `MiniMap`, unified `CommandRegistry`, and `TransactionBus`.
- **WiUI AI**: Resilient SSE `createAIStreamRuntime` with explicit completion policies, incremental `StreamingMarkdown`, `RunInspector`, `ToolCallTree`, `ChangeReview`, `ApprovalQueue`, `ConversationTree`, `ContextInspector`, and `CostBreakdown`.

No Tailwind CSS dependency is required. Styles can be loaded globally, by domain, or per component.

**Maturity Tiers** (`COMPONENTS.json`, 202 total entries: 194 components + 8 flagship Registry Blocks): **36** core primitives & flagship engines (`Button`, `Input`, `Form`, `Dialog`, `Select`, `Combobox`, `DatePicker`, `DataTable`, `DataGrid`, `Tree`, `VirtualList`, `DockLayout`, `SplitPanel`, `CommandCenter`, `ChatComposer`, etc.) are `stable`, **16** high-frequency complex components are `beta`, and the remaining specialized components are `preview`.

Live Playground: [weimin96.github.io/wiui](https://weimin96.github.io/wiui/)

## Installation

Requires **React 19**, **React DOM 19**, and **Node.js 24+**.

```sh
npm install @weimin96/wiui@beta
```

### Quick Start (Vite / React 19)

```tsx
import { Button, Dialog, UIProvider } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

export function App() {
  return (
    <UIProvider theme="light" preset="studio" density="default">
      <Dialog.Root>
        <Dialog.Trigger>
          <Button variant="primary">Create Workspace</Button>
        </Dialog.Trigger>
        <Dialog.Content>
          <Dialog.Header>
            <Dialog.Title>Create Workspace</Dialog.Title>
          </Dialog.Header>
          <Dialog.Body>Configure panels, data sources, and agent policies.</Dialog.Body>
        </Dialog.Content>
      </Dialog.Root>
    </UIProvider>
  )
}
```

### Next.js App Router (RSC / SSR)

Import `@weimin96/wiui/styles.css` in your root layout and render interactive WiUI components inside `'use client'` boundaries. Pure Node SSR and Next.js App Router hydration are continuously verified by `pnpm check:ssr` and `pnpm check:nextjs`.

### Per-Component Tree-Shaking

Every component exposes a dedicated JS and CSS entry point:

```tsx
import { Button } from '@weimin96/wiui/button'
import '@weimin96/wiui/styles/button.css'
```

### Optional VT terminal

Install the optional MIT peers `@xterm/xterm@6.0.0` and `@xterm/addon-fit@0.11.0` only for terminal consumers. Use `import { Terminal } from '@weimin96/wiui/terminal'` and `import '@weimin96/wiui/styles/terminal.css'`; neither is loaded by the core entry. `onData` and `onResize` connect to a host-authorized PTY, and `await handle.write(chunk)` provides parser backpressure. The component owns display and input, not command execution or remote authorization. The default streaming VT filter blocks host-side effects and queries, and explicit paste is restricted to safe single-line text. [Official xterm.js API](https://xtermjs.org/docs/api/terminal/classes/terminal/).

## Design System & Visual Presets

WiUI ships 6 explicit elevation/surface layers (`--wii-layer-{canvas,surface,panel,control,overlay,focus}`), light/dark/system/high-contrast themes, 3 densities (`compact`, `default`, `comfortable`), and 4 visual presets:

| Preset | Target Product |
| --- | --- |
| `clean` | Crisp commercial SaaS & admin consoles |
| `studio` | IDEs, GIS/CAD editors, high-density pro software |
| `expressive` | AI products, creative workspaces |
| `touch` | Tablets, kiosks, touch-first layouts |

> **Non-Goal — No Figma Component Library**: WiUI is strictly code-first. While design tokens are exported as W3C DTCG and Figma Variables JSON, WiUI **explicitly does not provide or maintain a `.fig` Figma component library**; code and the live Playground Calibration Matrix are the single source of truth.

## Internationalization & RTL

`zh-CN` is bundled by default. Load additional locales on demand (`en-US`, `ja-JP`, `ar-SA` with automatic RTL direction, locale-aware `DatePicker` week start, compact number formatting, plain dates, and time zone formatting):

```tsx
import { UIProvider } from '@weimin96/wiui'
import { enUS } from '@weimin96/wiui/locale/en-US'

<UIProvider locale="en-US" messages={enUS}>
  <App />
</UIProvider>
```

## AI-Native Developer Experience (CLI, MCP & Codemod)

- **Catalog & API Manifest**: Machine-readable `COMPONENTS.json` and auto-generated `api-manifest.json`.
- **Read-Only MCP Server** (`pnpm mcp`): Provides `search_components`, `get_component` (with `aiGuidance`), `get_design_tokens`, `validate_usage`, `validate_props`, `get_patterns`, `get_accessibility`, and `get_compatibility`.
- **CLI** (`pnpm wii help`): Search components, inspect props, and install flagship Registry Blocks (`WorkbenchIDE`, `ChatWorkspace`, `DataStudio`, `ProfessionalWorkspace`).
- **Migration Codemod** (`pnpm codemod <dir> --dry-run`): Automated upgrades for `UIProvider` locale messages and deprecated APIs.

## Monorepo Layout

| Path | Description |
| --- | --- |
| `packages/ui` | `@weimin96/wiui` React 19 components, CSS, and per-component entries |
| `packages/interaction` | `@weimin96/wiui-interaction` React-free grid, dock, window, filter, command & transaction engines |
| `packages/tokens` | `@weimin96/wiui-tokens` CSS variables, DTCG, and Figma Variables |
| `packages/cli` | `@weimin96/wiui-cli` standalone CLI (`wiui init`, `wiui add <Block>`, `wiui doctor`) |
| `apps/playground` | Interactive component browser, Docs Hub (`?view=docs`), Theme Calibration Matrix & engineering lab |
| `registry` | Copyable flagship Registry Blocks (`DataStudio`, `ProfessionalWorkspace`, `WorkbenchIDE`, `ChatWorkspace`, etc.) |

## Quality Gates

```sh
pnpm build:ui        # Build packages + per-component entries + API manifest
pnpm test            # Vitest unit, integration & performance benchmark suite
pnpm check:api       # Zero breaking public API compatibility gate
pnpm check:catalog   # Catalog-vs-TypeScript export parity check
pnpm check:contrast  # WCAG 2.2 AA contrast verification
pnpm check:i18n      # Locale completeness & no hard-coded UI literal check
pnpm check:bundles   # Gzipped bundle size budget verification
```

## License

Apache License 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
