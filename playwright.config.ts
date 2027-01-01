import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/browser-setup.ts',
  snapshotPathTemplate: '{testDir}/visual-baselines/{platform}/{arg}{ext}',
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: /demo-app\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--use-mock-keychain'] } },
    },
    ...(['firefox', 'webkit'] as const).map(browserName => ({
      name: browserName,
      use: { browserName },
      testIgnore: /demo-app\.spec\.ts/,
    })),
    {
      name: 'demo-chromium',
      testMatch: /demo-app\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { args: ['--use-mock-keychain'] },
        baseURL: 'http://127.0.0.1:4174',
      },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter @weimin96/wiui-playground preview --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm --filter @weimin96/wiui-demo preview --host 127.0.0.1 --port 4174 --strictPort',
      url: 'http://127.0.0.1:4174',
      reuseExistingServer: !process.env.CI,
    },
  ],
})
