# ForaSource website

ForaSource’s static website introduces the organization and its desktop launcher, Fora.Deck.
Open `index.html` to preview the site directly or serve the repository root over HTTP.
The home page includes a sample search at `#try`, the gallery at `#gallery`, and downloads
with first-run instructions at `#download`. No build step is required.

## GitHub Pages

1. Create or open the public repository `ForaSource/forasource.github.io` for an
   organization site. A project repository also works if you prefer a subpath.
2. Extract the archive into the repository so that `index.html`, `fora-deck/`, `plugins/`, `whats-new/`,
   `ru/`, `assets/`, `robots.txt`, `sitemap.xml` and `.nojekyll` are at the root of `main`.
3. In **Settings → Pages**, set **Source** to **Deploy from a branch**. Choose
   **main** and **/ (root)**, then save. GitHub will display the site URL once
   the first deployment completes.

[GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## Edit the site

| File | Content |
| --- | --- |
| `index.html` | Home page markup and English copy |
| `fora-deck/index.html` | Fora.Deck overview, examples and feature galleries |
| `plugins/catalog.json` | Fora.Deck fallback index with file hashes, manifests and READMEs |
| `plugins/index.html` | Fora.Deck plugin market and trust guide |
| `assets/plugins.css`, `assets/plugins.js` | Store layout, registry updates, search and filters |
| `assets/plugin-snapshot.js` | Bundled registry metadata for offline browsing |
| `whats-new/index.html` | Fora.Deck release highlights and their GitHub source |
| `robots.txt`, `sitemap.xml` | Sitemap location and public URLs for both languages |
| `ru/translations.js` | Russian translations |
| `assets/home.css` | Shared layout, header, themes, library demo, and gallery |
| `assets/dots.css` | Shared background dot drift and pointer motion |
| `assets/site.css` | Release history page styles |
| `assets/theme.js` | Applies the saved theme before the page renders |
| `assets/localization.js` | Loads Russian translations when requested |
| `assets/site.js` | Shared navigation, themes, stable release links |
| `assets/home.js` | Library demo, video, gallery topics and automatic rotation |
| `assets/carousel.js` | Shared slide navigation, keyboard controls and swipe handling |
| `assets/product.js` | Interactive examples on the Fora.Deck page |
| `assets/deck.js` | Sample data and responsive feature examples |
| `assets/deck.css` | Window colors, typography, and controls |
| `assets/deck-icons.js` | Local Lucide icons for window previews |
| `assets/apps/` | Original SVG icons for fictional demo apps |
| `assets/releases.js` | GitHub release history and localization |
| `assets/media/` | Fora.Deck recordings and brand assets |

All pages have an English and a Russian version. Open a page with `?lang=ru` or use the
language switch to view it in Russian. This also works when opening
`index.html` directly from disk.

Edit layout and English copy in the corresponding HTML page. For new or revised copy, update
the matching entry in `ru/translations.js`. Use `data-i18n="section.key"` on
the element with the direct text node. If a sentence is split across
elements, mark each text-bearing part. Use
`data-i18n-attrs="alt:section.imageAlt"` for attributes. Separate multiple
attribute bindings with spaces. Missing translations fall back to English.

Keep the page title and description in sync with their Open Graph copies.
The English, Russian and default language links use absolute production URLs.
The language switch updates the canonical URL and sharing metadata after the
translation loads. Add both language URLs to `sitemap.xml` for each new page.

Use the header and footer in `index.html` as the reference when editing the shared navigation
or project links. Keep the header and footer in all four HTML pages in sync and set
`aria-current="page"` on the active navigation link.

The download section, release history and plugin market cache successful GitHub responses
in browser storage for 30 minutes. Reloading or switching languages reuses fresh data.
During a request a spinner appears below the header. On failure the site retries on a
subsequent visit after one minute or after GitHub's rate limit resets, whichever is later.
If browser storage is disabled, the cache cannot persist across reloads.

The download section reads the latest stable release from
[ForaSource/Fora.Deck](https://github.com/ForaSource/Fora.Deck/releases)
through the public GitHub REST API, including when opened directly from disk.
If `/latest` points to a preview, the page checks the 20 most recent releases.
Both downloads and release history treat RC tags as regular releases. For other
tags, a GitHub prerelease flag or a version suffix marks a preview.
If the API is unavailable, it uses the version, links, and package sizes in
`index.html`. When updating the fallback release, update each download URL
and its `data-package-size` value in bytes from the same GitHub release asset.
The current fallback is v1.0.0. Update the SHA-256 link, both version labels
and their release links alongside the packages. Copy GitHub's `published_at`
timestamp into `data-published-at` on `#release-version` so an older cached
release cannot replace the bundled downloads.

The What's new page loads recent stable releases and prereleases from the public
GitHub API and displays the content under the **What's Changed** heading.
For a Russian translation, add a `release.notes.<tag>` string to
`ru/translations.js` using the exact GitHub tag, for example
`release.notes.v0.11.0`. Use one change per line to create a bulleted list.
English notes come from GitHub and also appear on the Russian page until a
translation is available. Open `whats-new/index.html` from disk or visit
`/whats-new/` on the published site. The page loads releases in both cases and
falls back to the last successful response when GitHub is unavailable or
rate-limited. The bundled archive through v1.0.0 works without a connection
or browser storage. To extend it, add the version link and article in
`whats-new/index.html`, move the current label and download link to the new
stable version, and add matching `release.archive.*` translations for the
article in `ru/translations.js`. Bundled articles take precedence over API notes.

## Plugin market

Open `plugins/index.html` or visit `/plugins/`. The page compares the bundled catalog with
the recursive Git tree of [Fora.Deck.Plugins](https://github.com/ForaSource/Fora.Deck.Plugins)
on `main`. It reuses matching directory hashes and reads new or changed manifests and,
when needed, README files at the returned commit. It never loads plugin code.
The [Fora.Deck labels](https://github.com/ForaSource/Fora.Deck/blob/main/docs/plugins.md)
describe the listed author and plugin type. Missing authors are marked unverified.

The market uses the two [Fora.Deck icons](https://github.com/ForaSource/Fora.Deck/blob/32d3f1b75eab10f7b4080152d6c648536fd2b6f1/desktop/appearance.cpp#L187-L211)
converted to inline SVG. A nonempty `theme_name` selects the palette for themes.
Other plugins use the plug for extensions. The separate language filter reads
`kind` (`js` or `cpp`) regardless of category. Only C++ templates (`manifest.json.in`
with `CMakeLists.txt`) get the source-only label. A ready package contains `manifest.json`
and a compatible `plugin.dll` or `plugin.so`.

Keep `plugins/catalog.json` in sync with `assets/plugin_market.json` in Fora.Deck. Copy the file
after verifying the registry revision, Git blob hashes and exact manifest and README contents.
The desktop app reads this file when GitHub is unavailable.

To refresh the offline copy, record the commit in `assets/plugin-snapshot.js`, copy each
manifest and set its `sha` to the corresponding directory hash from
`git ls-tree <commit>:plugins` in the registry checkout. Fill missing author and description
from the plugin README and include Russian copy where available. Remove delisted packages.
Check both languages with GitHub blocked and online.

## Gallery media

The home and product pages use HTML and CSS for all application views.
Edit the introductory windows in `renderWindow` and the interactive views in
`blocks` in `assets/deck.js`. The shared styles are in `assets/deck.css`.

The gallery button opens `assets/media/demo-en.mp4` or `assets/media/demo-ru.mp4`.
Both versions show how to save a workspace and launch it from quick search.
Keep the interface, titles and search query in the matching language. Export each
clip as a 16:9 H.264 MP4 with AAC audio and fast start. Playback starts on request.
When replacing the clips, check the video dimensions and duration in `index.html`,
the aspect ratio in `assets/home.css` and the description and duration in both languages.

The first four topics link to their matching sections in `fora-deck/index.html`.
Use the English source strings from Fora.Deck’s `translations/foradeck_ru.ts` with `t()` in
`assets/deck.js` and add the matching `deck.` entries in `ru/translations.js`.

The embedded examples keep their state in memory until the page reloads.
Search, favorites, the four-step tour, workspace editing, tab selection,
and scenario controls use local sample data. They do not launch programs,
read browser tabs, or change settings in the installed application.

To add a product view, register a responsive renderer in `blocks` in
`assets/deck.js`. Add a hidden span in the
section’s `.gallery-preview` in `fora-deck/index.html` with a matching `data-view`.
Set the English `data-label` and bind its translation with `data-i18n-attrs` and
`ru/translations.js`. Update the initial counter and include previous and next
buttons for a gallery with more than one view. When replacing a home view,
keep its `data-topic` aligned with the corresponding topic button’s `aria-controls`.
Check both themes at desktop and mobile widths.

The home search example supports app names, favorites, tags and excluded tags.
`@website` (`@сайт` in Russian) opens the workspace example in the gallery when the
visitor presses Enter. Keep the examples, preview in `assets/deck.js` and videos in sync.

The home gallery loops and advances after 15 seconds of idle time while on screen. Video playback,
pointer hover on the gallery, and keyboard focus within the gallery suspend
the timer. The rotation button allows visitors to stop automatic navigation.
Reduced-motion preferences start the gallery in manual mode.

Design references for the web adaptation are the
[Fora.Deck interface guide](https://github.com/ForaSource/Fora.Deck/blob/2372df52dc20ed296b82f806308c8d6e2e942829/docs/design.md)
and
[desktop palette implementation](https://github.com/ForaSource/Fora.Deck/blob/2372df52dc20ed296b82f806308c8d6e2e942829/desktop/appearance.cpp).
The Fora.Deck marks and Inter fonts come from the same revision.
See `LICENSE` and `assets/OFL.txt`.
The home page uses locally hosted Onest fonts and Lucide icons.
Their licenses are in `assets/licenses/`.

The organization description and mark come from the [ForaSource GitHub profile](https://github.com/ForaSource).
