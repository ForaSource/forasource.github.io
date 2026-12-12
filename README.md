# ForaSource website

ForaSource’s static website introduces the organization and features Fora.Deck in the Projects section. It uses HTML, CSS, and JavaScript with local fonts and brand assets. Open `index.html` to preview the bundled version directly.

## GitHub Pages

1. Create or open the public repository `ForaSource/forasource.github.io` for an
   organization site. A project repository also works if you prefer a subpath.
2. Extract the archive into the repository so that `index.html`, `whats-new/`,
   `whats-new.html`, `ru/`, `assets/`, and `.nojekyll` are at the root of `main`.
3. In **Settings → Pages**, set **Source** to **Deploy from a branch**. Choose
   **main** and **/ (root)**, then save. GitHub will display the site URL once
   the first deployment completes.

[GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## Edit the site

| File | Content |
| --- | --- |
| `index.html` | Home page markup and English copy |
| `whats-new/index.html` | Fora.Deck release highlights and their GitHub source |
| `whats-new.html` | Redirect for links to the previous release page URL |
| `ru/translations.js` | Russian translations |
| `assets/site.css` | Theme tokens, layout, and gallery styles |
| `assets/theme.js` | Applies the saved theme before the page renders |
| `assets/localization.js` | Loads Russian translations when requested |
| `assets/site.js` | Gallery controls and stable release links |
| `assets/releases.js` | GitHub release history and localization |
| `assets/media/` | Motion film, poster, and application screenshots |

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
The current fallback is v0.10.0.

The What's new page loads recent stable releases and prereleases from the public
GitHub API and displays the content under the **What's Changed** heading.
For a Russian translation, add a `release.notes.<tag>` string to
`ru/translations.js` using the exact GitHub tag, for example
`release.notes.v0.11.0`. Use one change per line to create a bulleted list.
English notes come from GitHub and also appear on the Russian page until a
translation is available. Open `whats-new/index.html` from disk or visit
`/whats-new/` on the published site. The page loads releases in both cases and
uses the bundled archive when the API cannot be reached.

## Gallery media

Both languages use the same local files in `assets/media/`. To replace the video,
update `fora-deck-motion.mp4` and `motion-poster.webp` together. For a new aspect
ratio, also update the video dimensions in `index.html` and the gallery
styling. The screenshots can be replaced in the same directory. If their
content changes, update the dimensions and English alternative text in
`index.html` and the Russian alternative text in `ru/translations.js`.

To add a slide, add its article and a matching marker in `index.html`.
The marker's `data-slide-to` is the article's zero-based position in the
markup. Update the slide labels in the HTML and the Russian dictionary.
Set the same `data-gallery-theme` on both elements for a theme-specific
screenshot. Use a shared `data-gallery-topic` on matching articles to keep
that topic selected when switching themes. The counter shows the number of
slides in the active theme.

The gallery takes visual inspiration from DesignBookmark's
[Swipe Deck](https://designbookmark.com/motion/swipe-deck) and
[Rubber Dock](https://designbookmark.com/motion/rubber-dock). The feature cards
adapt the layered artwork and pointer motion from
[Parallax Ticket](https://designbookmark.com/motion/parallax-ticket).

The gallery loops and advances after 15 seconds of idle time. Video playback,
pointer hover on the slide track, and keyboard focus within the track suspend
the timer. The rotation button allows visitors to stop automatic navigation.
Reduced-motion preferences start the gallery in manual mode.

Design references for the web adaptation are the
[Fora.Deck interface guide](https://github.com/ForaSource/Fora.Deck/blob/2372df52dc20ed296b82f806308c8d6e2e942829/docs/design.md)
and
[desktop palette implementation](https://github.com/ForaSource/Fora.Deck/blob/2372df52dc20ed296b82f806308c8d6e2e942829/desktop/appearance.cpp).
The Fora.Deck marks and Inter fonts come from the same revision.
See `LICENSE` and `assets/OFL.txt`.

The organization description and mark come from the [ForaSource GitHub profile](https://github.com/ForaSource).
