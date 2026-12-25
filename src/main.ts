import { mountKnot } from './knot'
import { loadRepos, account } from './repositories'

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const root = document.documentElement
const theme = get('button.theme')
const pref = matchMedia('(prefers-color-scheme: dark)')
const redraw = mountKnot(get<HTMLCanvasElement>('canvas'))
function syncTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : pref.matches
  theme.setAttribute('aria-pressed', String(dark))
  theme.setAttribute('aria-label', 'Dark mode')
  theme.title = dark ? 'Switch to light mode' : 'Switch to dark mode'
  redraw()
}
theme.hidden = false
syncTheme()
pref.addEventListener('change', syncTheme)
function changeTheme() {
  root.dataset.theme = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark'
  try { localStorage.setItem('evan.theme', root.dataset.theme) } catch {}
  syncTheme()
}

theme.onclick = () => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    changeTheme()
    return
  }
  const box = theme.getBoundingClientRect()
  root.style.setProperty('--origin', (box.left+box.width/2) + 'px ' + (box.top+box.height/2) + 'px')
  document.startViewTransition(changeTheme)
}

const menu = get('.menu'), nav = get('nav')
function setMenu(open: boolean) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
}
menu.hidden = false
menu.onclick = event => {
  const opening = !nav.classList.contains('open')
  setMenu(opening)
  if (opening && event.detail === 0) nav.querySelector('a')?.focus()
}
document.addEventListener('click', e => {
  if (!menu.contains(e.target as Node)) setMenu(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus() }
})
document.addEventListener('focusin', e => {
  if (!get('header').contains(e.target as Node)) setMenu(false)
})
const sections = [...nav.querySelectorAll('a')].map(link => ({ link, area: get(link.hash) }))
// At the bottom, a short contact section may never reach the top of the viewport.
function currentSection() {
  const cutoff = innerHeight*.32
  const bottom = scrollY > 0 && Math.ceil(scrollY + innerHeight) >= root.scrollHeight-2
  const selected = sections.find(({link}) => link.hash === location.hash)
  const atAnchor = selected && selected.area.getBoundingClientRect().top >= get('header').offsetHeight - 2
  const current = bottom ? (atAnchor ? selected : sections.at(-1))
    : sections.filter(({area}) => area.getBoundingClientRect().top <= cutoff).at(-1)
  for (const item of sections) {
    if ((item === current) === item.link.hasAttribute('aria-current')) continue
    if (item === current) item.link.setAttribute('aria-current','location')
    else item.link.removeAttribute('aria-current')
  }
}
currentSection()
window.addEventListener('scroll', currentSection, {passive: true})
window.addEventListener('resize', currentSection)
window.addEventListener('hashchange', currentSection)

const dialog = get<HTMLDialogElement>('dialog')
const content = get('.dialog-body')
const open = () => {
  dialog.showModal()
  dialog.scrollTop = 0
}
get('.close').onclick = () => dialog.close()
dialog.onclick = e => { if (e.target === dialog) dialog.close() }
dialog.addEventListener('close', () => content.replaceChildren())

function intercept(link: HTMLAnchorElement, handler: () => void) {
  link.setAttribute('aria-haspopup','dialog')
  link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    handler()
  })
}
for (const article of document.querySelectorAll('article')) {
  const link = article.querySelector('a')!
  intercept(link, () => {
    const detail = document.createElement('div')
    detail.className = 'detail'
    const title = document.createElement('h2')
    title.id = 'dialog-title'
    title.textContent = link.textContent
    detail.append(title, article.querySelector('template')!.content.cloneNode(true))
    content.replaceChildren(article.querySelector('.cover')!.cloneNode(true), detail)
    open()
  })
}

intercept(get<HTMLAnchorElement>('#all-projects'), () => {
  const controller = new AbortController()
  dialog.addEventListener('close', () => controller.abort(), {once: true})
  content.innerHTML = `<div class="repo-view">
    <h2 id="dialog-title">GitHub projects</h2>
    <p class="feed-intro" role="status"></p>
    <ul></ul>
    <a class="text-link" href="https://github.com/${account}?tab=repositories" target="_blank" rel="noopener">See all on GitHub <svg aria-hidden="true"><use href="#diagonal"/></svg></a>
    </div>`
  const list = get('.repo-view ul'), info = get('.feed-intro')
  open()
  const months = new Intl.DateTimeFormat('en', {month:'short', year:'numeric',timeZone:'UTC'})
  let previous = ''
  loadRepos((repos, label) => {
    info.textContent = label + ' · ' + repos.length + ' repositories'
    const snapshot = JSON.stringify(repos)
    if (snapshot === previous) return
    previous = snapshot
    const focus = document.activeElement
    const focusedURL = list.contains(focus) && focus instanceof HTMLAnchorElement ? focus.href : ''
    list.replaceChildren(...repos.map(repo => {
      const li = document.createElement('li'), a = document.createElement('a')
      a.href = 'https://github.com/' + account + '/' + repo.name
      a.target = '_blank'
      a.rel = 'noopener'
      a.innerHTML = '<span></span><small></small><svg aria-hidden="true"><use href="#diagonal"/></svg>'
      a.firstElementChild!.textContent = repo.name.replaceAll(/[_-]+/g, ' ')
      a.querySelector('small')!.textContent = [repo.language, months.format(new Date(repo.pushed_at))].filter(Boolean).join(' · ')
      li.append(a)
      return li
    }))
    if (focusedURL) ([...list.querySelectorAll('a')].find(a => a.href === focusedURL) ?? get('.close')).focus()
  }, controller.signal)
})

const copy = get('.copy')
copy.hidden = !navigator.clipboard?.writeText
let clearStatus: number
copy.onclick = async () => {
  const status = get('.email [role=status]')
  const address = get('.email a')
  try {
    await navigator.clipboard.writeText(address.textContent!.trim())
    status.textContent = 'Email copied'
  } catch {
    window.getSelection()?.selectAllChildren(address)
    status.textContent = 'Select and copy the address'
  }
  clearTimeout(clearStatus)
  clearStatus = window.setTimeout(() => { status.textContent = '' }, 2500)
}
