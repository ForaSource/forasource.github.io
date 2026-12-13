'use strict';

localizationReady.then(() => {
  const repository = 'ForaSource/Fora.Deck.Plugins';
  const search = document.querySelector('.market-search input');
  const filters = document.querySelectorAll('[data-filter]');
  const languages = document.querySelectorAll('button[data-kind]');
  const guide = document.querySelector('#trust-guide');
  const toggle = document.querySelector('[aria-controls="trust-guide"]');
  const grid = document.querySelector('.market-grid');
  const template = document.querySelector('#plugin-card');
  const empty = document.querySelector('.market-empty');
  const notice = document.querySelector('.market-notice');
  const retry = notice.querySelector('button');
  let catalog = pluginSnapshot;
  let category = 'all';
  let kind = 'all';
  let status = '';

  const russian = () => document.documentElement.lang === 'ru';
  const t = (key, fallback) => russian() ? russianTranslations['market.' + key] ?? fallback : fallback;
  const text = value => typeof value === 'string' ? value.trim() : '';
  const badges = {
    official: 'Official',
    trusted: 'Trusted',
    reviewed: 'Reviewed by developers',
    unknown: 'Unverified'
  };

  function card(plugin) {
    const article = template.content.firstElementChild.cloneNode(true);
    const name = (russian() && plugin.name_ru) || plugin.name;
    const description = (russian() && plugin.description_ru) || plugin.description;
    // Match Fora.Deck's registry labels. Missing attribution is shown explicitly.
    const trust = !plugin.author ? 'unknown' : plugin.author.toLowerCase() === 'forasource'
      ? 'official' : plugin.kind === 'js' ? 'trusted' : 'reviewed';
    const icon = plugin.theme_name ? 'palette' : 'plugin';
    article.dataset.kind = plugin.kind;
    article.dataset.trust = trust;
    article.querySelector('.plugin-icon use').setAttribute('href', '#' + icon);
    article.querySelector('.plugin-icon').setAttribute('aria-label',
      plugin.theme_name ? t('theme', 'Theme') : t('extension', 'Extension'));
    article.querySelector('.plugin-badge use').setAttribute('href', trust === 'unknown' ? '#unknown' : '#shield');
    article.querySelector('.plugin-badge span').textContent = t(trust, badges[trust]);
    article.querySelector('h2').textContent = name;
    const author = plugin.author ? t('by', 'By ') + plugin.author : t('anonymous', 'Author unknown');
    const language = plugin.kind === 'js' ? 'JS'
      : plugin.sourceOnly ? t('source', 'C++ · source only') : 'C++';
    article.querySelector('.plugin-author').textContent = [language, author, 'v' + plugin.version].join(' · ');
    article.querySelector('.plugin-description').textContent = description || t('noDescription', 'See the README on GitHub.');
    const link = article.querySelector('a');
    link.href = 'https://github.com/' + repository + '/tree/main/plugins/' + plugin.id;
    link.setAttribute('aria-label', 'GitHub · ' + name);
    return article;
  }

  function render() {
    const query = search.value.toLowerCase().trim();
    const matches = catalog.filter(plugin => [plugin.id, plugin.author, plugin.name, plugin.name_ru,
      plugin.description, plugin.description_ru].join(' ').toLowerCase().includes(query));
    const byCategory = (item, value) => value === 'all' || value === (item.theme_name ? 'themes' : 'extensions');
    const selectedKind = matches.filter(item => kind === 'all' || item.kind === kind);
    const selectedCategory = matches.filter(item => byCategory(item, category));
    for (const button of filters) {
      button.setAttribute('aria-pressed', button.dataset.filter === category);
      button.lastElementChild.textContent = selectedKind.filter(item => byCategory(item, button.dataset.filter)).length;
    }
    for (const button of languages) {
      button.setAttribute('aria-pressed', button.dataset.kind === kind);
      if (button.dataset.kind !== 'all') {
        button.lastElementChild.textContent = selectedCategory.filter(item => item.kind === button.dataset.kind).length;
      }
    }
    const visible = selectedKind.filter(item => byCategory(item, category));
    const focusedLink = grid.contains(document.activeElement) && document.activeElement.href;
    grid.replaceChildren(...visible.map(card));
    if (focusedLink) {
      const link = Array.from(grid.querySelectorAll('a')).find(item => item.href === focusedLink);
      (link || search).focus();
    }
    empty.hidden = visible.length > 0;
    notice.hidden = !status;
    notice.querySelector('span').textContent = status === 'partial'
      ? t('partial', 'Some plugins could not be loaded.')
      : t('offline', 'GitHub is unavailable. Showing the bundled catalog.');
  }

  async function fetchText(url, signal) {
    const request = url.startsWith('https://api.github.com/') ? githubRequest : fetch;
    const response = await request(url, { signal, credentials: 'omit' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.text();
  }

  async function readPlugin(folder, files, revision, signal) {
    const id = folder.path.slice('plugins/'.length);
    const bundled = pluginSnapshot.find(item => item.id === id && item.sha === folder.sha);
    if (bundled) return bundled;

    const base = 'https://raw.githubusercontent.com/' + repository + '/' + revision + '/' + folder.path + '/';
    const has = name => files.has(folder.path + '/' + name);
    const sourceOnly = has('manifest.json.in');
    if (sourceOnly === has('manifest.json') || !has('README.md') || !has('LICENSE')) {
      throw new Error('Incomplete package');
    }
    const manifest = JSON.parse(await fetchText(base + (sourceOnly ? 'manifest.json.in' : 'manifest.json'), signal));
    const validEntry = manifest.kind === 'cpp'
      ? (sourceOnly ? has('CMakeLists.txt') : has('plugin.dll') || has('plugin.so'))
      : manifest.kind === 'js' && !sourceOnly && has('main.js');
    if (manifest.id !== id || !text(manifest.name) || !text(manifest.version) || !validEntry) {
      throw new Error('Invalid manifest');
    }

    let author = text(manifest.author);
    let description = text(manifest.description);
    if (!author || !description) {
      const readme = await fetchText(base + 'README.md', signal);
      author ||= text(readme.match(/^\|\s*Author\s*\|\s*([^|\r\n]+)\|/im)?.[1]);
      description ||= readme.split('\n').map(text).find(line => line && !/^[#|]/.test(line));
    }
    return {
      id, author, description, sourceOnly, kind: manifest.kind, version: manifest.version,
      name: manifest.name, name_ru: text(manifest.name_ru), theme_name: text(manifest.theme_name),
      description_ru: text(manifest.description_ru)
    };
  }

  async function fetchCatalog() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const url = 'https://api.github.com/repos/' + repository + '/git/trees/main?recursive=1';
      const index = JSON.parse(await fetchText(url, controller.signal));
      if (index.truncated !== false || !/^[a-f0-9]{40}$/.test(index.sha) || !Array.isArray(index.tree)) {
        throw new Error('Incomplete registry');
      }
      const folders = index.tree.filter(item => item.type === 'tree' &&
        /^plugins\/[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(item.path));
      const files = new Set(index.tree.filter(item => item.type === 'blob').map(item => item.path));
      const results = await Promise.allSettled(folders.map(folder => readPlugin(folder, files, index.sha, controller.signal)));
      const next = results.filter(result => result.status === 'fulfilled').map(result => result.value);
      if (!next.length && folders.length) throw new Error('No readable plugins');
      return { plugins: next, partial: next.length !== folders.length };
    } finally {
      clearTimeout(timeout);
    }
  }

  async function refresh(force = false) {
    if (retry.getAttribute('aria-disabled') === 'true') return;
    retry.setAttribute('aria-disabled', 'true');
    const { data, stale } = await cachedGitHub('fora-plugins-v1', fetchCatalog, force);
    retry.removeAttribute('aria-disabled');
    catalog = Array.isArray(data?.plugins) ? data.plugins : pluginSnapshot;
    status = stale ? 'offline' : data?.partial ? 'partial' : '';
    if (!status && document.activeElement === retry) search.focus();
    render();
  }

  toggle.addEventListener('click', () => {
    guide.hidden = !guide.hidden;
    toggle.setAttribute('aria-expanded', !guide.hidden);
  });
  search.addEventListener('input', render);
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    render();
  }));
  languages.forEach(button => button.addEventListener('click', () => {
    kind = button.dataset.kind;
    render();
  }));
  empty.querySelector('button').addEventListener('click', () => {
    search.value = '';
    category = 'all';
    kind = 'all';
    render();
    search.focus();
  });
  retry.addEventListener('click', () => refresh(true));
  document.addEventListener('site-language-change', render);
  render();
  refresh();
});
