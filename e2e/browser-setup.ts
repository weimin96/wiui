import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Firefox on macOS also looks up preferences outside its Playwright profile.
export default function setup() {
  if (process.platform !== 'darwin') return
  const home = mkdtempSync(join(tmpdir(), 'wii-browser-'))
  // macOS may add a deny-delete ACL if it creates these as special folders.
  mkdirSync(join(home, 'Library', 'Application Support'), { recursive: true })
  mkdirSync(join(home, 'Downloads'))
  const previous = process.env.CFFIXED_USER_HOME
  process.env.CFFIXED_USER_HOME = home
  return () => {
    if (previous === undefined) delete process.env.CFFIXED_USER_HOME
    else process.env.CFFIXED_USER_HOME = previous
    try {
      rmSync(home, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 })
    } catch (error) {
      // Browser child processes may still flush cache files on macOS right after teardown.
      console.warn(`Browser test home cleanup skipped for ${home}: ${(error as Error).message}`)
    }
  }
}
