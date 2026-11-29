/**
 * Generates usage across every playground app, in a real browser:
 *   React SPA: all five screens (fetch, TanStack Query, axios, SWR/ky, XHR, Zustand)
 *   Next.js:   server pages, a .single() + embed page, a server action, a client page
 *   Node BFF:  a few requests
 * Then waits for the apps' flush intervals so batches reach the dashboard.
 *
 *   pnpm traffic            # 2 rounds
 *   pnpm traffic --rounds 5
 *
 * Uses your installed Chrome (CHROME_PATH to override).
 */
import { chromium } from 'playwright-core'

const rounds = Number(process.argv[process.argv.indexOf('--rounds') + 1]) || 2
const SPA = process.env.SPA_URL ?? 'http://localhost:5173'
const NEXT = process.env.NEXT_URL ?? 'http://localhost:3002'
const BFF = process.env.BFF_URL ?? 'http://localhost:4003'

const browser = await chromium.launch(
	process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
const page = await browser.newPage()
const step = (msg: string) => console.log(`  ${msg}`)

for (let round = 1; round <= rounds; round++) {
	console.log(`round ${round}/${rounds}`)

	await page.goto(SPA)
	for (const screen of ['Products', 'Product', 'Profile', 'Orders', 'Search']) {
		const tab = page.locator(`button[data-screen="${screen}"]`)
		if (await tab.isEnabled()) await tab.click() // the current screen's tab is disabled
		await page.waitForSelector(`[data-ready="${screen.toLowerCase()}"]`)
		step(`SPA ${screen}`)
	}
	await page.fill('input[aria-label=Search]', round % 2 ? 'Lamp' : 'Eco')
	await page.waitForTimeout(400)

	await page.goto(NEXT)
	await page.waitForSelector('[data-ready=cases]')
	step('Next /')
	await page.goto(`${NEXT}/cases/${round + 2}`)
	await page.waitForSelector('[data-ready=case]')
	step(`Next /cases/${round + 2}`)
	const close = page.locator('button:has-text("Close case"):not([disabled])')
	if (await close.count()) {
		await close.click()
		await page.waitForSelector('button:has-text("Close case")[disabled]')
		step('Next server action')
	}
	await page.goto(`${NEXT}/clients`)
	await page.waitForSelector('[data-ready=clients]')
	step('Next /clients')
	await page.goto(`${NEXT}/shop`)
	await page.waitForSelector('[data-ready=shop]')
	step('Next /shop')

	for (let i = 0; i < 3; i++) await fetch(`${BFF}/bff/home`)
	step('BFF x3')
}

// Leave the SPA and Next pages open long enough for their 4s flush timers,
// and the BFF's 5s one.
console.log('waiting for flushes…')
await page.goto(SPA)
await page.waitForTimeout(6_500)
await page.goto(`${NEXT}/shop`)
await page.waitForTimeout(6_500)
await browser.close()
console.log('done: open the dashboard')
