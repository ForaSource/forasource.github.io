'use strict';

const labels = document.body.dataset;
const root = document.documentElement;
const themeButton = document.querySelector('#theme-button');

function applyTheme(theme) {
  root.dataset.theme = theme;
  setThemeColor(theme);
  themeButton.setAttribute('aria-label', theme === 'light' ? labels.showDark : labels.showLight);
  themeButton.title = themeButton.getAttribute('aria-label');
}

const releaseApi = 'https://api.github.com/repos/ForaSource/Fora.Deck/releases';
const releasePage = 'https://github.com/ForaSource/Fora.Deck/releases/';
const packagePatterns = {
  setup: /windows[-_.]x64.*setup\.exe$/i,
  portable: /windows[-_.]x64.*portable\.zip$/i,
  deb: /_amd64\.deb$/i,
  appimage: /linux.*x86[_-]64\.appimage$/i
};

function isPreviewRelease(release) {
  if (/^v?\d+\.\d+\.\d+-rc(?:\.?\d+)?(?:\+[\w.-]+)?$/i.test(release.tag_name)) return false;
  return release.prerelease || /^v?\d+\.\d+\.\d+-/.test(release.tag_name);
}

function readGitHubCache(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function saveGitHubCache(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {
    // Keep serving the response even when storage is disabled or full.
  }
}

const githubCooldown = 'fora-github-retry-at';

async function githubRequest(url, options) {
  const response = await fetch(url, options);
  if (response.status === 403 || response.status === 429) {
    const reset = response.headers.get('x-ratelimit-remaining') === '0'
      ? Number(response.headers.get('x-ratelimit-reset')) * 1000 : 0;
    const delay = Number(response.headers.get('retry-after')) || 60;
    saveGitHubCache(githubCooldown, Math.max(reset || 0, Date.now() + delay * 1000));
  }
  if (!response.ok) throw new Error('GitHub HTTP ' + response.status);
  return response;
}

async function cachedGitHub(key, load, force = false) {
  const cached = readGitHubCache(key);
  const now = Date.now();
  if (!force && cached?.expires > now) return cached;
  const fallback = { data: cached?.data, stale: true, expires: now + 60000 };
  if (readGitHubCache(githubCooldown) > now) return fallback;

  const spinner = document.createElement('span');
  spinner.className = 'github-spinner';
  spinner.setAttribute('role', 'status');
  const label = () => spinner.setAttribute('aria-label',
    root.lang === 'ru' ? russianTranslations['github.loading'] : 'Loading from GitHub');
  label();
  document.addEventListener('site-language-change', label);
  document.body.append(spinner);
  try {
    const data = await load();
    if (!data) throw new Error('Missing GitHub data');
    const entry = { data, expires: Date.now() + 30 * 60000 };
    saveGitHubCache(key, entry);
    return entry;
  } catch {
    saveGitHubCache(key, fallback);
    return fallback;
  } finally {
    document.removeEventListener('site-language-change', label);
    spinner.remove();
  }
}

async function fetchStableRelease() {
  const options = {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout?.(5500)
  };
  const response = await githubRequest(releaseApi + '/latest', options);
  const latest = await response.json();
  if (!latest || latest.draft) return;
  if (!isPreviewRelease(latest)) return latest;

  const history = await githubRequest(releaseApi + '?per_page=20', options);
  const releases = await history.json();
  if (!Array.isArray(releases)) return;
  return releases.filter(item => item && !item.draft && !isPreviewRelease(item) &&
    Number.isFinite(Date.parse(item.published_at)))
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0];
}

function formatPackageSizes() {
  document.querySelectorAll('[data-package-size]').forEach(label => {
    const bytes = Number(label.dataset.packageSize);
    label.hidden = !Number.isSafeInteger(bytes) || bytes <= 0;
    if (label.hidden) return;

    const [divisor, unit] = bytes >= 1_000_000 ? [1_000_000, 'megabyte']
      : bytes >= 1_000 ? [1_000, 'kilobyte'] : [1, 'byte'];
    label.textContent = new Intl.NumberFormat(root.lang, {
      style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: 1
    }).format(bytes / divisor);
  });
}

async function loadLatestRelease() {
  const version = document.querySelector('#release-version');
  try {
    const { data: release } = await cachedGitHub('fora-latest-release-v1', fetchStableRelease);
    // An older cached response must never replace the downloads bundled with the page.
    const publishedAt = Date.parse(release?.published_at);
    if (!Number.isFinite(publishedAt) || publishedAt < Date.parse(version.dataset.publishedAt) ||
        !Array.isArray(release.assets) ||
        typeof release.tag_name !== 'string' ||
        release.html_url !== releasePage + 'tag/' + release.tag_name) return;

    const packages = [...document.querySelectorAll('[data-package]')].map(link => {
      const pattern = packagePatterns[link.dataset.package];
      const asset = release.assets.find(item => pattern.test(item.name) && item.size > 0 &&
        item.browser_download_url === releasePage + 'download/' + release.tag_name + '/' + item.name);
      return { link, asset };
    });
    // Keep a consistent set of downloads while a release is still being uploaded.
    if (packages.some(entry => !entry.asset)) return;
    for (const { link, asset } of packages) {
      link.href = asset.browser_download_url;
      link.querySelector('[data-package-size]').dataset.packageSize = asset.size;
    }
    formatPackageSizes();
    version.href = release.html_url;
    version.textContent = release.tag_name;
    const stable = document.querySelector('.download-title a');
    stable.href = release.html_url;
    stable.querySelector('.version').textContent = release.tag_name;
    const checksums = document.querySelector('.download-links [download]');
    const file = release.assets.find(asset => asset.name === 'SHA256SUMS.txt' &&
      asset.browser_download_url === releasePage + 'download/' + release.tag_name + '/SHA256SUMS.txt');
    checksums.hidden = !file;
    if (file) checksums.href = file.browser_download_url;
  } catch {
    // The page includes verified download links for the packaged release.
  }
}

