import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })

for (const path of ['/', '/apps', '/apps/arthasetu', '/game']) {
  test(`mobile layout fits ${path}`, async ({ page }) => {
    await page.goto(path)
    await expect(page.locator('main h1').first()).toBeAttached()
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }))
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.width)
  })
}

