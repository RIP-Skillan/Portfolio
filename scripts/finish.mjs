// The site has one page and a small stylesheet. Inline it to remove a
// render-blocking round trip. All other assets keep their own cache entries.
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { resolve } from 'node:path'

const dir = resolve('dist')
const page = resolve(dir, 'index.html')
const html = readFileSync(page, 'utf8')
const output = html.replace(/<link\b[^>]*href="(\.\/assets\/[^"]+\.css)"[^>]*>/g, (_, href) => {
  const path = resolve(dir, href)
  const sheet = readFileSync(path, 'utf8').replaceAll('../fonts/', './fonts/')
  unlinkSync(path)
  return '<style>' + sheet + '</style>'
})
writeFileSync(page, output)
