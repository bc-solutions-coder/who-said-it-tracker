import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const DB = '../../.e2e/e2e.db'

/**
 * Smoke tests against the production build: the real server serving the
 * built web app, with Pangolin's identity headers supplied by the browser.
 * Run `pnpm build` first.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    extraHTTPHeaders: {
      'Remote-User': 'e2e',
      'Remote-Name': 'E2E Tester',
      'Remote-Email': 'e2e@example.test',
    },
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Pixel 7'] } }],
  webServer: {
    cwd: '../server',
    command: `rm -f ${DB}* && mkdir -p ../../.e2e && node dist/index.js`,
    url: `http://localhost:${PORT}/health`,
    reuseExistingServer: false,
    env: {
      NODE_ENV: 'production',
      PORT: String(PORT),
      DATABASE_PATH: DB,
      WEB_DIST_PATH: '../web/dist',
      ADMIN_REMOTE_USERS: 'e2e',
    },
  },
})
