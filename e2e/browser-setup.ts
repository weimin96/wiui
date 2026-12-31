import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const RETRYABLE_CLEANUP_CODES = new Set(['ENOTEMPTY', 'EBUSY', 'EPERM'])

async function removeTempHome(home: string): Promise<void> {
  // Browser child processes may still flush cache files on macOS right after teardown.
  // Retry transient directory errors with backoff instead of emitting a noisy warning.
  for (let attempt = 0; attempt < 12; attempt += 1) {
    try {
      rmSync(home, { recursive: true, force: true })
      return
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (!code || !RETRYABLE_CLEANUP_CODES.has(code)) {
        console.warn(`Browser test home cleanup failed for ${home}: ${(error as Error).message}`)
        return
      }
      await delay(150 * (attempt + 1))
    }
  }
  console.warn(`Browser test home cleanup skipped after retries for ${home}`)
}

// Firefox on macOS also looks up preferences outside its Playwright profile.
export default function setup() {
  if (process.platform !== 'darwin') return
  const home = mkdtempSync(join(tmpdir(), 'wii-browser-'))
  // macOS may add a deny-delete ACL if it creates these as special folders.
  mkdirSync(join(home, 'Library', 'Application Support'), { recursive: true })
  mkdirSync(join(home, 'Downloads'))
  const previous = process.env.CFFIXED_USER_HOME
  process.env.CFFIXED_USER_HOME = home
  return async () => {
    if (previous === undefined) delete process.env.CFFIXED_USER_HOME
    else process.env.CFFIXED_USER_HOME = previous
    await removeTempHome(home)
  }
}
