'use strict';

const releaseHeadings = /^H[1-6]$/;
const releaseNoteElements = new Set([
  'A', 'BLOCKQUOTE', 'BR', 'CODE', 'DEL', 'EM', 'LI', 'OL', 'P', 'PRE', 'STRONG', 'UL'
]);

const refreshReleaseIndex = initializeReleaseIndex();
loadReleaseHistory().then(refreshReleaseIndex);

function initializeReleaseIndex() {
  const list = document.querySelector('.release-index ul');
  const header = document.querySelector('.site-header');
  let releases = [];
  let active;
  let frame = 0;

  function readVisibleRelease() {
    const first = releases[0];
    if (!first) return;

    // Align the reading position with the offset used by the fragment links.
    const readingLine = header.getBoundingClientRect().bottom +
      parseFloat(getComputedStyle(first.article).scrollMarginBlockStart) + 2;
    let visible = first.link;
    for (const { article, link } of releases) {
      if (article.getBoundingClientRect().top > readingLine) break;
      visible = link;
    }

    if (scrollY > 0 && Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight) {
      const focused = releases.find(({ article, link }) =>
        article === document.activeElement && link.hash === location.hash
      );
      return focused?.link ?? releases.at(-1).link;
    }
    return visible;
  }

  function updateActiveVersion() {
    frame = 0;
    const link = readVisibleRelease();
    if (!link || link === active) return;

    active?.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'location');
    active = link;

    // Keep the marker visible without moving the page or interrupting list navigation.
    if (list.contains(document.activeElement)) return;
    const linkBox = link.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    if (linkBox.left < listBox.left) list.scrollLeft += linkBox.left - listBox.left;
    else if (linkBox.right > listBox.right) list.scrollLeft += linkBox.right - listBox.right;
    if (linkBox.top < listBox.top) list.scrollTop += linkBox.top - listBox.top;
    else if (linkBox.bottom > listBox.bottom) list.scrollTop += linkBox.bottom - listBox.bottom;
  }

  function scheduleUpdate() {
    if (!frame) frame = requestAnimationFrame(updateActiveVersion);
  }

  function refresh() {
    releases = Array.from(list.querySelectorAll('a[href^="#"]'), link => ({
      link,
      article: document.getElementById(decodeURIComponent(link.hash.slice(1)))
    }));
    scheduleUpdate();
  }

  document.addEventListener('scroll', scheduleUpdate, { passive: true });
  document.addEventListener('scrollend', scheduleUpdate);
  document.addEventListener('site-language-change', scheduleUpdate);
  window.addEventListener('hashchange', scheduleUpdate);
  window.addEventListener('resize', scheduleUpdate);
  refresh();
  return refresh;
}

function copyReleaseNote(node, sourceUrl) {
  if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.data);
  if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml') return null;

  const tag = node.tagName;
  if (!releaseHeadings.test(tag) && !releaseNoteElements.has(tag)) return null;

  let linkUrl;
  if (tag === 'A') {
    const href = node.getAttribute('href');
    try {
      const url = href && new URL(href, sourceUrl);
      if (url && (url.protocol === 'https:' || url.protocol === 'http:')) linkUrl = url;
    } catch {
      // Keep the label of a malformed link.
    }
  }
  const element = document.createElement(
    releaseHeadings.test(tag) ? 'h3' : tag === 'A' && !linkUrl ? 'span' : tag.toLowerCase()
  );
  if (linkUrl) {
    element.href = linkUrl.href;
    updateExternalLink(element);
  }
  for (const child of node.childNodes) {
    const copy = copyReleaseNote(child, sourceUrl);
    if (copy) element.append(copy);
  }
  return element;
}

