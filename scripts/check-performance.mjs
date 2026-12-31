/* global document, window, requestAnimationFrame, KeyboardEvent, MutationObserver */
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { collectEnvironmentInfo, formatBytes, summarizeRounds } from './perf-stats.mjs'
import { buildVirtualPerfBundle, mountVirtualPerfPage } from './perf-fixture-bundle.mjs'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const bundle = await buildVirtualPerfBundle()

const budgets = {
  medianOfRoundP95Ms: 100,
  maxSingleRoundP95Ms: 200,
  maxDomPeakByScenario: { table: 45, list: 45, log: 45, transcript: 60, conv: 60 },
  overlayListenerGrowthMax: 0,
  overlayDomNodeGrowthMax: 10,
  overlayRetainedHeapMaxBytes: 2 * 1024 ** 2,
}

const report = {
  schemaVersion: 1,
  measuredAt: new Date().toISOString(),
  methodology: '本机门禁实测：2 轮预热 + 多轮独立测量（中位数与中位 p95 汇总，报告轮间极值与离散度），非跨设备排名',
  environment: null,
  budgets,
  scenarios: {},
  behaviorChecks: {},
  resourceChecks: {},
  passed: false,
}

const browser = await chromium.launch({ args: ['--use-mock-keychain'] })
const errors = []
let reportError = null

