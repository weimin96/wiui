# Changelog

All notable changes to wiui are documented in this file.
Current packages are published as pre-release `0.1.0-beta.0` (component maturity `preview`).

## 0.1.0-beta.0

### Packaging

- 三个包采用统一版本（`fixed`），首次以 `beta` 标签发布 `0.1.0-beta.0`
- 新增 156 个组件独立入口（`@weimin96/wiui/<component>`）与组件级 CSS（`@weimin96/wiui/styles/<component>.css`）
- 默认仅打包 `zh-CN` 文案，`en-US`、`ja-JP`、`ar-SA` 改为按需语言包子路径
- 移除发布包中无效的 `wii-source` 条件，开发期源码解析移至工作区别名
- 发布包补齐 README、LICENSE、NOTICE，并新增发布清单校验

### Added

- **Form Kernel & Advanced Controls**: External `FormStore` with `useSyncExternalStore` fine-grained field subscriptions, `createForm<Values>()`, Standard Schema validation, `Form.ErrorSummary`, async validation cancellation, draft persistence/restore, `FieldArray`, `NumberInput`, `RangeSlider`, `CheckboxGroup`, `MultiSelect`, `DateRangePicker`, `Dropzone`, `MaskedInput`, and custom popover `DatePicker` / `TimePicker` / `ColorPicker`.
- **Async Interaction Patterns**: `useLatestAsync`, `useOptimisticAction`, `useIdempotentAction`, `useAsyncDialog`, `usePaginatedState`, `useScopedState`, and async interaction patterns.
- **Core Primitives & Layout**: `Slot`, `Accordion`, `Collapsible`, `SegmentedControl`, `TagsInput`, `SearchInput`, `PasswordInput`, `InputGroup`, `BottomSheet` (150 cataloged components total).
- **Internationalization, Touch & Isolation**: `LocaleProvider` (`zh-CN`, `en-US`, `ja-JP`, `ar-SA` with automatic RTL direction), `touch` visual preset, `createOverlayManager()` multi-root overlay isolation, and 6 domain CSS entrypoints (`base/forms/data/workspace/ai/motion.css`).
- **Quality, Tooling & AI Ecosystem**: `pnpm check:contrast` (22 WCAG 2.2 AA token pairs), Chromium ARIA contract audit (`e2e/a11y-audit.spec.ts`), SSR `renderToString` tests, property-based AI/DataTable invariants, read-only wiui MCP Server (`pnpm mcp`), and wiui CLI (`pnpm wii`).

### Fixed
- Eliminated AI protocol cross-session composite key collisions on colon-containing IDs and out-of-order terminal state regressions.
- Prevented `Button asChild disabled` child click bypass via `Slot` event interception order.
- Fixed `DataTable` cross-page selection scope (`cross-page`), server-side manual pagination/sorting/filtering, and multi-column sticky `pinned` offsets.
- Fixed `VirtualList` dynamic height overlap using `ResizeObserver` per-row tracking.
- Fixed `AsyncButton` accessible name preservation during default pending state and isolated `onSuccess` UI errors from business request retries.
- Removed the 24-prop truncation limit in `scripts/generate-api-manifest.mjs`.
