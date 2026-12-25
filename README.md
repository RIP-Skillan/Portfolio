# Evan M Anto · Portfolio

A single-page software developer portfolio built with semantic HTML, modern CSS, TypeScript and Vite. The production site has no runtime dependencies, analytics, API keys or paid services. The interactive illustration projects a mathematical trefoil onto a 2D canvas.

## Run locally

Use Node.js 24 and npm. From the project directory, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production preview, run `npm run build`, then `npm run preview`. The build puts a static site in `dist/` with relative URLs for either a custom domain or a GitHub Pages project path.

For a single file you can open directly from disk, run `npm run standalone`. It places an HTML copy in `offline/` with the font, covers and PDF embedded. The deployed version in `dist/` loads the résumé only when requested.

## Publish on GitHub Pages

1. Review the email address, public résumé and links. The PDF includes your academic record and email. It omits your phone number.
2. Create an empty public GitHub repository named `portfolio` without an initial README. In **Settings → Pages → Build and deployment**, set the source to **GitHub Actions**. If GitHub requires a first commit before showing this option, push first and then choose the source.
3. From the unzipped directory, check `git status`. The archive includes the Git repository on `main`. If your extractor omitted the hidden `.git` directory, run `git init -b main`, `git add .` and `git commit -m "Add portfolio"` first.
4. For the repository name above and the RIP-Skillan account, run

```sh
git remote add origin https://github.com/RIP-Skillan/portfolio.git
git push -u origin main
```

The workflow runs the production build and browser tests before deploying `dist/`. The Actions tab shows the published URL. If you enabled Pages after pushing, open **Actions → Publish portfolio → Run workflow**. Later pushes to `main` repeat the process.

For a username site at the domain root, name the repository `RIP-Skillan.github.io` and change the remote URL accordingly. See [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Edit the content

| Location | Content |
| --- | --- |
| `index.html` | Name, quote, links, experience, project cards and their detail templates |
| `public/Evan-M-Anto.pdf` | Downloadable public résumé |
| `public/images/` | Locally stored AVIF cover illustrations, 780 × 500 pixels |
| `src/style.css` | Light and dark palettes, typography, responsive layouts and motion |
| `src/knot.ts` | Drawing, keyboard controls, dragging and motion preferences |
| `src/main.ts` | Menu, theme, dialog, email copy and GitHub list |
| `src/repositories.ts` | GitHub handle, request, cache and filters |
| `src/repos.json` | Fallback public repository names, languages and push dates |

The artwork illustrates each project. Kafka OS points to the résumé because no public repository was supplied. To change a card destination, edit both the title link and its detail template in the same article.

## Profile updates and privacy

**View all projects** immediately shows a saved list. When a visitor opens it, the site requests up to 100 public repositories sorted by last push from the [GitHub REST API](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user). An hour-long browser cache limits repeat requests. Forks, archived entries, private entries and Nightshift are excluded. If the request fails, the saved list remains usable. When removing a project, update the exclusion in `parseRepos` and the fallback list as well.

LinkedIn, LeetCode and HackerRank open the URLs provided in the résumé. The site does not scrape profiles or store credentials. The contact address is a mail link with a clipboard shortcut where supported. No form data is sent to a server.

## Performance and accessibility

Only the requested theme and the public repository cache are stored locally. The small CSS bundle is included in the page to avoid a blocking network request. The browser can cache the font, script and project artwork independently. The trefoil stops rendering when idle, in a background tab or off screen. Drag it, focus it and use the arrow keys, or press Home to reset its orientation. Reduced motion disables automatic movement and transition effects.

For testing, install Chromium once and then run the suite.

```sh
npx playwright install chromium
npm test
```

The Playwright tests cover 320–1440 px layouts, touch and keyboard navigation, theme persistence, résumé download, repository filtering and caching, offline fallback, and basic access with JavaScript disabled. The GitHub requests in the suite are simulated so CI does not depend on API availability.

Manrope is bundled under the SIL Open Font License in `public/fonts/LICENSE.txt`.
