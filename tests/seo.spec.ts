import { test, expect } from '@playwright/test'

const home = 'https://rip-skillan.github.io/Portfolio/'
const name = 'Evan M Anto'

test.use({ javaScriptEnabled: false })

test('the static profile identifies the same person and URL as the visible page', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/^Evan M Anto /)
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(name)
  await expect(page.locator('#about')).toContainText(name)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Evan M Anto/)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', home)
  await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute('content', /noindex|none/i)

  const profile = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText())
  expect(profile).toMatchObject({
    '@context': 'https://schema.org', '@type': 'ProfilePage', url: home,
    mainEntity: { '@type': 'Person', name, url: home }
  })
  const person = profile.mainEntity
  await expect(page.locator('.role')).toHaveText(person.jobTitle)
  await expect(page.locator('#about')).toContainText(person.affiliation.name)
  const photo = await page.getByRole('img', { name }).getAttribute('src')
  expect(person.image).toBe(new URL(photo!, home).href)
  const profiles = await page.locator('footer a[href^="https://"]').evaluateAll(links => links.map(a => a.getAttribute('href')))
  expect(person.sameAs.sort()).toEqual(profiles.sort())
})

test('the sitemap and sharing card point to the published portfolio', async ({ page, request }) => {
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.ok()).toBe(true)
  const urls = await page.evaluate(xml => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    return Array.from(doc.getElementsByTagNameNS('http://www.sitemaps.org/schemas/sitemap/0.9', 'loc'), loc => loc.textContent)
  }, await sitemap.text())
  expect(urls).toEqual([home])

  await page.goto('/')
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', home)
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', await page.title())
  const image = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(image).toBe(home + 'images/evan-m-anto.jpg')
  const preview = await request.get('/images/evan-m-anto.jpg')
  expect(preview.ok()).toBe(true)
  expect(preview.headers()['content-type']).toBe('image/jpeg')
})
