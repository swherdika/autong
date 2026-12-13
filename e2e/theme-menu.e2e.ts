import { expect, test, type Locator, type Page } from '@playwright/test'

// Label shown in the menu, and the key the app then sets on <html data-theme>.
const THEMES = { Cream: 'cream', 'Rosé': 'rose', Mint: 'mint', Sky: 'sky' } as const
type Label = keyof typeof THEMES

const cases: {
  width: number
  height: number
  // How the toolbar gets onto two lines, for the wrapped-toolbar cases.
  wrap?: 'narrow screen' | 'large text'
  // First picked by its colour dot, then by its label.
  pick: [Label, Label]
}[] = [
  { width: 320, height: 568, wrap: 'narrow screen', pick: ['Rosé', 'Sky'] },
  { width: 360, height: 568, pick: ['Mint', 'Cream'] },
  { width: 375, height: 568, pick: ['Sky', 'Rosé'] },
  // Desktop app minimum width, and the same minus a classic Windows scrollbar.
  { width: 380, height: 568, pick: ['Mint', 'Sky'] },
  { width: 363, height: 568, pick: ['Rosé', 'Mint'] },
  // Desktop app default width, and a desktop browser.
  { width: 720, height: 800, pick: ['Sky', 'Cream'] },
  { width: 1280, height: 800, pick: ['Rosé', 'Mint'] },
  { width: 480, height: 568, wrap: 'large text', pick: ['Mint', 'Rosé'] },
  { width: 720, height: 800, wrap: 'large text', pick: ['Sky', 'Cream'] },
]

async function box(locator: Locator) {
  const b = await locator.boundingBox()
  if (!b) throw new Error(`${locator} is not on the page`)
  return b
}

const sidewaysScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

for (const { width, height, wrap, pick } of cases) {
  const title = `theme menu stays on screen at ${width}px${wrap === 'large text' ? ' with large text' : ''}`
  test(title, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page).toHaveTitle('Autong')
    await expect(page.locator('.wordmark')).toBeVisible()
    if (wrap === 'large text') {
      // Test-only style: larger toolbar text, as a text-size setting would give. 36px wraps the
      // toolbar at 720px while the .tools row still fits at 480px.
      await page.addStyleTag({ content: '.save-note, .tool-btn { font-size: 36px }' })
    }
    // The toolbar is at the end of the page, so scroll there as a user would.
    await page.evaluate(async () => {
      await document.fonts.ready
      window.scrollTo(0, document.documentElement.scrollHeight)
    })

    if (wrap) {
      const note = await box(page.locator('.save-note'))
      const tools = await box(page.locator('.tools'))
      expect(tools.y, 'toolbar wraps: .tools sits below .save-note').toBeGreaterThanOrEqual(note.y + note.height)
    }
    // Sideways scroll here would come from the page, not the menu.
    expect(await sidewaysScroll(page), 'sideways scroll before the menu opens').toBe(0)

    const button = page.getByRole('button', { name: 'change color theme' })
    const menu = page.getByRole('menu')
    await button.click()
    await expect(menu).toBeVisible()
    await expect(menu.locator('.theme-choice')).toHaveText(Object.keys(THEMES))

    const problems = await menu.evaluate((m) => {
      const { clientWidth } = document.documentElement
      const parts = [m, ...m.querySelectorAll('.theme-choice, .theme-dot')]
      const name = (el: Element) => `${el.className.trim()} ${el.closest('.theme-choice')?.textContent ?? ''}`.trim()
      const outside = parts.flatMap((el) => {
        const r = el.getBoundingClientRect()
        const [left, right, top, bottom] = [r.left, r.right, r.top, r.bottom].map(Math.round)
        return r.left < 0 || r.right > clientWidth || r.top < 0 || r.bottom > innerHeight
          ? [`${name(el)} at x ${left}..${right}, y ${top}..${bottom} (viewport ${clientWidth}x${innerHeight})`]
          : []
      })
      const clipped = parts
        .filter((el) => el.classList.contains('theme-choice') && el.scrollWidth > el.clientWidth)
        .map((el) => `${name(el)} label clipped`)
      return [...outside, ...clipped]
    })
    expect(problems, 'menu parts off screen or clipped').toEqual([])

    // Next to the button: overlapping it horizontally, 4–16px away vertically (S-3), above or below.
    const b = await box(button)
    const m = await box(menu)
    expect(m.x < b.x + b.width && m.x + m.width > b.x, 'menu overlaps the button horizontally').toBe(true)
    // Below 0: the menu covers the button by that many px.
    const gap = Math.max(m.y - (b.y + b.height), b.y - (m.y + m.height))
    const said = gap < 0 ? `menu covers the button by ${-gap}px` : `vertical gap between menu and button is ${gap}px`
    expect(gap, `${said}, want 4..16px`).toBeGreaterThanOrEqual(4)
    expect(gap, `${said}, want 4..16px`).toBeLessThanOrEqual(16)

    expect(await sidewaysScroll(page), 'sideways scroll with the menu open').toBe(0)

    // Select by dot, then reopen and select by label. Playwright only clicks what is on screen and not covered.
    const [byDot, byLabel] = pick
    await menu.getByRole('button', { name: byDot, exact: true }).locator('.theme-dot').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', THEMES[byDot])
    await expect(menu).toBeHidden()

    await button.click()
    const choice = menu.getByRole('button', { name: byLabel, exact: true })
    const dot = await box(choice.locator('.theme-dot'))
    const c = await box(choice)
    // Just past the dot and the 10px gap: the first letter of the label.
    await choice.click({ position: { x: dot.x + dot.width - c.x + 14, y: c.height / 2 } })
    await expect(page.locator('html')).toHaveAttribute('data-theme', THEMES[byLabel])
    await expect(menu).toBeHidden()
  })
}
