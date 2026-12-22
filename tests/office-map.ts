import type { Page } from '@playwright/test'

export async function stubOfficeMap(page: Page) {
  await page.route('https://www.google.com/maps?*', (route) =>
    route.fulfill({ body: 'Map test', contentType: 'text/html' }),
  )
}
