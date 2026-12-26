import { test, expect } from '@playwright/test'

test('requests only local assets on load and fits desktop through small phones', async ({page}) => {
  const hosts = new Set<string>()
  page.on('request', r => hosts.add(new URL(r.url()).hostname))
  await page.goto('/')
  const portrait = page.getByRole('img', { name: 'Evan M Anto' })
  for (const width of [1440, 1024, 768, 741, 540, 390, 320]) {
    await page.setViewportSize({width, height: 900})
    await expect(page.getByRole('heading',{name:/Evan M Anto/})).toBeVisible()
    await expect(portrait).toBeVisible()
    const ratio = await portrait.evaluate((img: HTMLImageElement) => img.offsetWidth / img.offsetHeight)
    expect(ratio).toBeCloseTo(4 / 5, 2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const lines = await page.locator('h1').evaluate(h => h.clientHeight/parseFloat(getComputedStyle(h).lineHeight))
    expect(lines).toBeLessThan(1.2)
  }
  expect([...hosts]).toEqual(['127.0.0.1'])
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect.poll(() => page.evaluate(() => [...document.images].every(i=>i.naturalWidth>0))).toBe(true)
})

test('switches theme, remembers it and provides a PDF', async ({page}) => {
  await page.emulateMedia({colorScheme:'dark'})
  await page.goto('/')
  const toggle = page.getByRole('button',{name:'Dark mode'})
  await expect(toggle).toHaveAttribute('aria-pressed','true')
  const body = page.locator('body')
  await expect(body).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await toggle.click()
  await expect(body).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed','false')
  await expect(body).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.emulateMedia({colorScheme: 'light'})
  await toggle.click()
  await expect(body).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  const download = page.waitForEvent('download')
  await page.locator('.resume').click()
  expect((await download).suggestedFilename()).toBe('Evan-M-Anto.pdf')
  const res = await page.request.get('/Evan-M-Anto.pdf')
  expect((await res.body()).subarray(0,5).toString()).toBe('%PDF-')
})

test('navigates the work and opens all project stories with keyboard focus return', async ({page}) => {
  await page.goto('/')
  await page.getByText('View work',{exact:true}).click()
  await expect(page).toHaveURL(/#work$/)
  await expect(page.locator('nav [aria-current]')).toHaveText('Work')
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(3)
  await expect(page.getByRole('link', {name: 'Kafka OS'})).toHaveAttribute('href', 'https://github.com/Spatikam/Kafka-OS')
  for (const card of await cards.all()) {
    await expect(card.getByText('AI-generated image')).toBeVisible()
    const link = card.getByRole('link')
    await link.focus()
    await link.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('h2')).toHaveText((await link.innerText()).trim())
    await expect(dialog.getByText('AI-generated image')).toBeVisible()
    await expect(dialog.getByRole('link', {name: 'View on GitHub'})).toHaveAttribute('href', (await link.getAttribute('href'))!)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(link).toBeFocused()
  }
})

test('browses featured projects by touch and keyboard without losing focus', async ({browser, baseURL}) => {
  const page = await browser.newPage({
    baseURL, hasTouch: true, isMobile: true, viewport: {width: 320, height: 568}, reducedMotion: 'reduce',
  })
  await page.goto('/')
  const first = page.getByRole('link', {name: 'Kafka OS'})
  await first.tap()
  const dialog = page.getByRole('dialog')
  const title = dialog.getByRole('heading')
  await dialog.getByRole('button', {name: 'Previous project'}).tap()
  await expect(title).toHaveText('Parallel Image Filtering')
  await dialog.getByRole('button', {name: 'Next project'}).tap()
  await expect(title).toHaveText('Kafka OS')
  await dialog.getByRole('link').focus()
  await page.keyboard.press('ArrowRight')
  await expect(title).toHaveText('Geeks Messenger')
  await expect(dialog.getByRole('link')).toHaveAttribute('href', 'https://github.com/RIP-Skillan/Geeks-Messenger')
  await expect(dialog.getByRole('button', {name: 'Close dialog'})).toBeFocused()
  await expect(dialog).toHaveJSProperty('scrollTop', 0)
  await page.keyboard.press('ArrowLeft')
  await expect(title).toHaveText('Kafka OS')
  await page.keyboard.press('Escape')
  await expect(first).toBeFocused()
  await page.close()
})

test('a delayed close event cannot clear a newly opened project list', async ({page}) => {
  await page.route('https://api.github.com/**', route => route.fulfill({json: []}))
  await page.goto('/')
  await page.getByRole('link', {name: 'Kafka OS'}).click()
  await page.evaluate(async () => {
    const dialog = document.querySelector('dialog')!
    const closed = new Promise<void>(resolve => {
      dialog.addEventListener('close', () => resolve(), {once: true})
    })
    dialog.close()
    document.getElementById('all-projects')!.click()
    await closed
  })
  await page.keyboard.press('ArrowRight')
  const dialog = page.getByRole('dialog', {name: 'GitHub projects'})
  await expect(dialog.getByRole('status')).toContainText('Updated from GitHub')
  await expect(dialog.getByRole('button', {name: 'Next project'})).toBeHidden()
})

test('touch menu opens, selects contact, copies email and returns to the top', async ({browser,baseURL}) => {
  const page = await browser.newPage({baseURL, hasTouch:true, isMobile:true, viewport:{width:375,height:812},
    reducedMotion:'reduce', permissions:['clipboard-read','clipboard-write']})
  await page.goto('/')
  await page.getByLabel('Open navigation').tap()
  await page.getByRole('link',{name:'Contact'}).tap()
  await expect(page.locator('nav')).toBeHidden()
  await expect(page).toHaveURL(/#contact$/)
  await page.getByLabel('Copy email address').tap()
  await expect(page.locator('.email [role=status]')).toHaveText('Email copied')
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('evanradiant@gmail.com')
  await page.getByText('Back to top').tap()
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0)
  await page.close()
})

test('renders a cached list when GitHub is unavailable', async ({page}) => {
  await page.route('https://api.github.com/**', route=>route.abort())
  await page.goto('/')
  await page.locator('#all-projects').click()
  await expect(page.locator('.feed-intro')).toContainText('Showing saved projects')
  await expect(page.locator('dialog')).toContainText('Mini Job Board')
  await page.getByRole('button',{name:'Close dialog'}).click()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('updates, filters and caches the public repo list without accepting remote HTML or links', async ({page}) => {
  let requests = 0
  const repo = { name:'fresh-code', language:'Rust', pushed_at:'2026-10-01T12:00:00Z',html_url:'https://example.com/' }
  await page.route('https://api.github.com/**', async route => {
    requests++
    await route.fulfill({json:[repo,{...repo,name:'fork',fork:true},{...repo,name:'archive',archived:true},
      {...repo,name:'night-shift'},{...repo,name:'<svg/>'}, {...repo,name:'private',private:true}]})
  })
  await page.goto('/')
  await page.locator('#all-projects').click()
  await expect(page.locator('.feed-intro')).toContainText('Updated from GitHub')
  await expect(page.locator('dialog li')).toHaveCount(1)
  await expect(page.locator('dialog li a')).toHaveAttribute('href','https://github.com/RIP-Skillan/fresh-code')
  await page.keyboard.press('Escape')
  await page.locator('#all-projects').click()
  await expect(page.locator('.feed-intro')).toContainText('Recently updated')
  expect(requests).toBe(1)
})

test('pointer movement shifts the background, respects reduced motion and keeps the portrait steady', async ({page}) => {
  await page.setViewportSize({width: 800, height: 600})
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const portrait = page.locator('.portrait')
  const position = await portrait.boundingBox()
  const canvas = page.locator('.backdrop canvas')
  await expect(canvas).toHaveJSProperty('width', 800)
  await expect(canvas).toHaveCSS('pointer-events', 'none')
  const snapshot = () => canvas.evaluate(c => (c as HTMLCanvasElement).toDataURL())
  const still = await snapshot()
  await page.emulateMedia({reducedMotion: 'no-preference'})
  await page.mouse.move(130, 200)
  await expect.poll(async () => (await snapshot()) !== still).toBe(true)
  expect(await portrait.boundingBox()).toEqual(position)
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.mouse.move(615, 350)
  await expect.poll(async () => (await snapshot()) === still).toBe(true)
})

test('basic content and links work with JavaScript disabled', async ({browser,baseURL}) => {
  const page = await browser.newPage({baseURL,javaScriptEnabled:false,viewport:{width:360,height:770}})
  await page.goto('/')
  await expect(page.locator('nav')).toBeVisible()
  await expect(page.locator('.theme')).toBeHidden()
  await expect(page.locator('article a').nth(1)).toHaveAttribute('href', /Geeks-Messenger$/)
  await expect(page.locator('.email a')).toHaveAttribute('href',/^mailto:/)
  await page.close()
})
