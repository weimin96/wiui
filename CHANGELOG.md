# Changelog

All notable changes to Wii UI are documented in this file.
Current packages remain in private pre-release (`0.0.0`, component maturity `preview`).

## Unreleased (`0.0.0`)

### Added
- **Form Kernel & Advanced Controls**: External `FormStore` with `useSyncExternalStore` fine-grained field subscriptions, `createForm<Values>()`, Standard Schema validation, `Form.ErrorSummary`, async validation cancellation, draft persistence/restore, `FieldArray`, `NumberInput`, `RangeSlider`, `CheckboxGroup`, `MultiSelect`, `DateRangePicker`, `Dropzone`, `MaskedInput`, and custom popover `DatePicker` / `TimePicker` / `ColorPicker`.
- **Async Interaction Patterns**: `useLatestAsync`, `useOptimisticAction`, `useIdempotentAction`, `useAsyncDialog`, `usePaginatedState`, `useScopedState`, and `docs/async-patterns.md`.
- **Core Primitives & Layout**: `Slot`, `Accordion`, `Collapsible`, `SegmentedControl`, `TagsInput`, `SearchInput`, `PasswordInput`, `InputGroup`, `BottomSheet` (150 cataloged components total).
- **Internationalization, Touch & Isolation**: `LocaleProvider` (`zh-CN`, `en-US`, `ja-JP`, `ar-SA` with automatic RTL direction), `touch` visual preset, `createOverlayManager()` multi-root overlay isolation, and 6 domain CSS entrypoints (`base/forms/data/workspace/ai/motion.css`).
- **Quality, Tooling & AI Ecosystem**: `pnpm check:contrast` (22 WCAG 2.2 AA token pairs), Chromium ARIA contract audit (`e2e/a11y-audit.spec.ts`), SSR `renderToString` tests, property-based AI/DataTable invariants, read-only Wii UI MCP Server (`pnpm mcp`), and Wii UI CLI (`pnpm wii`).

### Fixed
- Eliminated AI protocol cross-session composite key collisions on colon-containing IDs and out-of-order terminal state regressions.
- Prevented `Button asChild disabled` child click bypass via `Slot` event interception order.
- Fixed `DataTable` cross-page selection scope (`cross-page`), server-side manual pagination/sorting/filtering, and multi-column sticky `pinned` offsets.
- Fixed `VirtualList` dynamic height overlap using `ResizeObserver` per-row tracking.
- Fixed `AsyncButton` accessible name preservation during default pending state and isolated `onSuccess` UI errors from business request retries.
- Removed the 24-prop truncation limit in `scripts/generate-api-manifest.mjs`.
