import type { Page } from '@playwright/test'

export type VirtualPerfBundle = {
  css: string[]
  js: string[]
}

export function buildVirtualPerfBundle(): Promise<VirtualPerfBundle>

export function mountVirtualPerfPage(page: Page, bundle: VirtualPerfBundle): Promise<void>
