import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 150000,
  expect: { timeout: 15000 },
  use: {
    actionTimeout: 20000,
    baseURL: 'http://127.0.0.1:5175',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    {
      command: 'python e2e_server.py',
      cwd: '../backend',
      url: 'http://127.0.0.1:18080/api/v1/health',
    },
    {
      command:
        'npm run preview -- --outDir dist-e2e --host 127.0.0.1 --port 5175 --strictPort',
      url: 'http://127.0.0.1:5175',
    },
  ],
})
