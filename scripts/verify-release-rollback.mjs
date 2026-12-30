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
  const outTgz = join(outDir, `wii-ui-${targetVersion}.tgz`)
  run('tar', ['-czf', outTgz, '-C', workDir, 'package'], outDir)
  return outTgz
}

const tempRoot = mkdtempSync(join(tmpdir(), 'wii-release-drill-'))
const tarballsDir = join(tempRoot, 'tarballs')
const appDir = join(tempRoot, 'consumer')
mkdirSync(tarballsDir, { recursive: true })
mkdirSync(join(appDir, 'src'), { recursive: true })

try {
  run('pnpm', ['--filter', '@wii/interaction', 'build'], root)
  run('pnpm', ['--filter', '@wii/ui', 'build'], root)
  run('pnpm', ['--filter', '@wii/tokens', 'pack', '--pack-destination', tarballsDir], root)
  run('pnpm', ['--filter', '@wii/interaction', 'pack', '--pack-destination', tarballsDir], root)
  run('pnpm', ['--filter', '@wii/ui', 'pack', '--pack-destination', tarballsDir], root)

  const files = readdirSync(tarballsDir)
  const tokensTgz = join(tarballsDir, files.find(f => f.startsWith('wii-tokens-')) ?? '')
  const interactionTgz = join(tarballsDir, files.find(f => f.startsWith('wii-interaction-')) ?? '')
  const uiV0Tgz = join(tarballsDir, files.find(f => f.startsWith('wii-ui-')) ?? '')
  assert(tokensTgz.endsWith('.tgz') && interactionTgz.endsWith('.tgz') && uiV0Tgz.endsWith('.tgz'))

  // Create a simulated next version tarball (0.1.0) for upgrade + rollback drill
  const uiV1Tgz = buildSimulatedVersionTarball(uiV0Tgz, '0.1.0', tarballsDir)

  const checksums = {
    'wii-tokens-0.0.0': sha256(tokensTgz),
    'wii-interaction-0.0.0': sha256(interactionTgz),
    'wii-ui-0.0.0': sha256(uiV0Tgz),
    'wii-ui-0.1.0': sha256(uiV1Tgz),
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
            '@wii/tokens': `file:${tokensTgz}`,
            '@wii/interaction': `file:${interactionTgz}`,
            '@wii/ui': `file:${uiTgzPath}`,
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
      `overrides:\n  "@wii/tokens": ${JSON.stringify(`file:${tokensTgz}`)}\n  "@wii/interaction": ${JSON.stringify(`file:${interactionTgz}`)}\nallowBuilds:\n  esbuild: true\n`,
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
import { Button, SplitPanel, UIProvider } from '@wii/ui'
import '@wii/ui/styles.css'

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
    JSON.parse(readFileSync(join(appDir, 'node_modules/@wii/ui/package.json'), 'utf8')).version

  // Phase 1: Install baseline v0.0.0 offline & save lockfile backup
  writeConsumerManifest(uiV0Tgz)
  run('pnpm', ['install', '--offline'], appDir)
  assert.equal(readInstalledUiVersion(), '0.0.0')
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)
  copyFileSync(join(appDir, 'pnpm-lock.yaml'), join(tempRoot, 'pnpm-lock.v0.yaml'))

  // Phase 2: Upgrade to v0.1.0 offline & verify build
  writeConsumerManifest(uiV1Tgz)
  run('pnpm', ['install', '--offline'], appDir)
  assert.equal(readInstalledUiVersion(), '0.1.0')
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)

  // Phase 3: Rollback to v0.0.0 + restore lockfile offline & verify build
  writeConsumerManifest(uiV0Tgz)
  copyFileSync(join(tempRoot, 'pnpm-lock.v0.yaml'), join(appDir, 'pnpm-lock.yaml'))
  run('pnpm', ['install', '--offline', '--frozen-lockfile'], appDir)
  assert.equal(readInstalledUiVersion(), '0.0.0')
  run('pnpm', ['typecheck'], appDir)
  run('pnpm', ['build'], appDir)

  console.log('Release offline install + upgrade + rollback drill PASSED:')
  console.log(JSON.stringify({ steps: ['install@0.0.0', 'upgrade@0.1.0', 'rollback@0.0.0'], checksums }, null, 2))
} finally {
  rmSync(resolve(tempRoot), { recursive: true, force: true })
}
