// Screenshots of every scenario, and a check that the card and its lines keep
// their size across the states of one lab (no layout shift).
import { chromium } from 'playwright'

const [port = '4106', out = '.'] = process.argv.slice(2)
const scenarios = ['incus', 'browser-first', 'browser-setup', 'failed', 'single', 'ready']
const sizes = [[1366, 768], [1600, 900]]
// Same lab, same parts, different states: these must not move.
const sameLab = [['incus', 'failed', 'ready'], ['browser-first', 'browser-setup']]

const browser = await chromium.launch()
let shifts = 0
for (const lang of ['fr', 'en']) {
  for (const [w, hgt] of sizes) {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport: { width: w, height: hgt } })
      const boxes = {}
      for (const s of scenarios) {
        await page.goto(`http://localhost:${port}/dev/lab-preparation/?scenario=${s}&lang=${lang}&theme=${theme}`)
        await page.waitForSelector('[data-testid="lab-preparation"]')
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(300)
        boxes[s] = await page.$$eval('.provisioning-content, [data-testid="lab-preparation-part"]', els =>
          els.map(e => { const r = e.getBoundingClientRect(); return `${Math.round(r.y)}/${Math.round(r.height)}` }))
        await page.screenshot({ path: `${out}/${lang === 'fr' ? '' : 'en/'}${s}-${w}-${theme}.png` })
      }
      for (const group of sameLab) {
        const ref = JSON.stringify(boxes[group[0]])
        for (const s of group.slice(1)) if (JSON.stringify(boxes[s]) !== ref) {
          shifts++
          console.log(`SHIFT ${lang} ${w}x${hgt} ${theme}: ${group[0]} ${ref} vs ${s} ${JSON.stringify(boxes[s])}`)
        }
      }
      await page.close()
    }
  }
}
await browser.close()
console.log(shifts ? `${shifts} layout shifts` : 'no layout shift')
process.exit(shifts ? 1 : 0)