function readChangedSection(html, sourceUrl) {
  const notes = document.createDocumentFragment();
  if (typeof html !== 'string') return notes;

  // Parse inertly so the heading wrappers survive. Only copy allowed nodes.
  const template = document.createElement('template');
  template.innerHTML = html;
  const heading = Array.from(template.content.querySelectorAll('h1,h2,h3,h4,h5,h6')).find(element =>
    /^what['’]?s changed:?$/i.test(element.textContent.trim())
  );
  if (!heading) return notes;

  const start = heading.parentElement?.matches('.markdown-heading') ? heading.parentElement : heading;
  for (let node = start.nextElementSibling; node; node = node.nextElementSibling) {
    const title = node.matches('.markdown-heading') ? node.firstElementChild : node;
    if (title && releaseHeadings.test(title.tagName) && title.tagName <= heading.tagName) break;
    const copy = copyReleaseNote(node, sourceUrl);
    if (copy) notes.append(copy);
  }
  return notes;
}

function readMarkdownChanges(markdown) {
  const list = document.createElement('ul');
  if (typeof markdown !== 'string') return list;
  const section = markdown.split(/^#+\s+what['’]?s changed:?\s*$/im)[1];
  for (const line of section?.split(/\r?\n/) ?? []) {
    if (/^#+\s/.test(line)) break;
    if (!line.trim()) continue;
    const item = document.createElement('li');
    item.textContent = line.trim().replace(/^[-*+]\s+/, '');
    list.append(item);
  }
  return list;
}

async function fetchReleases() {
  const key = 'fora-release-history-v1';
  try {
    const response = await fetch(releaseApi + '?per_page=100', {
      headers: { Accept: 'application/vnd.github.html+json' },
      cache: 'no-cache',
      signal: AbortSignal.timeout?.(12000)
    });
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data) && data.length) {
        // Avoid caching package metadata and draft releases.
        const releases = data.filter(item => item && !item.draft).map(
          ({ tag_name, name, published_at, prerelease, body_html, body }) =>
            ({ tag_name, name, published_at, prerelease, body_html, body })
        );
        try {
          localStorage.setItem(key, JSON.stringify(releases));
        } catch {
          // Storage may be disabled or full.
        }
        return releases;
      }
    }
  } catch {
    // Network failures and rate limits both fall back to the last successful response.
  }
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

async function loadReleaseHistory() {
  const releases = await fetchReleases();
  if (!Array.isArray(releases)) return;

  const published = releases.filter(release =>
    release && !release.draft && Number.isFinite(Date.parse(release.published_at)) &&
    typeof release.tag_name === 'string' && release.tag_name.trim()
  ).sort((first, second) => Date.parse(second.published_at) - Date.parse(first.published_at));
  const currentTag = published.find(release => !release.prerelease)?.tag_name;
  const template = document.querySelector('#release-template');
  const entries = template.parentElement;
  const versions = document.querySelector('.release-index ul');
  const knownTags = new Set(Array.from(entries.querySelectorAll('article[id]'), article => article.id));
  const newEntries = document.createDocumentFragment();
  const newVersions = document.createDocumentFragment();
  const updateLanguages = [];
  let currentMoved = false;
  let requestedVersion;

  for (const release of published) {
    const tag = release.tag_name;
    if (knownTags.has(tag)) continue;
    knownTags.add(tag);

    const article = template.content.firstElementChild.cloneNode(true);
    article.id = tag;
    const heading = article.querySelector('h2');
    heading.id = 'title-' + tag;
    heading.textContent = (typeof release.name === 'string' && release.name.trim()) || tag;
    article.setAttribute('aria-labelledby', heading.id);

    const versionItem = document.createElement('li');
    const versionLink = document.createElement('a');
    versionLink.href = '#' + encodeURIComponent(tag);
    versionLink.textContent = tag;
    versionItem.append(versionLink);
    if (versionLink.hash === location.hash) requestedVersion = versionLink;

    const prerelease = article.querySelector('[data-i18n="release.prerelease"]');
    const current = article.querySelector('.release-current');
    const download = article.querySelector('.button');
    const source = article.querySelector('.text-link');
    source.href = releasePage + 'tag/' + encodeURIComponent(tag);
    updateExternalLink(source);

    const previewLabel = document.createElement('small');
    if (release.prerelease) {
      prerelease.hidden = false;
      versionLink.append(' ', previewLabel);
    }

    if (tag === currentTag) {
      current.hidden = download.hidden = false;
      currentMoved = true;
    }

    const body = article.querySelector('.release-body');
    const english = readChangedSection(release.body_html, source.href);
    if (!english.childElementCount) {
      const list = readMarkdownChanges(release.body);
      if (list.childElementCount) english.append(list);
    }
    const labels = Array.from(article.querySelectorAll('[data-i18n]'), element =>
      [element, element.textContent]
    );
    const downloadUrl = new URL(download.getAttribute('href'), location.href);
    updateLanguages.push(messages => {
      for (const [element, fallback] of labels) {
        element.textContent = messages?.[element.dataset.i18n] ?? fallback;
      }
      if (release.prerelease) previewLabel.textContent = prerelease.textContent;

      const russian = messages?.['release.notes.' + tag]?.trim();
      if (russian) {
        const list = document.createElement('ul');
        for (const line of russian.split(/\r?\n/).map(line => line.trim()).filter(Boolean)) {
          const item = document.createElement('li');
          item.textContent = line;
          list.append(item);
        }
        body.replaceChildren(list);
      } else {
        body.replaceChildren(english.cloneNode(true));
      }
      body.lang = russian ? 'ru' : 'en';
      body.hidden = !body.childElementCount;

      if (messages) downloadUrl.searchParams.set('lang', 'ru');
      else downloadUrl.searchParams.delete('lang');
      download.href = downloadUrl.href;
    });
    newVersions.append(versionItem);
    newEntries.append(article);
  }
  if (!updateLanguages.length) return;

  function localizeReleases() {
    const messages = document.documentElement.lang === 'ru' ? russianTranslations : null;
    updateLanguages.forEach(update => update(messages));
  }

  await localizationReady;
  localizeReleases();
  document.addEventListener('site-language-change', localizeReleases);
  if (currentMoved) {
    const bundledCurrent = entries.querySelector('.release-current');
    bundledCurrent.hidden = true;
    bundledCurrent.closest('article').querySelector('.button').hidden = true;
  }
  versions.prepend(newVersions);
  template.after(newEntries);

  // The target did not exist when the browser first followed the fragment.
  if (requestedVersion?.hash === location.hash) requestedVersion.click();
}
