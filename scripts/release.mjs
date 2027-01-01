import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dryRun =
  process.argv.includes('--dry-run') ||
  process.env.DRY_RUN === 'true' ||
  process.env.npm_config_dry_run === 'true' ||
  process.env.npm_config_dry_run === ''
const only = process.env.RELEASE_ONLY?.trim()

function run(command, args) {
  execFileSync(command, args, { cwd: root, stdio: 'inherit' })
}

const packages = [
  { dir: 'packages/tokens', name: '@weimin96/wiui-tokens' },
  { dir: 'packages/interaction', name: '@weimin96/wiui-interaction' },
  { dir: 'packages/ui', name: '@weimin96/wiui' },
  { dir: 'packages/cli', name: '@weimin96/wiui-cli' },
]
const manifests = packages.map(pkg => ({
  ...pkg,
  ...JSON.parse(readFileSync(resolve(root, pkg.dir, 'package.json'), 'utf8')),
}))
const version = manifests[0].version
for (const pkg of manifests) {
  assert.equal(pkg.version, version, `${pkg.name}@${pkg.version} diverged from fixed release version ${version}`)
  assert.equal(pkg.private, undefined, `${pkg.name} must be publishable`)
  assert.equal(pkg.publishConfig?.registry, 'https://registry.npmjs.org', `${pkg.name} must publish to the public npm registry`)
}

const npmTag = version.includes('-') ? version.split('-')[1].split('.')[0] : 'latest'
const releaseTag = process.env.GITHUB_EVENT_NAME === 'release' ? process.env.GITHUB_REF_NAME : null
if (releaseTag) assert.equal(releaseTag, `v${version}`, `Release tag ${releaseTag} does not match package version v${version}`)
const targets = only ? manifests.filter(pkg => pkg.name === only) : manifests
assert(targets.length > 0, `RELEASE_ONLY does not match a publishable package: ${only}`)
console.log(`Release plan: ${targets.map(pkg => `${pkg.name}@${version}`).join(', ')} -> npm tag "${npmTag}"${dryRun ? ' (dry run)' : ''}`)

// Build and run the same publish gates locally and in GitHub Actions.
run('pnpm', ['build:ui'])
run('pnpm', ['--filter', '@weimin96/wiui-cli', 'build'])
run('node', ['scripts/generate-public-entries.mjs', '--check'])
run('node', ['scripts/check-i18n.mjs'])
run('node', ['scripts/check-publish-manifest.mjs'])
run('pnpm', ['check:catalog'])
run('pnpm', ['check:api'])
run('pnpm', ['check:bundles'])
run('pnpm', ['check:contrast'])
run('pnpm', ['check:tokens'])
run('pnpm', ['check:ssr'])
run('pnpm', ['test'])
if (process.env.SKIP_BROWSER_E2E !== '1') {
  run('pnpm', ['--filter', '@weimin96/wiui-playground', 'build'])
  run('pnpm', ['--filter', '@weimin96/wiui-demo', 'build'])
  run('pnpm', ['test:e2e:core'])
}
run('pnpm', ['check:consumer'])
run('pnpm', ['check:release'])

const publishArgs = ['--access', 'public', '--no-git-checks', '--tag', npmTag]
if (dryRun) publishArgs.push('--dry-run')
for (const pkg of targets) {
  run('pnpm', ['--filter', pkg.name, 'publish', ...publishArgs])
}
console.log(dryRun ? 'Release dry run PASSED (nothing was published).' : `Published ${targets.length} package(s) with npm tag "${npmTag}".`)
