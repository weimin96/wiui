import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const root = process.cwd()
type CompatIssue = { code: string; component: string; prop?: string; detail: string }
type ApiSnapshot = { schemaVersion: number; components: Record<string, unknown> }
const { buildBaselineSnapshot, compareApiSnapshots } = (await import(
  pathToFileURL(resolve(root, 'scripts/api-compat-lib.mjs')).href
)) as {
  buildBaselineSnapshot: (manifest: unknown) => ApiSnapshot
  compareApiSnapshots: (base: ApiSnapshot, current: ApiSnapshot) => {
    breaking: CompatIssue[]
    warnings: CompatIssue[]
    additions: CompatIssue[]
  }
}

function manifestWith(props: Array<Record<string, unknown>>, extraParts?: unknown) {
  return {
    components: [
      {
        name: 'Widget',
        propTargetMember: null,
        propsType: 'WidgetProps',
        props,
        parts: (extraParts as never) ?? [],
      },
    ],
  }
}

describe('API compatibility report', () => {
  const tmpDirs: string[] = []
  afterEach(() => {
    for (const dir of tmpDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  it('retains documented compound member and precise required-native-attribute forwarding', () => {
    type Prop = {name:string; type:string; nativePropsType?:string}
    type Entry = {name:string;propTargetMember:string;parts:{name:string;props:Prop[]}[]}
    const manifest = JSON.parse(readFileSync(join(root,'apps/playground/src/api-manifest.json'),'utf8')) as {components:Entry[]}
    const toolbar = manifest.components.find(component => component.name === 'Toolbar')!
    expect(toolbar.propTargetMember).toBe('Button')
    const rootProps = toolbar.parts.find(part => part.name === 'Root')!.props
    expect(rootProps.map(prop => prop.name)).toEqual(expect.arrayContaining(['size','variant','...props']))
    const forwarded = rootProps.find(prop => prop.name === '...props')!
    expect(forwarded.type).toBe('ToolbarRootProps')
    expect(forwarded.nativePropsType).toBeUndefined()
    const buttonProps = toolbar.parts.find(part => part.name === 'Button')!.props.map(prop => prop.name)
    expect(buttonProps).toEqual(expect.arrayContaining(['loading','asChild']))
  })

  it('compares verified native forwarding rather than a renamed synthetic spread alias', () => {
    const native = 'DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>'
    const base = buildBaselineSnapshot(manifestWith([{ name: '...props', type: native, required: false }]))
    const snapshot = (nativePropsType?: string) => buildBaselineSnapshot(manifestWith([
      { name: '...props', type: 'SectionProps', required: false, nativePropsType },
    ]))
    expect(compareApiSnapshots(base, snapshot(native)).breaking).toHaveLength(0)
    for (const changed of [undefined, 'DetailedHTMLProps<HTMLAttributes<HTMLSpanElement>, HTMLSpanElement>'])
      expect(compareApiSnapshots(base, snapshot(changed)).breaking.map(issue => issue.code)).toContain('PROP_TYPE_CHANGED')
    expect(compareApiSnapshots(snapshot(native), snapshot(undefined)).breaking.map(issue => issue.code)).toContain('PROP_TYPE_CHANGED')
  })

  it('detects breaking removals, newly required props, type narrowing, enum removal and required additions', () => {
    const base = buildBaselineSnapshot(
      manifestWith([
        { name: 'removed', type: 'string', required: false },
        { name: 'optToReq', type: 'string', required: false },
        { name: 'kind', type: 'Kind', required: false, enumOptions: ['a', 'b'] },
        { name: 'kept', type: 'number | undefined', required: false },
        { name: 'dflt', type: 'number', required: false, defaultValue: '10' },
      ]),
    )
    const current = buildBaselineSnapshot(
      manifestWith([
        { name: 'optToReq', type: 'string', required: true },
        { name: 'kind', type: 'Kind', required: false, enumOptions: ['a'] },
        { name: 'kept', type: 'number', required: false },
        { name: 'dflt', type: 'number', required: false, defaultValue: '20' },
        { name: 'brandNewRequired', type: 'string', required: true },
        { name: 'niceToHave', type: 'string', required: false },
      ]),
    )
    const report = compareApiSnapshots(base, current)
    const codes = report.breaking.map((item: { code: string }) => item.code)
    expect(codes).toEqual(expect.arrayContaining([
      'PROP_REMOVED',
      'PROP_BECAME_REQUIRED',
      'ENUM_OPTION_REMOVED',
      'REQUIRED_PROP_ADDED',
    ]))
    expect(codes).not.toContain('PROP_TYPE_CHANGED') // `number | undefined` vs `number` optional difference ignored
    expect(report.warnings.map((item: { code: string }) => item.code)).toContain('PROP_DEFAULT_CHANGED')
    expect(report.additions.map((item: { code: string }) => item.code)).toEqual(['OPTIONAL_PROP_ADDED'])
  })

  it('CLI exits non-zero on breaking diff and zero on compatible diff or --update-baseline', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'wii-api-compat-'))
    tmpDirs.push(tmp)
    const baselineFile = join(tmp, 'baseline.json')
    const manifestFile = join(tmp, 'manifest.json')
    const script = join(root, 'scripts/check-api-compat.mjs')

    const baseManifest = manifestWith([{ name: 'size', type: 'Size', required: false, enumOptions: ['sm', 'md', 'lg'] }])
    writeFileSync(baselineFile, JSON.stringify(buildBaselineSnapshot(baseManifest)), 'utf8')
    writeFileSync(manifestFile, JSON.stringify(baseManifest), 'utf8')

    const same = spawnSync('node', [script, '--baseline', baselineFile, '--manifest', manifestFile], { encoding: 'utf8' })
    expect(same.status).toBe(0)
    expect(same.stdout).toContain('0 breaking')

    // Narrow enum option -> breaking -> exit 1
    writeFileSync(
      manifestFile,
      JSON.stringify(manifestWith([{ name: 'size', type: 'Size', required: false, enumOptions: ['sm', 'md'] }])),
      'utf8',
    )
    const breaking = spawnSync('node', [script, '--baseline', baselineFile, '--manifest', manifestFile], { encoding: 'utf8' })
    expect(breaking.status).toBe(1)
    expect(breaking.stderr).toContain('ENUM_OPTION_REMOVED')
    expect(breaking.stderr).toContain('Widget.size')

    // Update baseline explicitly -> subsequent check passes
    const update = spawnSync('node', [script, '--update-baseline', '--baseline', baselineFile, '--manifest', manifestFile], { encoding: 'utf8' })
    expect(update.status).toBe(0)
    const recheck = spawnSync('node', [script, '--baseline', baselineFile, '--manifest', manifestFile], { encoding: 'utf8' })
    expect(recheck.status).toBe(0)

    // Real checked-in baseline matches current manifest -> 0 breaking
    const real = spawnSync('node', [script], { encoding: 'utf8' })
    expect(real.status, real.stderr).toBe(0)
    expect(JSON.parse(readFileSync(join(root, 'scripts/api-baseline.json'), 'utf8')).schemaVersion).toBe(1)
  })
})
