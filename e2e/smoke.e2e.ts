import { expect, test } from '@playwright/test'

for (const viewport of [
  { width: 320, height: 568 },
  { width: 1280, height: 800 },
]) {
  test(`no horizontal scroll at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.goto('/')
    await expect(page).toHaveTitle('Autong')
    await expect(page.locator('.wordmark')).toBeVisible()

    const { scrollWidth, clientWidth } = await page.evaluate(async () => {
      await document.fonts.ready
      const { scrollWidth, clientWidth } = document.documentElement
      return { scrollWidth, clientWidth }
    })
    expect(scrollWidth).toBe(clientWidth)
  })
}