initializePageDots();
localizationReady.then(initializeSite);

function initializePageDots() {
  const field = document.createElement('div');
  field.className = 'page-dots';
  field.setAttribute('aria-hidden', 'true');
  const layers = [document.createElement('div'), document.createElement('div')];
  for (const layer of layers) {
    layer.className = 'page-dots-layer';
    field.append(layer);
  }
  document.body.prepend(field);

  function updateDensity() {
    const count = Math.max(12, Math.min(72, Math.round(innerWidth * innerHeight / 20_000)));
    for (const layer of layers) {
      while (layer.childElementCount > count) layer.lastElementChild.remove();
      while (layer.childElementCount < count) {
        const dot = document.createElement('span');
        dot.className = 'page-dot';
        dot.style.left = `${Math.random() * 100}%`;
        dot.style.top = `${Math.random() * 100}%`;
        dot.style.setProperty('--dot-size', `${1 + Math.random() * 1.2}px`);
        const duration = 32 + Math.random() * 34;
        dot.style.setProperty('--dot-duration', `${duration}s`);
        dot.style.setProperty('--dot-delay', `${-Math.random() * duration}s`);
        for (const step of [1, 2, 3]) {
          const angle = Math.random() * 2 * Math.PI;
          const distance = 7 + Math.random() * 11;
          const x = Math.cos(angle) * distance;
          const y = Math.sin(angle) * distance;
          dot.style.setProperty(`--dot-step-${step}`, `${x}px ${y}px`);
        }
        layer.append(dot);
      }
    }
  }

  updateDensity();
  window.addEventListener('resize', updateDensity, { passive: true });

  const pointerMotion = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)');
  let frame = 0;
  window.addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
    if (pointerType !== 'mouse' || !pointerMotion.matches) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      field.style.setProperty('--dots-x', `${(clientX / innerWidth - .5) * 36}px`);
      field.style.setProperty('--dots-y', `${(clientY / innerHeight - .5) * 36}px`);
    });
  }, { passive: true });

  function resetPointer() {
    cancelAnimationFrame(frame);
    field.style.removeProperty('--dots-x');
    field.style.removeProperty('--dots-y');
  }

  root.addEventListener('pointerleave', resetPointer);
  window.addEventListener('blur', resetPointer);
  pointerMotion.addEventListener('change', resetPointer);
}

function initializeHeader() {
  const header = document.querySelector('.site-header');
  const nav = header.querySelector('.page-nav');
  const toggle = header.querySelector('.nav-toggle');
  const language = header.querySelector('.language-trigger');
  const options = header.querySelector('.language-options');
  let active;

  function showMenu(button) {
    active = button;
    toggle.setAttribute('aria-expanded', button === toggle);
    language.setAttribute('aria-expanded', button === language);
    nav.classList.toggle('is-open', button === toggle);
    options.hidden = button !== language;
  }

  for (const button of [toggle, language]) {
    button.addEventListener('click', () => showMenu(active === button ? null : button));
  }
  for (const event of ['pointerdown', 'focusin']) {
    document.addEventListener(event, e => {
      if (active && !header.contains(e.target)) showMenu(null);
    });
  }
  header.addEventListener('click', e => {
    if (options.contains(e.target)) language.focus();
    if (e.target.closest('a, .theme-switch, .language-options')) showMenu(null);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && active) {
      active.focus();
      showMenu(null);
    }
  });
}

function initializeSite() {
  const copyrightYear = document.querySelector('[data-copyright-year]');
  if (copyrightYear) {
    const firstYear = Number(copyrightYear.textContent);
    const currentYear = new Date().getFullYear();
    if (currentYear > firstYear) copyrightYear.textContent = `${firstYear}–${currentYear}`;
  }

  initializeHeader();
  applyTheme(root.dataset.theme);
  formatPackageSizes();
  document.addEventListener('site-language-change', () => {
    applyTheme(root.dataset.theme);
    formatPackageSizes();
  });
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(theme);
    try {
      localStorage.setItem('fora-site-theme', theme);
    } catch {
      // The active page can still change themes without persistent storage.
    }
  });

  if (document.querySelector('#release-version')) loadLatestRelease();
}
