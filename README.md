# Evan M Anto · Developer portfolio

My portfolio brings together projects in operating systems, networking, and parallel computing. I built it with HTML, CSS, TypeScript, and Vite. The production site runs as static files with no runtime dependencies.

[Evan M Anto’s portfolio](https://rip-skillan.github.io/Portfolio/) · [GitHub](https://github.com/RIP-Skillan) · [LinkedIn](https://www.linkedin.com/in/evan-m-anto) · [Résumé](public/Evan-M-Anto.pdf)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/portfolio-dark.jpg">
  <img src="docs/images/portfolio-light.jpg" alt="Portfolio homepage with the interactive dot background and three featured project cards">
</picture>

## Featured projects

| Project | What I built | Technologies |
| --- | --- | --- |
| [Kafka OS](https://github.com/Spatikam/Kafka-OS) | A desktop interface and compositor for a minimal x86 operating system | Rust, embedded graphics |
| [Geeks Messenger](https://github.com/RIP-Skillan/Geeks-Messenger) | A terminal chat client and server with password-protected rooms | C++20, Boost.Asio, Protocol Buffers |
| [Parallel Image Filtering](https://github.com/RIP-Skillan/HPCS-Image_Filtering_with_OpenMP) | Parallel Gaussian and median filters with pixel-by-pixel checks against single-threaded versions | C++, OpenMP |

The project covers are AI-generated illustrations. Each image carries a visible disclosure on its card and in the project dialog.

## Run locally

Use Node.js 24 and npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The site works without API keys or environment variables.

| Command | Result |
| --- | --- |
| `npm run build` | Type-checks the project and writes the production site to `dist/` |
| `npm run preview` | Serves the most recent production build locally |
| `npm run standalone` | Builds `offline/Evan-Portfolio.html` with the font, artwork, and PDF embedded |
| `npm test` | Builds the site and runs the Playwright suite against the production preview |

### Browser tests

Install Chromium once before running the tests.

```sh
npx playwright install chromium
npm test
```

The [Playwright tests](tests/portfolio.spec.ts) cover responsive layouts from 320 to 1440 pixels, keyboard and touch navigation, theme persistence, reduced motion, project links and captions, the résumé download, and basic navigation with JavaScript disabled. The suite simulates GitHub responses to exercise caching and network failures.

## How the site works

- **Project navigation.** Each card links directly to its repository. With JavaScript enabled, it opens a project dialog. Use the arrow keys to browse, then press Escape to return focus to the original card.
- **GitHub updates.** Opening **View all projects** shows a saved list immediately. When the one-hour cache expires, the site requests up to 100 public repositories ordered by their latest push. The saved list stays available if GitHub is unreachable. [Repository loader](src/repositories.ts) · [Offline data](src/repos.json)
- **Themes and motion.** The site follows the system color scheme until a visitor chooses a theme. Two layers of dots respond to pointer movement and stop drawing when idle or when the tab is hidden. Reduced motion keeps the background still. [Styles](src/style.css) · [Background](src/background.ts)
- **Privacy.** The site stores the theme preference and repository cache locally. It loads its font and artwork from the same origin and uses no analytics. Contact and profile links open the visitor’s email app or the relevant profile.

## Update the portfolio

| File | Content |
| --- | --- |
| [index.html](index.html) | Introduction, profile links, project cards and detail templates, experience, and contact information |
| [public/images/](public/images/) | AVIF portrait and project covers, plus the [1200 × 630 sharing preview](public/images/evan-m-anto.jpg) |
| [public/Evan-M-Anto.pdf](public/Evan-M-Anto.pdf) | Public résumé used by the download and preview links |
| [src/main.ts](src/main.ts) | Navigation, theme switcher, dialogs, and clipboard controls |

When updating a project, set the same repository URL on the title link and the **View on GitHub** link in its template. Keep the disclosure inside the cover figure for AI-generated artwork. The dialog reuses that figure.

To update the portrait, keep the original in the Git-ignored `upload/` folder and export the web copy to [public/images/portrait.avif](public/images/portrait.avif). Set the image dimensions in `index.html` to match the new file. The frame uses a 4:5 aspect ratio. Adjust `object-position` on `.portrait` in `src/style.css` to change the framing.

## Deploy to GitHub Pages

1. Push the repository to GitHub with `main` as the default branch.
2. In **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source.
3. Open **Actions → Publish portfolio** and run the workflow. The deployment job reports the published URL.

The [Pages workflow](.github/workflows/pages.yml) runs on subsequent pushes to `main`. It builds the site, runs the browser tests, and deploys `dist/` after they pass. Relative asset paths support hosting at the domain root or under a repository path.

## Search visibility

The homepage identifies Evan M Anto in its title, introduction and [profile structured data](https://developers.google.com/search/docs/appearance/structured-data/profile-page). If the site moves, update the absolute URLs in [index.html](index.html), the [sitemap](public/sitemap.xml), the [search tests](tests/seo.spec.ts) and this README. Keep the profile links in the footer and the `sameAs` list in sync.

1. Add `https://rip-skillan.github.io/Portfolio/` as a **URL prefix** property in [Google Search Console](https://search.google.com/search-console/).
2. For [HTML file verification](https://support.google.com/webmasters/answer/9008080), place the downloaded file unchanged in `public/`. After the reviewed branch is deployed, click **Verify** and keep the file in place.
3. Submit [sitemap.xml](https://rip-skillan.github.io/Portfolio/sitemap.xml) under **Sitemaps**. Inspect the homepage URL and select **Request indexing** if needed. Monitor searches for `Evan M Anto` in **Performance**.

## Credits

[Manrope](public/fonts/LICENSE.txt) is bundled under the SIL Open Font License.
