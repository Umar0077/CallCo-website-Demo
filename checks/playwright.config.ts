import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  tsconfig: './tsconfig.json',
  testMatch: ['submissions.spec.ts', 'google-reports.spec.ts'],
  outputDir: '../.local/inbox-tests',
  workers: 1,
})
