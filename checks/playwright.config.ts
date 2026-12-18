import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: 'submissions.spec.ts',
  outputDir: '../.local/inbox-tests',
  workers: 1,
})
