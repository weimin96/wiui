import { describe, expect, it } from 'vitest'
import catalog from '../COMPONENTS.json'
import { featuredDemos } from '../apps/playground/src/browser/demos-featured.js'
import { uiControlsDemos } from '../apps/playground/src/browser/demos-ui-controls.js'
import { uiDisplayDemos } from '../apps/playground/src/browser/demos-ui-display.js'
import { workspaceDemos } from '../apps/playground/src/browser/demos-workspace.js'
import { terminalDemos } from '../apps/playground/src/browser/demos-terminal.js'
import { dataDemos } from '../apps/playground/src/browser/demos-data.js'
import { aiDemos } from '../apps/playground/src/browser/demos-ai.js'
import { blocksMotionDemos } from '../apps/playground/src/browser/demos-blocks-motion.js'
import { effectsDemos } from '../apps/playground/src/browser/demos-effects.js'
import { collectDemos } from '../apps/playground/src/browser/demos-collect.js'
import { detailDemos } from '../apps/playground/src/browser/demos-detail.js'
import { reactbitsDemos } from '../apps/playground/src/browser/demos-reactbits.js'
import { mediaAiDemos } from '../apps/playground/src/browser/demos-media-ai.js'
import { showcaseDemos } from '../apps/playground/src/browser/demos-showcase.js'
import { formV2Demos } from '../apps/playground/src/browser/demos-forms.js'
import type { DemoRegistry } from '../apps/playground/src/browser/types.js'
import { demoGroupByComponent } from '../apps/playground/src/browser/demo-loader.js'

const allDemos: DemoRegistry = {
  ...uiControlsDemos,
  ...uiDisplayDemos,
  ...workspaceDemos,
  ...terminalDemos,
  ...dataDemos,
  ...aiDemos,
  ...blocksMotionDemos,
  ...effectsDemos,
  ...collectDemos,
  ...detailDemos,
  ...reactbitsDemos,
  ...mediaAiDemos,
  ...showcaseDemos,
  ...formV2Demos,
  ...featuredDemos,
}

describe('Component browser catalog coverage', () => {
  it('provides a live example for every catalog component', () => {
    const missing = catalog.components
      .map(component => component.name)
      .filter(name => !(name in allDemos))
    expect(missing).toEqual([])
  })

  it('each example declares render and code, with valid variant ids', () => {
    for (const component of catalog.components) {
      const demo = allDemos[component.name]
      expect(demo, component.name).toBeTruthy()
      expect(typeof demo!.render).toBe('function')
      expect(typeof demo!.code).toBe('function')
      const variants = demo!.variants ?? [{ id: 'default', label: '默认' }]
      expect(variants.length).toBeGreaterThan(0)
      for (const variant of variants) {
        expect(demo!.code(variant.id)).toBeTypeOf('string')
        expect(demo!.code(variant.id).length).toBeGreaterThan(0)
      }
    }
  })

  it('lazy demo loader assigns every catalog component to exactly one group', () => {
    const catalogNames = new Set(catalog.components.map(component => component.name))
    const loaderNames = Object.keys(demoGroupByComponent)
    expect(new Set(loaderNames).size).toBe(loaderNames.length)
    expect(loaderNames.filter(name => !catalogNames.has(name))).toEqual([])
    expect(catalog.components.map(component => component.name).filter(name => !(name in demoGroupByComponent))).toEqual([])
  })

  it('provides a Chinese display name for every catalog component', () => {
    const missing = catalog.components.filter(component => !component.zhName?.trim())
    expect(missing.map(component => component.name)).toEqual([])
  })
})
