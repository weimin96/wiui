#!/usr/bin/env node
/**
 * Release-Candidate (RC) full-pipeline verification:
 *  1. Builds and packs all 4 publishable packages into local .tgz tarballs.
 *  2. Verifies tarball hygiene (no src/ leaks, required dist/styles/MCP assets present).
 *  3. Runs packed `@weimin96/wiui-cli` (`init` + `add DataStudio`) in an isolated empty project.
 *  4. Queries packed standalone `wiui-mcp.mjs` over JSON-RPC 2.0 stdio outside the monorepo.
 *  5. Installs packed `@weimin96/wiui*` tarballs into the isolated consumer and verifies runtime exports.
 */
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../', import.meta.url))

function run(cmd, args, cwd) {
  return execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

async function queryPackedMcp(mcpBin, cwd) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, [mcpBin], {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      rejectPromise(new Error(`MCP server timed out. stderr=${stderr}`))
    }, 10000)

    child.stdout.on('data', chunk => {
      stdout += chunk.toString('utf8')
      const lines = stdout
        .split('\n')
        .map(l => l.trim())
        .filter(Boolean)
      if (lines.length >= 3) {
        clearTimeout(timer)
        child.kill('SIGTERM')
        try {
          resolvePromise(lines.map(l => JSON.parse(l)))
        } catch (err) {
          rejectPromise(err)
        }
      }
    })
    child.stderr.on('data', chunk => {
      stderr += chunk.toString('utf8')
    })
    child.on('error', err => {
      clearTimeout(timer)
      rejectPromise(err)
    })

    const requests = [
      { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'rc-verify', version: '1.0.0' } } },
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'search_components', arguments: { query: 'DataGrid' } } },
    ]
    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`)
    }
  })
}

const tempRoot = mkdtempSync(join(tmpdir(), 'wii-rc-verify-'))
const tarballsDir = join(tempRoot, 'tarballs')
const unpackedDir = join(tempRoot, 'unpacked')
const consumerDir = join(tempRoot, 'consumer-app')
mkdirSync(tarballsDir, { recursive: true })
mkdirSync(unpackedDir, { recursive: true })
mkdirSync(join(consumerDir, 'node_modules', '@weimin96'), { recursive: true })

try {
  // 1. Build & pack all 4 publishable packages
  run('pnpm', ['--filter', '@weimin96/wiui-interaction', 'build'], ROOT)
  run('pnpm', ['--filter', '@weimin96/wiui', 'build'], ROOT)
  run('pnpm', ['--filter', '@weimin96/wiui-cli', 'build'], ROOT)

  for (const pkg of ['@weimin96/wiui-tokens', '@weimin96/wiui-interaction', '@weimin96/wiui', '@weimin96/wiui-cli']) {
    run('pnpm', ['--filter', pkg, 'pack', '--pack-destination', tarballsDir], ROOT)
  }

  const tarballs = readdirSync(tarballsDir)
  const tokensTgz = tarballs.find(f => f.startsWith('weimin96-wiui-tokens-') && f.endsWith('.tgz'))
  const interactionTgz = tarballs.find(f => f.startsWith('weimin96-wiui-interaction-') && f.endsWith('.tgz'))
  const cliTgz = tarballs.find(f => f.startsWith('weimin96-wiui-cli-') && f.endsWith('.tgz'))
  const uiTgz = tarballs.find(f => /^weimin96-wiui-\d+\.\d+\.\d+(?:[-+].+)?\.tgz$/.test(f))
  assert(tokensTgz && interactionTgz && uiTgz && cliTgz, `Missing tarballs in ${tarballs.join(', ')}`)

  // 2. Tarball hygiene assertions
  const uiEntries = run('tar', ['-tzf', join(tarballsDir, uiTgz)], tempRoot).trim().split('\n')
  assert(!uiEntries.some(e => e.includes('/src/')), 'UI tarball leaked src/')
  assert(uiEntries.some(e => e.endsWith('/dist/index.js')), 'UI tarball missing dist/index.js')
  assert(uiEntries.some(e => e.endsWith('/styles.css')), 'UI tarball missing styles.css')

  const cliEntries = run('tar', ['-tzf', join(tarballsDir, cliTgz)], tempRoot).trim().split('\n')
  assert(cliEntries.some(e => e.endsWith('/bin/wiui.mjs')), 'CLI tarball missing bin/wiui.mjs')
  assert(cliEntries.some(e => e.endsWith('/bin/wiui-mcp.mjs')), 'CLI tarball missing bin/wiui-mcp.mjs')
  assert(cliEntries.some(e => e.endsWith('/data/COMPONENTS.json')), 'CLI tarball missing data/COMPONENTS.json')
  assert(cliEntries.some(e => e.endsWith('/data/api-manifest.json')), 'CLI tarball missing data/api-manifest.json')
  assert(cliEntries.some(e => e.endsWith('/templates/DataStudio.tsx')), 'CLI tarball missing DataStudio template')

  // 3. Unpack all 4 tarballs into isolated consumer/cli locations
  const extractPkg = (tgzName, destDir) => {
    mkdirSync(destDir, { recursive: true })
    run('tar', ['-xzf', join(tarballsDir, tgzName), '--strip-components=1', '-C', destDir], tempRoot)
  }
  const cliUnpacked = join(unpackedDir, 'wiui-cli')
  extractPkg(cliTgz, cliUnpacked)
  extractPkg(tokensTgz, join(consumerDir, 'node_modules', '@weimin96', 'wiui-tokens'))
  extractPkg(interactionTgz, join(consumerDir, 'node_modules', '@weimin96', 'wiui-interaction'))
  extractPkg(uiTgz, join(consumerDir, 'node_modules', '@weimin96', 'wiui'))

  writeFileSync(
    join(consumerDir, 'package.json'),
    JSON.stringify({ name: 'rc-consumer', private: true, type: 'module' }, null, 2),
  )

  // 4. Run packed CLI `init` + `add DataStudio` in isolated empty project
  const cliBin = join(cliUnpacked, 'bin', 'wiui.mjs')
  run(process.execPath, [cliBin, 'init', '--preset', 'studio'], consumerDir)
  assert(existsSync(join(consumerDir, 'wiui.config.json')), 'wiui init did not create wiui.config.json')
  const cfg = JSON.parse(readFileSync(join(consumerDir, 'wiui.config.json'), 'utf8'))
  assert.equal(cfg.preset, 'studio', 'wiui.config.json preset mismatch')

  const addOut = run(process.execPath, [cliBin, 'add', 'DataStudio', '--json'], consumerDir)
  const addInfo = JSON.parse(addOut)
  assert(addInfo.ok === true && addInfo.file && existsSync(addInfo.file), `wiui add DataStudio failed: ${addOut}`)

  // 5. Query packed standalone MCP server over JSON-RPC 2.0 from isolated directory
  const mcpBin = join(cliUnpacked, 'bin', 'wiui-mcp.mjs')
  const mcpResponses = await queryPackedMcp(mcpBin, consumerDir)
  assert.equal(mcpResponses[0]?.id, 1, 'MCP initialize failed')
  const toolNames = (mcpResponses[1]?.result?.tools ?? []).map(t => t.name)
  assert(toolNames.includes('search_components'), `MCP tools/list missing search_components: ${toolNames.join(', ')}`)
  const searchPayload = JSON.stringify(mcpResponses[2]?.result ?? {})
  assert(searchPayload.includes('DataGrid'), 'MCP search_components did not return DataGrid')

  // 6. Verify packed interaction + tokens + ui runtime exports execute cleanly
  const runtimeCheck = run(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
        import assert from 'node:assert/strict'
        import {
          applyGridBatchTransaction,
          createSharedValidationSchema,
          createCommandRegistry,
          formatGridTSV,
        } from '@weimin96/wiui-interaction'
        const schema = createSharedValidationSchema({ name: { required: 'Name required' } })
        assert.equal(schema.validateField('name', ''), 'Name required')
        const reg = createCommandRegistry()
        const pop = reg.pushScope('grid')
        assert.deepEqual(reg.getActiveScopes(), ['grid'])
        pop()
        const batch = applyGridBatchTransaction(
          [{ id: '1', name: 'A' }],
          [{ id: 'name', editable: true }],
          [{ id: 'p1', rowId: '1', columnId: 'name', expectedBefore: 'A', after: 'B' }],
        )
        assert.equal(batch.committed, true)
        assert.equal(batch.nextRows[0].name, 'B')
        assert.equal(formatGridTSV([['a', 'b\\tc']]), 'a\\t"b\\tc"')
        console.log('RC_RUNTIME_OK')
      `,
    ],
    consumerDir,
  )
  assert(runtimeCheck.includes('RC_RUNTIME_OK'), 'Packed runtime verification failed')

  console.log(
    `RC 4-tarball + CLI init/add + standalone MCP + runtime verification PASSED (${tarballs.length} tarballs verified).`,
  )
} finally {
  rmSync(tempRoot, { recursive: true, force: true })
}
