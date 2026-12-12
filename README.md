# ForaSource website

ForaSource’s static website introduces the organization and features Fora.Deck in the Projects section. It uses HTML, CSS, and JavaScript with local fonts and brand assets. Open `index.html` to preview the bundled version directly.

## GitHub Pages

1. Create or open the public repository `ForaSource/forasource.github.io` for an
   organization site. A project repository also works if you prefer a subpath.
2. Extract the archive into the repository so that `index.html`, `whats-new/`,
   `ru/`, `assets/`, and `.nojekyll` are at the root of `main`.
3. In **Settings → Pages**, set **Source** to **Deploy from a branch**. Choose
   **main** and **/ (root)**, then save. GitHub will display the site URL once
   the first deployment completes.

[GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## Edit the site

| File | Content |
| --- | --- |
| `index.html` | Home page markup and English copy |
| `whats-new/index.html` | Fora.Deck release highlights and their GitHub source |
| `ru/translations.js` | Russian translations |
| `assets/home.css` | Shared layout, header, themes, library demo, and gallery |
| `assets/dots.css` | Shared background dots and pointer motion |
| `assets/site.css` | Release history page styles |
| `assets/theme.js` | Applies the saved theme before the page renders |
| `assets/localization.js` | Loads Russian translations when requested |
| `assets/site.js` | Shared navigation, theme controls and stable release links |
| `assets/home.js` | Library demo, video and gallery controls |
| `assets/deck.js` | Responsive gallery blocks and full desktop layouts |
| `assets/deck.css` | Window colors, typography, and controls |
| `assets/deck-icons.js` | Local Lucide icons for window previews |
| `assets/apps/` | Local application icons for the demo |
| `assets/releases.js` | GitHub release history and localization |
| `assets/media/` | Motion film, poster, and reference screenshots |

Both pages have an English and a Russian version. Open a page with `?lang=ru` or use the
language switch to view it in Russian. This also works when opening
`index.html` directly from disk.

Edit layout and English copy in the corresponding HTML page. For new or revised copy, update
the matching entry in `ru/translations.js`. Use `data-i18n="section.key"` on
the element with the direct text node. If a sentence is split across
elements, mark each text-bearing part. Use
`data-i18n-attrs="alt:section.imageAlt"` for attributes. Separate multiple
attribute bindings with spaces. Missing translations fall back to English.

The download section reads the latest stable release from
[ForaSource/Fora.Deck](https://github.com/ForaSource/Fora.Deck/releases/latest)
through the public GitHub REST API, including when opened directly from disk.
If the API is unavailable, it uses the version, links, and package sizes in
`index.html`. When updating the fallback release, update each download URL
and its `data-package-size` value in bytes from the same GitHub release asset.
The current fallback is v0.11.1. Update the SHA-256 link and both version labels alongside the packages.

The What's new page loads recent stable releases and prereleases from the public
GitHub API and displays the content under the **What's Changed** heading.
For a Russian translation, add a `release.notes.<tag>` string to
`ru/translations.js` using the exact GitHub tag, for example
`release.notes.v0.11.0`. Use one change per line to create a bulleted list.
English notes come from GitHub and also appear on the Russian page until a
translation is available. Open `whats-new/index.html` from disk or visit
`/whats-new/` on the published site. The page loads releases in both cases and
falls back to the last successful response when GitHub is unavailable or
rate-limited. The bundled archive through v0.11.1 works without a connection
or browser storage. To extend it, add the version link and article in
`whats-new/index.html`, move the current label and download link to the new
stable version, and add matching Russian translations.

## Gallery media

Both languages use the same local files in `assets/media/`. To replace the video,
update `fora-deck-motion.mp4` and `motion-poster.webp` together. For a new aspect
ratio, also update the video dimensions in `index.html` and the gallery
styling.

The gallery renders HTML and CSS blocks without system title bars. The
original WebP screenshots remain in `assets/media/` for reference only. Each
view uses the active site theme. The page shows a responsive subset of the
controls at reading size. Opening a view shows the full desktop layout with
zoom. Both layouts follow the site language. Use the English source strings
from Fora.Deck’s `translations/foradeck_ru.ts` with `t()` in `assets/deck.js`
and add the matching `deck.` entries in `ru/translations.js`.

The embedded examples keep their state in memory until the page reloads.
Search, favorites, the four-step tour, workspace editing, tab selection,
and scenario controls use local sample data. They do not launch programs,
read browser tabs, or change settings in the installed application.

To add a view, register a responsive renderer in `blocks` and its full layout and
content dimensions in `views` in `assets/deck.js`. Add a hidden span in
`.gallery-preview` in `index.html` with the matching `data-view` and `data-topic`.
Set the English `data-label` and bind its translation with `data-i18n-attrs` and
`ru/translations.js`. Update both initial counters. Check both themes at desktop
and mobile widths and compare the expanded view with the reference window.
The Watch overview button opens the video in a separate dialog.

The gallery loops and advances after 15 seconds of idle time. Video playback,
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
