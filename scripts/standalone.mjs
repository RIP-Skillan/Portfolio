// A portable copy for reviewing the site from disk. Deploy dist/ instead,
// so browsers can fetch the PDF on demand and cache images independently.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const read = (path, encoding = 'utf8') => readFileSync('dist/' + path, encoding)
const uri = (path, mime) => 'data:' + mime + ';base64,' + read(path, 'base64')
const pdf = read('Evan-M-Anto.pdf', 'base64')
const linkPDF = `
  const resume = URL.createObjectURL(new Blob([Uint8Array.from(atob('${pdf}'), c => c.charCodeAt(0))], {type: 'application/pdf'}));
  for (const part of [document, ...Array.from(document.querySelectorAll('template'), t => t.content)]) {
    for (const a of part.querySelectorAll('[href="./Evan-M-Anto.pdf"]')) a.href = resume;
  }
`
const html = read('index.html')
  .replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/,
    (_, js) => '<script type="module">' + linkPDF + read(js) + '</script>')
  .replace(/<link rel="preload"[^>]*>/,'')
  .replaceAll('./fonts/manrope.woff2',uri('fonts/manrope.woff2','font/woff2'))
  .replaceAll('./mark.svg',uri('mark.svg','image/svg+xml'))
  .replace(/\.\/(images\/[a-z]+\.avif)/g, (_, path) => uri(path,'image/avif'))
  .replace('<head>', () => '<head>\n<!--\n' + read('fonts/LICENSE.txt') + '\n-->')
  .replace('class="resume" href="./Evan-M-Anto.pdf" download', 'class="resume" href="./Evan-M-Anto.pdf" download="Evan-M-Anto.pdf"')
if (/src="\.\//.test(html) || !html.includes('URL.createObjectURL')) throw Error('A local asset is missing')
mkdirSync('offline', {recursive:true})
writeFileSync('offline/Evan-Portfolio.html', html)
