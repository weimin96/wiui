import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const baseVersion = JSON.parse(readFileSync(join(root, 'packages/ui/package.json'), 'utf8')).version
const targetVersion = baseVersion.includes('-')
  ? `${baseVersion.split('-')[0]}-drill.1`
  : baseVersion.replace(/(\d+)$/, (_, patch) => String(Number(patch) + 1))

function run(cmd, args, cwd) {
  return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function sha256(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex')
}

function buildSimulatedVersionTarball(baseTgzPath, targetVersion, outDir) {
  const workDir = join(outDir, `repack-${targetVersion}`)
  mkdirSync(workDir, { recursive: true })
  run('tar', ['-xzf', baseTgzPath, '-C', workDir], outDir)
  const pkgPath = join(workDir, 'package/package.json')
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  pkg.version = targetVersion
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2))
  const outTgz = join(outDir, `weimin96-wiui-${targetVersion}.tgz`)
  run('tar', ['-czf', outTgz, '-C', workDir, 'package'], outDir)
  return outTgz
}

const tempRoot = mkdtempSync(join(tmpdir(), 'wii-release-drill-'))
const tarballsDir = join(tempRoot, 'tarballs')
const appDir = join(tempRoot, 'consumer')
mkdirSync(tarballsDir, { recursive: true })
mkdirSync(join(appDir, 'src'), { recursive: true })

try {
  run('pnpm', ['--filter', '@weimin96/wiui-interaction', 'build'], root)
  run('pnpm', ['--filter', '@weimin96/wiui', 'build'], root)
  run('pnpm', ['--filter', '@weimin96/wiui-tokens', 'pack', '--pack-destination', tarballsDir], root)
  run('pnpm', ['--filter', '@weimin96/wiui-interaction', 'pack', '--pack-destination', tarballsDir], root)
  run('pnpm', ['--filter', '@weimin96/wiui', 'pack', '--pack-destination', tarballsDir], root)

  const files = readdirSync(tarballsDir)
  const tokensTgz = join(tarballsDir, files.find(f => f.startsWith('weimin96-wiui-tokens-')) ?? '')
  const interactionTgz = join(tarballsDir, files.find(f => f.startsWith('weimin96-wiui-interaction-')) ?? '')
  const uiV0Tgz = join(tarballsDir, files.find(f => /^weimin96-wiui-\d+\.\d+\.\d+(?:[-+].+)?\.tgz$/.test(f)) ?? '')
  assert(tokensTgz.endsWith('.tgz') && interactionTgz.endsWith('.tgz') && uiV0Tgz.endsWith('.tgz'))

  // Create a simulated next version tarball for upgrade + rollback drill
  const uiV1Tgz = buildSimulatedVersionTarball(uiV0Tgz, targetVersion, tarballsDir)

  const checksums = {
    [`weimin96-wiui-tokens-${baseVersion}`]: sha256(tokensTgz),
    [`weimin96-wiui-interaction-${baseVersion}`]: sha256(interactionTgz),
    [`weimin96-wiui-${baseVersion}`]: sha256(uiV0Tgz),
    [`weimin96-wiui-${targetVersion}`]: sha256(uiV1Tgz),
  }

  const writeConsumerManifest = uiTgzPath => {
    writeFileSync(
      join(appDir, 'package.json'),
      JSON.stringify(
        {
          name: 'wii-offline-rollback-drill',
          version: '0.0.0',
          private: true,
          type: 'module',
          scripts: {
            typecheck: 'tsc --noEmit',
            build: 'vite build',
          },
          dependencies: {
            '@weimin96/wiui-tokens': `file:${tokensTgz}`,
            '@weimin96/wiui-interaction': `file:${interactionTgz}`,
            '@weimin96/wiui': `file:${uiTgzPath}`,
            react: '^19.3.1',
            'react-dom': '^19.3.1',
          },
          devDependencies: {
            '@types/react': '^19.3.4',
            '@types/react-dom': '^19.3.0',
            '@vitejs/plugin-react': '^5.2.0',
            typescript: '^5.9.3',
            vite: '^7.3.8',
          },
        },
        null,
        2,
      ),
    )
    writeFileSync(
      join(appDir, 'pnpm-workspace.yaml'),
      `overrides:\n  "@weimin96/wiui-tokens": ${JSON.stringify(`file:${tokensTgz}`)}\n  "@weimin96/wiui-interaction": ${JSON.stringify(`file:${interactionTgz}`)}\nallowBuilds:\n  esbuild: true\n`,
    )
  }

  writeFileSync(
    join(appDir, 'vite.config.ts'),
    `import { defineConfig } from 'vite'\nimport react from '@vitejs/plugin-react'\nexport default defineConfig({ plugins: [react()] })\n`,
  )
  writeFileSync(
    join(appDir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        jsx: 'react-jsx',
        strict: true,
        noEmit: true,
        skipLibCheck: true,
      },
      include: ['src'],
    }),
  )
  writeFileSync(
    join(appDir, 'index.html'),
    `<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>`,
  )
  writeFileSync(
    join(appDir, 'src/main.tsx'),
    `import { createRoot } from 'react-dom/client'
import { Button, SplitPanel, UIProvider } from '@weimin96/wiui'
import '@weimin96/wiui/styles.css'

createRoot(document.getElementById('root')!).render(
  <UIProvider theme="light">
    <SplitPanel.Group storageKey="drill-layout-v1">
      <SplitPanel.Pane id="a" defaultSize={40}><Button variant="primary">主操作</Button></SplitPanel.Pane>
      <SplitPanel.Handle before="a" after="b" />
      <SplitPanel.Pane id="b" defaultSize={60}>详情</SplitPanel.Pane>
    </SplitPanel.Group>
  </UIProvider>,
)
`,
  )

  const readInstalledUiVersion = () =>
    JSON.parse(readFileSync(join(appDir, 'node_modules/@weimin96/wiui/package.json'), 'utf8')).version

  // Phase 1: Install baseline version offline & save lockfile backup
  writeConsumerManifest(uiV0Tgz)
  run('pnpm', ['install', '--offline'], appDir)
  assert.equal(readInstalledUiVersion(), baseVersion)
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)
  copyFileSync(join(appDir, 'pnpm-lock.yaml'), join(tempRoot, 'pnpm-lock.v0.yaml'))

  // Phase 2: Upgrade to the simulated next version offline & verify build
  writeConsumerManifest(uiV1Tgz)
  // The simulated upgrade intentionally changes package.json before the
  // lockfile is refreshed, so opt out of pnpm's CI frozen-lockfile default.
  run('pnpm', ['install', '--offline', '--no-frozen-lockfile'], appDir)
  assert.equal(readInstalledUiVersion(), targetVersion)
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)

  // Phase 3: Rollback to baseline + restore lockfile offline & verify build
  writeConsumerManifest(uiV0Tgz)
  copyFileSync(join(tempRoot, 'pnpm-lock.v0.yaml'), join(appDir, 'pnpm-lock.yaml'))
  run('pnpm', ['install', '--offline', '--frozen-lockfile'], appDir)
  assert.equal(readInstalledUiVersion(), baseVersion)
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)

  console.log('Release offline install + upgrade + rollback drill PASSED:')
  console.log(JSON.stringify({ steps: [`install@${baseVersion}`, `upgrade@${targetVersion}`, `rollback@${baseVersion}`], checksums }, null, 2))
} finally {
  rmSync(resolve(tempRoot), { recursive: true, force: true })
}
