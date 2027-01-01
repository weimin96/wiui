import { describe, expect, it } from 'vitest'
import catalog from '../COMPONENTS.json'
import { demoGroupAssignments, demoGroupByComponent, loadDemoForComponent } from '../apps/playground/src/browser/demo-loader.js'

/** Use the same lazy registry as the actual browser, rather than a second
 * manually maintained registry which falls behind new component groups. */
const allDemos = () => Promise.all(catalog.components.map(async component => ({
  name: component.name,
  demo: await loadDemoForComponent(component.name),
})))

describe('Component browser catalog coverage', () => {
  it('provides a live example for every catalog component', async () => {
    const missing = (await allDemos()).filter(entry => !entry.demo).map(entry => entry.name)
    expect(missing).toEqual([])
  })

  it('each example declares render and code, with valid variant ids', async () => {
    for (const { name, demo } of await allDemos()) {
      expect(demo, name).toBeTruthy()
      expect(typeof demo!.render).toBe('function')
      expect(typeof demo!.code).toBe('function')
      const variants = demo!.variants ?? [{ id: 'default', label: '默认' }]
      expect(variants.length).toBeGreaterThan(0)
      expect(new Set(variants.map(variant => variant.id)).size, name).toBe(variants.length)
      for (const variant of variants) {
        expect(demo!.code(variant.id)).toBeTypeOf('string')
        expect(demo!.code(variant.id).length).toBeGreaterThan(0)
      }
    }
  })

  it('lazy demo loader assigns every catalog component to exactly one group', () => {
    const catalogNames = new Set(catalog.components.map(component => component.name))
    expect(catalogNames.size).toBe(catalog.components.length)
    const assignments = demoGroupAssignments.map(([name]) => name)
    expect(new Set(assignments).size).toBe(assignments.length)
    const loaderNames = Object.keys(demoGroupByComponent)
    expect(new Set(loaderNames)).toEqual(new Set(assignments))
    expect(loaderNames.filter(name => !catalogNames.has(name))).toEqual([])
    expect(catalog.components.map(component => component.name).filter(name => !(name in demoGroupByComponent))).toEqual([])
  })

  it('provides a Chinese display name for every catalog component', () => {
    const missing = catalog.components.filter(component => !component.zhName?.trim())
    expect(missing.map(component => component.name)).toEqual([])
  })
})
