import { defineConfig, devices } from '@playwright/test'

// Own port, not 5173: the developer's `npm run dev` or `npm run tauri dev` may hold that one.
const port = 5180
// 127.0.0.1, not localhost: Vite binds [::1] for localhost, so a busy IPv4 port went unnoticed.
const url = `http://127.0.0.1:${port}`

export default defineConfig({
  // Vitest collects *.test.* and *.spec.*, so e2e files use *.e2e.ts and the runners never overlap.
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  // A leftover test.only would skip the other tests and still exit 0, so fail the run instead.
  forbidOnly: true,
  // No HTML report server, so a failing run exits by itself.
  reporter: 'list',
  use: { baseURL: url },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // --strictPort plus no reuse: a busy port stops the run instead of testing a server it did not start.
    command: `npm run dev -- --host 127.0.0.1 --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
  },
})