try {
  report.environment = collectEnvironmentInfo(browser.version())
  console.log('Browser performance environment (本机实测环境):', report.environment)

  const page = await browser.newPage()
  page.setDefaultTimeout(8000)
  page.on('pageerror', e => errors.push(e.message))
  await mountVirtualPerfPage(page, bundle)

  const frames = (count = 2) =>
    page.evaluate(n => new Promise(resolve => {
      let left = n
      const tick = () => { if (--left <= 0) resolve(true); else requestAnimationFrame(tick) }
      requestAnimationFrame(tick)
    }), count)

  const show = async name => {
    await page.evaluate(n => window.__perfShow(n), name)
    await frames(3)
  }

  const measureScenario = async (name, viewportSelector, rowSelector, steps, measuredRounds) => {
    await show(name)
    const viewport = page.locator(viewportSelector).first()
    await viewport.waitFor({ state: 'visible' })
    await page.evaluate(sel => {
      const el = document.querySelector(sel)
      if (el) { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')) }
    }, viewportSelector)
    await frames(3)

    const measured = await viewport.evaluate(async (el, cfg) => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      // Observe real DOM churn during measured steps (production React Profiler onRender is a no-op,
      // so we measure browser DOM mutations directly instead of fake commit counts).
      const stats = { domMutations: 0, addedRemovedNodes: 0 }
      let observer = null
      const collect = async (isMeasured) => {
        el.scrollTop = 0
        el.dispatchEvent(new Event('scroll'))
        for (let f = 0; f < 3; f++) await frame()
        const latencies = []
        const coverages = []
        let peak = 0
        if (isMeasured) {
          observer = new MutationObserver(mutations => {
            stats.domMutations += mutations.length
            for (const m of mutations) stats.addedRemovedNodes += m.addedNodes.length + m.removedNodes.length
          })
          observer.observe(el, { childList: true, subtree: true })
        }
        for (let i = 1; i <= cfg.steps; i++) {
          const start = performance.now()
          const maxTop = Math.max(0, el.scrollHeight - el.clientHeight)
          el.scrollTop = i === cfg.steps ? maxTop : (maxTop * ((i * 37) % cfg.steps)) / cfg.steps
          let settled = false
          let stepCoverage = 0
          for (let attempt = 0; attempt < 40 && !settled; attempt++) {
            await frame()
            const rect = el.getBoundingClientRect()
            const rows = Array.from(el.querySelectorAll(cfg.rowSelector))
            peak = Math.max(peak, rows.length)
            let coveredPx = 0
            let visibleCount = 0
            for (const row of rows) {
              const box = row.getBoundingClientRect()
              const overlap = Math.max(0, Math.min(box.bottom, rect.bottom) - Math.max(box.top, rect.top))
              if (overlap > 0) visibleCount += 1
              coveredPx += Math.min(overlap, Math.max(0, box.height))
            }
            stepCoverage = rect.height > 0 ? coveredPx / rect.height : 0
            // Require genuine viewport coverage (>=50% and >=2 visible rows) instead of one center point
            // that can fall inside a CSS row gap and give false blanks/false passes.
            settled = visibleCount >= 2 && stepCoverage >= 0.5
          }
          if (!settled) throw new Error('Blank/uncovered virtual window at scrollTop=' + el.scrollTop + ' coverage=' + stepCoverage.toFixed(2))
          latencies.push(performance.now() - start)
          coverages.push(stepCoverage)
        }
        latencies.sort((a, b) => a - b)
        coverages.sort((a, b) => a - b)
        const median = latencies[Math.floor(latencies.length / 2)]
        const p95 = latencies[Math.min(latencies.length - 1, Math.ceil(latencies.length * 0.95) - 1)]
        return { steps: cfg.steps, median, p95, peak, minCoverage: coverages[0] }
      }
      try {
        for (let w = 0; w < cfg.warmup; w++) await collect(false)
        const out = []
        for (let r = 0; r < cfg.rounds; r++) out.push(await collect(true))
        return { rounds: out, stats }
      } finally {
        observer?.disconnect()
      }
    }, { rowSelector, steps, warmup: 2, rounds: measuredRounds })

    const rounds = measured.rounds
    const summary = summarizeRounds(rounds)
    const totalSteps = steps * measuredRounds
    const domChurn = {
      domMutations: measured.stats.domMutations,
      addedRemovedNodes: measured.stats.addedRemovedNodes,
      mutationsPerStep: measured.stats.domMutations / totalSteps,
    }
    const entry = { ...summary, domChurnDuringMeasuredSteps: domChurn, roundsDetail: rounds, maxDomBudget: budgets.maxDomPeakByScenario[name] }
    report.scenarios[name] = entry
    console.log(
      `[${name}] 本机实测 ${summary.rounds} 轮: medianOfP95=${summary.medianOfP95Ms.toFixed(2)}ms ` +
      `(minRoundP95=${summary.minRoundP95Ms.toFixed(1)}, maxRoundP95=${summary.maxRoundP95Ms.toFixed(1)}), peakDOM=${summary.peakDomMax}, ` +
      `minCoverage=${(summary.minViewportCoverage * 100).toFixed(1)}%, DOM增删节点/步=${domChurn.addedRemovedNodes ? (domChurn.addedRemovedNodes / totalSteps).toFixed(1) : '0'}`,
    )
    assert(summary.minViewportCoverage >= 0.5, `${name} minimum settled viewport coverage below 50%`)
    assert(summary.medianOfP95Ms < budgets.medianOfRoundP95Ms, `${name} medianOfP95 exceeded ${budgets.medianOfRoundP95Ms} ms`)
    assert(summary.maxRoundP95Ms < budgets.maxSingleRoundP95Ms, `${name} maxRoundP95 exceeded ${budgets.maxSingleRoundP95Ms} ms`)
    assert(summary.peakDomMax <= budgets.maxDomPeakByScenario[name], `${name} unbounded DOM peak ${summary.peakDomMax}`)
    assert.deepEqual(errors, [], `${name} page errors: ${errors.join('; ')}`)
  }

  // 1) Timing scenarios across shared Virtualizer consumers.
  await measureScenario('table', '[data-scenario="table"] .wii-datatable-scroll', 'tr[data-row-key]', 50, 5)
  await measureScenario('list', '[data-scenario="list"] [data-wii-virtual-list]', '[data-index]', 60, 5)
  await measureScenario('log', '[data-scenario="log"] .wii-log-list', '.wii-log-line', 50, 5)
  await measureScenario('transcript', '[data-scenario="transcript"] .wii-chat-transcript', '[data-virtual-transcript-item]', 40, 5)
  await measureScenario('conv', '[data-scenario="conv"] .wii-conversation-rows', '.wii-conversation-row', 40, 4)

  // 2) Real-browser behavior and recovery contracts.
  // DataTable: bottom -> 3 rows -> 0 rows -> restore 100k.
  {
    await show('table')
    const table = page.locator('[data-scenario="table"] .wii-datatable-scroll').first()
    await table.evaluate(el => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')) })
    await table.locator('[data-row-key="99999"]').waitFor()
    await page.getByRole('button', { name: 'Resize' }).click()
    await page.waitForFunction(() => {
      const t = document.querySelector('[data-scenario="table"] .wii-datatable-scroll')
      return document.querySelectorAll('[data-scenario="table"] tr[data-row-key]').length === 3 && t && t.scrollTop <= 1
    })
    await page.getByRole('button', { name: 'Empty' }).click()
    await page.waitForFunction(() => {
      const t = document.querySelector('[data-scenario="table"] .wii-datatable-scroll')
      return document.querySelectorAll('[data-scenario="table"] tr[data-row-key]').length === 0 && t && t.scrollTop <= 1
    })
    report.behaviorChecks.tableShrinkAndEmpty = true
  }

  // VirtualList: scroll to bottom, then jump and dynamic height changes keep adjacent row aligned.
  {
    await show('list')
    const list = page.locator('[data-scenario="list"] [data-wii-virtual-list]').first()
    await list.evaluate(el => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')) })
    await list.locator('[data-index="9999"]').waitFor()
    await list.evaluate(el => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')) })
    await page.waitForFunction(() => Boolean(document.querySelector('[data-scenario="list"] [data-index="0"]')))
    const first = page.locator('[data-scenario="list"] [data-index="0"] > div').first()
    for (const height of [120, 26, 87, 30]) {
      await first.evaluate((node, value) => { node.style.height = value + 'px' }, height)
      await page.waitForFunction(h => document.querySelector('[data-scenario="list"] [data-index="1"]')?.offsetTop === h, height)
    }
    report.behaviorChecks.listDynamicHeightAndJump = true
  }

  // LogViewer: variable-height rows, scroll away sets aria-live off, filter to 2 logs then restore bounded window.
  {
    await show('log')
    const log = page.locator('[data-scenario="log"] .wii-log-list').first()
    await log.evaluate(el => { el.scrollTop = Math.max(0, el.scrollHeight * 0.5); el.dispatchEvent(new Event('scroll')) })
    await page.waitForFunction(() => document.querySelector('[data-scenario="log"] .wii-log-list')?.getAttribute('aria-live') === 'off')
    await log.evaluate(el => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')) })
    await page.waitForFunction(() => document.querySelector('[data-scenario="log"] .wii-log-list')?.getAttribute('aria-live') === 'polite')
    const input = page.locator('[data-scenario="log"] input[type="search"]')
    await input.fill('unique-two-logs')
    await page.waitForFunction(() => document.querySelectorAll('[data-scenario="log"] .wii-log-line').length === 2)
    assert(await page.getByText(/unique-two-logs alpha/).isVisible())
    assert(await page.getByText(/unique-two-logs beta/).isVisible())
    await input.fill('')
    await page.waitForFunction(() => {
      const n = document.querySelectorAll('[data-scenario="log"] .wii-log-line').length
      return n > 5 && n < 80
    })
    report.behaviorChecks.logFilterShrinkAndLiveRegion = true
  }

  // ChatTranscript: bottom follow on append, frozen reading on append while scrolled up, prepend anchor stability.
  {
    await show('transcript')
    const box = page.locator('[data-scenario="transcript"] .wii-chat-transcript').first()
    await box.evaluate(el => { el.scrollTop = el.scrollHeight; el.dispatchEvent(new Event('scroll')) })
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-scenario="transcript"] .wii-chat-transcript')
      return el && el.hasAttribute('data-following') && el.scrollHeight - el.scrollTop - el.clientHeight < 30
    })
    await page.getByRole('button', { name: '追加消息' }).click()
    await frames(4)
    assert(await box.evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight < 24))

    await box.evaluate(el => { el.scrollTop = Math.max(0, el.scrollTop - 900); el.dispatchEvent(new Event('scroll')) })
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-scenario="transcript"] .wii-chat-transcript')
      return el && !el.hasAttribute('data-following')
    })
    assert.equal(await box.getAttribute('aria-live'), 'off')
    const beforeAppend = await box.evaluate(el => el.scrollTop)
    await page.getByRole('button', { name: '追加消息' }).click()
    await frames(4)
    const afterAppend = await box.evaluate(el => ({ top: el.scrollTop, dist: el.scrollHeight - el.scrollTop - el.clientHeight }))
    assert(afterAppend.dist > 100, 'Appending while reading up must not yank user to bottom')
    assert(Math.abs(afterAppend.top - beforeAppend) < 120, 'Frozen reading scrollTop moved too much on append')

    // Pick a unique message currently near the middle of the viewport, prepend 50 earlier items, verify same visual position.
    const anchor = await box.evaluate(el => {
      const rect = el.getBoundingClientRect()
      const items = Array.from(el.querySelectorAll('[data-virtual-transcript-item]'))
      const item = items.find(node => {
        const r = node.getBoundingClientRect()
        return r.top >= rect.top + 20 && r.bottom <= rect.bottom - 20
      }) ?? items[0]
      return { needle: item.textContent.slice(0, 14), relTop: item.getBoundingClientRect().top - rect.top }
    })
    await page.getByRole('button', { name: '加载更早消息' }).click()
    await page.waitForFunction(needle =>
      Array.from(document.querySelectorAll('[data-scenario="transcript"] [data-virtual-transcript-item]'))
        .some(n => n.textContent.includes(needle)), anchor.needle)
    await page.waitForTimeout(150)
    await frames(4)
    const handle = await box.elementHandle()
    const measuredTop = await handle.evaluate((el, needle) => {
      const rect = el.getBoundingClientRect()
      const found = Array.from(el.querySelectorAll('[data-virtual-transcript-item]')).find(n => n.textContent.includes(needle))
      return found ? found.getBoundingClientRect().top - rect.top : null
    }, anchor.needle)
    assert(measuredTop !== null, 'Anchor message must remain rendered after prepend')
    assert(Math.abs(measuredTop - anchor.relTop) < 60, `Prepend anchor shifted by ${Math.abs(measuredTop - anchor.relTop).toFixed(1)}px`)
    report.behaviorChecks.transcriptFollowFreezeAndPrependAnchor = { deltaPx: Math.abs(measuredTop - anchor.relTop) }
  }

  // ConversationList: keyboard End/Home/ArrowDown focus across virtual window boundaries.
  {
    await show('conv')
    await page.locator('[data-scenario="conv"] .wii-conversation-btn').first().focus()
    await page.keyboard.press('End')
    await page.waitForFunction(() => document.activeElement?.textContent?.includes('会话标题 9999'))
    await page.keyboard.press('Home')
    await page.waitForFunction(() => document.activeElement?.querySelector('.wii-conversation-title')?.textContent === '会话标题 0')
    await page.keyboard.press('ArrowDown')
    await page.waitForFunction(() => document.activeElement?.querySelector('.wii-conversation-title')?.textContent === '会话标题 1')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.querySelector('[data-scenario="conv"] .wii-conversation-row[data-active] .wii-conversation-title')?.textContent === '会话标题 1')
    report.behaviorChecks.conversationKeyboardAcrossWindow = true
  }

  // MultiSelect: virtual window tracks real listbox height and keyboard target stays rendered.
  {
    await show('multi')
    await page.locator('[data-scenario="multi"] .wii-multi-select-trigger').click()
    await page.locator('[role="listbox"]').waitFor()
    await page.waitForFunction(() => document.activeElement?.matches('.wii-multi-select-search input'))
    const optionCount = await page.locator('[role="option"]').count()
    assert(optionCount > 5 && optionCount < 80, `Expected bounded option DOM, got ${optionCount}`)
    await page.keyboard.press('End')
    await page.waitForFunction(() => document.querySelector('[role="option"][data-active] .wii-multi-select-option-label')?.textContent === '选项 9999')
    await page.keyboard.press('Home')
    await page.waitForFunction(() => document.querySelector('[role="option"][data-active] .wii-multi-select-option-label')?.textContent === '选项 0')
    for (let i = 0; i < 15; i++) await page.keyboard.press('ArrowDown')
    await page.waitForFunction(() => document.querySelector('[role="option"][data-active] .wii-multi-select-option-label')?.textContent === '选项 15')
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => document.querySelector('[role="option"][data-active]')?.getAttribute('aria-selected') === 'true')
    await page.keyboard.press('Escape')
    await page.locator('[role="listbox"]').waitFor({ state: 'detached' })
    report.behaviorChecks.multiSelectVirtualKeyboard = true
  }

  // 3) CDP resource checks: nested overlays 2 x 100 cycles after warm-up, plus unmount of all virtual components.
  const cdp = await page.context().newCDPSession(page)
  const resources = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    const { jsEventListeners, nodes } = await cdp.send('Memory.getDOMCounters')
    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    return { jsEventListeners, nodes, usedSize }
  }
  const clear = async () => {
    await page.evaluate(() => window.__perfClear())
    await page.waitForFunction(() => !document.querySelector('#root')?.children.length)
    await frames(2)
    return resources()
  }
  const runOverlayCycles = cycles =>
    page.evaluate(async count => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      const until = async condition => {
        for (let i = 0; i < 60; i++) {
          if (condition()) return
          await frame()
        }
        throw new Error('Nested dialog did not settle')
      }
      const button = label => Array.from(document.querySelectorAll('button')).find(b => b.textContent === label)
      const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      const layers = () => document.querySelectorAll('[role="dialog"]').length
      for (let i = 0; i < count; i++) {
        button('Outer').click()
        await until(() => button('Inner') && document.activeElement === button('Inner'))
        button('Inner').click()
        await until(() => layers() === 2 && document.activeElement.hasAttribute('data-wii-bottom-sheet'))
        escape()
        await until(() => layers() === 1 && document.activeElement === button('Inner'))
        escape()
        await until(() => layers() === 0 && document.activeElement === button('Outer'))
        if (document.body.style.overflow || document.querySelector('[inert], [data-wii-dialog-backdrop], [data-wii-bottom-sheet-backdrop]')) {
          throw new Error('Leaked modal state at cycle ' + i)
        }
      }
    }, cycles)

  await show('overlays')
  await runOverlayCycles(5)
  const baseAfterWarm = await clear()
  await show('overlays')
  await runOverlayCycles(100)
  const afterBatch1 = await clear()
  await show('overlays')
  await runOverlayCycles(100)
  const afterBatch2 = await clear()

  report.resourceChecks.nestedOverlays = { afterWarmCycles5: baseAfterWarm, afterBatch100A: afterBatch1, afterBatch100B: afterBatch2 }
  assert(afterBatch1.jsEventListeners <= baseAfterWarm.jsEventListeners + budgets.overlayListenerGrowthMax + 5)
  assert(afterBatch2.jsEventListeners <= afterBatch1.jsEventListeners + budgets.overlayListenerGrowthMax)
  assert(afterBatch2.nodes <= afterBatch1.nodes + budgets.overlayDomNodeGrowthMax)
  assert(afterBatch2.usedSize <= afterBatch1.usedSize + budgets.overlayRetainedHeapMaxBytes)
  assert.equal(afterBatch2.jsEventListeners, afterBatch1.jsEventListeners, 'Listeners kept growing across 100-cycle batches')

  // Mount ALL virtualized components, scroll them, unmount and GC twice -> resources must not accumulate.
  const exerciseAllVirtualMount = async () => {
    await show('all')
    await page.evaluate(async () => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      for (const sel of ['[data-scenario="table"] .wii-datatable-scroll', '[data-scenario="list"] [data-wii-virtual-list]', '.wii-log-list', '.wii-chat-transcript', '.wii-conversation-rows']) {
        const el = document.querySelector(sel)
        if (el) { el.scrollTop = el.scrollHeight * 0.4; el.dispatchEvent(new Event('scroll')) }
      }
      for (let i = 0; i < 4; i++) await frame()
    })
    return clear()
  }
  const virtBase = await clear()
  const virtAfter1 = await exerciseAllVirtualMount()
  const virtAfter2 = await exerciseAllVirtualMount()
  report.resourceChecks.allVirtualUnmount = { baseline: virtBase, afterMount1: virtAfter1, afterMount2: virtAfter2 }
  assert(virtAfter2.jsEventListeners <= virtAfter1.jsEventListeners, 'Virtual components retained event listeners across unmount')
  assert(virtAfter2.nodes <= virtAfter1.nodes + budgets.overlayDomNodeGrowthMax, 'Virtual components retained DOM nodes across unmount')
  assert(virtAfter2.usedSize <= virtAfter1.usedSize + budgets.overlayRetainedHeapMaxBytes, 'Virtual components retained heap across unmount')

  assert.deepEqual(errors, [], `Page errors: ${errors.join('; ')}`)
  report.passed = true
  console.log(`Virtual unmount heap delta batch2: ${formatBytes(virtAfter2.usedSize - virtAfter1.usedSize)}`)
  console.log('Local multi-round performance & resource gates PASSED. Environment:', report.environment.os, report.environment.cpuModel)
} catch (error) {
  reportError = error
  throw error
} finally {
  report.passed = !reportError && errors.length === 0 && report.passed
  if (reportError) report.error = String(reportError?.message ?? reportError)
  const outDir = resolve(rootDir, 'node_modules/.cache/wii-benchmarks')
  mkdirSync(outDir, { recursive: true })
  writeFileSync(resolve(outDir, 'performance-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8')
  await browser.close()
}
