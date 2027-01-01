import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

function json(path: string) { return JSON.parse(readFileSync(path, 'utf8')) }

describe('optional terminal package boundary', () => {
  it('uses pinned optional MIT peers, explicit separate runtime/styles, no core imports, and accurate generated API guidance', () => {
    const pkg = json('packages/ui/package.json')
    expect(pkg.peerDependencies['@xterm/xterm']).toBe('6.0.0')
    expect(pkg.peerDependencies['@xterm/addon-fit']).toBe('0.11.0')
    expect(pkg.peerDependenciesMeta['@xterm/xterm'].optional).toBe(true)
    expect(pkg.peerDependenciesMeta['@xterm/addon-fit'].optional).toBe(true)
    expect(pkg.dependencies['@xterm/xterm']).toBeUndefined()
    expect(pkg.dependencies['@xterm/addon-fit']).toBeUndefined()
    expect(pkg.exports['./terminal']).toEqual({ types: './dist/entries/terminal.d.ts', import: './dist/entries/terminal.js' })
    expect(pkg.exports['./styles/terminal.css']).toBe('./styles/terminal.css')
    expect(readFileSync('packages/ui/src/index.tsx', 'utf8')).not.toMatch(/from ['"].*terminal\.js['"]/)
    expect(readFileSync('packages/ui/styles.css', 'utf8')).not.toMatch(/terminal|xterm/)
    expect(readFileSync('packages/ui/styles/terminal.css', 'utf8')).toContain('@xterm/xterm/css/xterm.css')
    const manifest = json('apps/playground/src/api-manifest.json')
    const entry = manifest.components.find((component: { name: string }) => component.name === 'Terminal')
    expect(entry.importSnippet).toBe("import { Terminal } from '@weimin96/wiui/terminal'")
    expect(entry.props.map((prop: { name: string }) => prop.name)).toEqual(expect.arrayContaining(['onData', 'onResize', 'onReady', 'readOnly', 'disabled']))
  })
})
