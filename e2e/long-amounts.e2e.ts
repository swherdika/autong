import { expect, test } from '@playwright/test'

type Frequency = 'daily' | 'weekly' | 'monthly'
type Pocket = { name: string; items: [string, number, Frequency][] }

// A day in August 2026: 31 days, so weekly × 5. Needs stay the same whatever today's date is.
const TODAY = new Date('2026-08-15T12:00:00')

const budgets: Record<string, { income: number; pockets: Pocket[]; stats: [string, string] }> = {
  // Every place shows 9 digits.
  A: {
    income: 999_999_999,
    pockets: [
      { name: 'Savings', items: [['Deposit', 299_999_999, 'monthly'], ['Top-up', 100_000_000, 'weekly']] },
      { name: 'House', items: [['Mortgage', 100_000_000, 'monthly']] },
    ],
    stats: ['Rp899.999.999', 'Rp100.000.000'],
  },
  // The shortfall the story names.
  B: {
    income: 0,
    pockets: [{ name: 'House', items: [['Mortgage', 999_999_999, 'monthly']] }],
    stats: ['Rp999.999.999', 'Rp-999.999.999'],
  },
  // The widest 9-digit amount: in Comic Neue Bold 0 is the widest digit and 5 the widest leading one.
  // The daily item puts "× 31" in a row with a 9-digit need.
  C: {
    income: 0,
    pockets: [{ name: 'Food', items: [['Meals', 10_000_000, 'daily'], ['Groceries', 190_000_000, 'monthly']] }],
    stats: ['Rp500.000.000', 'Rp-500.000.000'],
  },
  // A typo with extra zeros: a 13-digit item amount.
  typo: {
    income: 999_999_999,
    pockets: [
      { name: 'Savings', items: [['Deposit', 2_999_999_999_999, 'monthly'], ['Top-up', 100_000_000, 'weekly']] },
      { name: 'House', items: [['Mortgage', 100_000_000, 'monthly']] },
    ],
    stats: ['Rp3.000.599.999.999', 'Rp-2.999.600.000.000'],
  },
}

const cases = [
  ...['A', 'B', 'C'].flatMap((budget) => [320, 360, 375, 521, 720].map((width) => ({ budget, width }))),
  { budget: 'typo', width: 320 },
]

for (const { budget, width } of cases) {
  test(`long amounts fit with budget ${budget} at ${width}px`, async ({ page }) => {
    const { income, pockets, stats } = budgets[budget]
    const preset = {
      id: 'long',
      name: 'Long amounts',
      components: pockets.map((p, c) => ({
        id: `c${c}`,
        name: p.name,
        icon: 'pocket',
        items: p.items.map(([name, amount, frequency], i) => ({ id: `c${c}i${i}`, name, amount, frequency })),
      })),
    }
    await page.clock.setFixedTime(TODAY)
    // Saved before the app loads, in the shape src/storage.ts reads.
    await page.addInitScript((state) => localStorage.setItem('autong.state.v1', state), JSON.stringify({ preset, income }))
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/')
    await expect(page).toHaveTitle('Autong')
    await expect(page.locator('.wordmark')).toBeVisible()
    // The seed and the fixed date took: the summary shows the expected amounts.
    await expect(page.locator('.stat-value')).toHaveText(stats)

    const problems = await page.evaluate(async (typo) => {
      await document.fonts.ready
      const out: string[] = []
      const { scrollWidth, clientWidth } = document.documentElement
      // AC 1 and 4.
      if (scrollWidth > clientWidth) out.push(`document scrolls sideways by ${scrollWidth - clientWidth}px`)
      if (typo) return out

      const label = (el: Element) =>
        `${el.id ? `#${el.id}` : `.${el.classList[0]}`} "${el instanceof HTMLInputElement ? el.value : el.textContent}"`
      const shown = '.stat-value, .comp-total, .item-need'
      const text = (el: Element) => {
        const range = document.createRange()
        range.selectNodeContents(el)
        return range
      }
      // A shown amount's box is its text; a field's or control's box is the element.
      const box = (el: Element) => (el.matches(shown) ? text(el) : el).getBoundingClientRect()
      const past = (el: Element, r: DOMRect, what: string, left: number, right: number) => {
        if (r.left < left - 0.5) out.push(`${label(el)} ${Math.ceil(left - r.left)}px past the left of ${what}`)
        if (r.right > right + 0.5) out.push(`${label(el)} ${Math.ceil(r.right - right)}px past the right of ${what}`)
      }
      const amounts = [...document.querySelectorAll(`#income, .amount-input, ${shown}`)]

      // AC 2: shown in full, inside its card and the viewport (horizontally; the list scrolls vertically).
      for (const el of amounts) {
        if (el.scrollWidth > el.clientWidth && (el instanceof HTMLInputElement || getComputedStyle(el).overflowX !== 'visible')) {
          out.push(`${label(el)} clipped by ${el.scrollWidth - el.clientWidth}px`)
        }
        // In full means on one line: the text may break after the minus in "Rp-".
        const lines = el.matches(shown) ? new Set([...text(el).getClientRects()].map((l) => Math.round(l.top))).size : 1
        if (lines > 1) out.push(`${label(el)} breaks onto ${lines} lines`)
        const r = box(el)
        const holder = el.closest('.card, .summary')
        if (!holder) throw new Error(`${label(el)} is in no .card or .summary`)
        const h = holder.getBoundingClientRect()
        past(el, r, `.${holder.classList[0]}`, h.left, h.right)
        past(el, r, 'the viewport', 0, clientWidth)
      }

      // AC 3: no amount overlaps another control in its row, and the two stats do not overlap.
      const overlap = (a: DOMRect, b: DOMRect) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5
          ? Math.ceil(Math.min(a.right, b.right) - Math.max(a.left, b.left))
          : 0
      const rows = [...document.querySelectorAll('.item, .solo-row, .comp-head'), document.querySelector('.stats')!]
      for (const row of rows) {
        const rowAmounts = [...row.querySelectorAll('.amount-input, .stat-value, .comp-total, .item-need')]
        const controls = [...row.querySelectorAll('.name-input, .item-name-input, .pill, .item-calc, .del')]
        rowAmounts.forEach((a, i) => {
          for (const other of [...rowAmounts.slice(i + 1), ...controls]) {
            const px = overlap(box(a), box(other))
            if (px) out.push(`${label(a)} overlaps ${label(other)} by ${px}px`)
          }
        })
      }

      // AC 6: every control in a pocket's rows lies inside its card's content box (horizontally), not in its padding.
      const pocketControls = ':is(.item, .solo-row, .comp-head) :is(.name-input, .item-name-input, .pill, .amount-input, .item-calc, .item-need, .comp-total, .del)'
      for (const el of document.querySelectorAll(pocketControls)) {
        const card = el.closest('.card')!
        const c = card.getBoundingClientRect()
        const s = getComputedStyle(card)
        const left = c.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft)
        const right = c.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight)
        const name = card.querySelector<HTMLInputElement>('.name-input')!.value
        past(el, el.getBoundingClientRect(), `the "${name}" card's content box`, left, right)
      }
      return out
    }, budget === 'typo')
    expect(problems, 'amounts off screen, clipped or overlapping').toEqual([])
  })
}
