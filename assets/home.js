'use strict';

localizationReady.then(() => {
  initializeDemo();
  initializeMedia();
});

function initializeDemo() {
  const demo = document.querySelector('.demo');
  const search = demo.querySelector('input');
  const clear = demo.querySelector('.demo-search button');
  const picker = demo.querySelector('select');
  const filters = demo.querySelectorAll('[data-filter]');
  const views = demo.querySelectorAll('.demo-view button');
  const results = demo.querySelector('.demo-apps');
  const apps = results.querySelectorAll('[data-tags]');
  const empty = results.querySelector('.demo-empty');
  const workspace = results.querySelector('.demo-workspace');
  const examples = document.querySelectorAll('[data-query]');
  const workspaceQuery = document.querySelector('[data-query="workspace"] code');
  const matchesLabel = document.querySelector('.demo-count');
  const [tip, feedback] = demo.querySelectorAll('.demo-tip span');
  let filter = 'all';
  let timeout;

  function refresh() {
    const query = search.value.toLowerCase().trim();
    const terms = query.split(/\s+/);
    const workspaceSearch = query.startsWith('@');
    const foundWorkspace = workspaceSearch && workspaceQuery.textContent.startsWith(query);
    const tagsByName = new Map();
    for (const option of picker.options) {
      for (const name of [option.value, option.label.toLowerCase(), option.dataset.keyword]) {
        tagsByName.set(name, option.value);
      }
    }
    let total = 0;
    for (const button of examples) {
      button.setAttribute('aria-pressed', filter === 'all' && button.querySelector('code').textContent === query);
    }
    clear.hidden = !search.value;
    demo.querySelector('kbd').hidden = !clear.hidden;
    for (const app of apps) {
      const favorite = app.getAttribute('aria-pressed') === 'true';
      const name = app.textContent.trim();
      app.title = (favorite ? labels.remove : labels.add) + ': ' + name;
      app.querySelector('.app-star').setAttribute('fill', favorite ? 'currentColor' : 'none');
      const keywords = (name + ' ' + (app.dataset.alias || '')).toLowerCase();
      const tags = app.dataset.tags.split(' ');
      const matches = terms.every(term => {
        if (term.startsWith('-#')) return !tags.includes(tagsByName.get(term.slice(2)));
        if (term.startsWith('#')) return tags.includes(tagsByName.get(term.slice(1)));
        return keywords.includes(term);
      });
      app.hidden = !matches || !(filter === 'all' || tags.includes(filter) || (filter === 'favorites' && favorite));
      if (!app.hidden) total++;
    }
    workspace.hidden = !foundWorkspace;
    demo.classList.toggle('workspace-search', workspaceSearch);
    matchesLabel.textContent = matchesLabel.dataset.label + ' ' +
      (workspaceSearch ? Number(foundWorkspace) + ' / 1' : total + ' / ' + apps.length);
    empty.hidden = total > 0 || foundWorkspace;
    empty.querySelector('p').hidden = !search.value;
    empty.querySelector('.empty-favorites').hidden = !!search.value;
  }

  function resetSearch(value) {
    search.value = value;
    results.scrollTop = 0;
    refresh();
  }

  function selectFilter(value, query = '') {
    filter = value;
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);
    picker.value = filter === 'favorites' ? 'all' : filter;
    picker.parentElement.classList.toggle('is-current', picker.value !== 'all');
    resetSearch(query);
  }

  for (const button of examples) button.addEventListener('click', () => {
    const selected = button.getAttribute('aria-pressed') === 'true';
    selectFilter('all', selected ? '' : button.querySelector('code').textContent);
    const firstResults = results.getBoundingClientRect();
    if (demo.getBoundingClientRect().top > button.getBoundingClientRect().bottom &&
        firstResults.top + Math.min(175, firstResults.height) > innerHeight) {
      button.closest('.sample-queries').scrollIntoView({ block: 'start' });
    }
  });
  for (const button of filters) button.addEventListener('click', () => {
    const selectedTag = filter === button.dataset.filter && button.closest('.demo-tags');
    selectFilter(selectedTag ? 'all' : button.dataset.filter);
  });
  picker.addEventListener('change', () => selectFilter(picker.value));
  views.forEach((button, index) => button.addEventListener('click', () => {
    for (const view of views) view.setAttribute('aria-pressed', view === button);
    results.classList.toggle('as-list', index === 1);
    results.scrollTop = 0;
  }));
  for (const app of apps) {
    app.addEventListener('click', () => {
      const add = app.getAttribute('aria-pressed') !== 'true';
      app.setAttribute('aria-pressed', add);
      feedback.textContent = (add ? labels.added : labels.removed) + ': ' + app.textContent.trim();
      tip.hidden = true;
      feedback.hidden = false;
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        tip.hidden = false;
        feedback.hidden = true;
      }, 2200);
      refresh();
      if (app.hidden) (results.querySelector('[data-tags]:not([hidden])') || empty.querySelector('button')).focus();
    });
  }
  empty.querySelector('button').addEventListener('click', () => {
    selectFilter('all');
    search.focus();
  });
  search.addEventListener('input', () => {
    results.scrollTop = 0;
    refresh();
  });
  search.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && !workspace.hidden) {
      event.preventDefault();
      workspace.querySelector('a').click();
    }
  });
  clear.addEventListener('click', () => {
    resetSearch('');
    search.focus();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && e.target === search) resetSearch('');
    if (!(e.ctrlKey || e.metaKey) || e.code !== 'KeyK' || document.querySelector('dialog[open]')) return;
    const box = search.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) return;
    e.preventDefault();
    search.focus();
    search.select();
  });
  document.addEventListener('site-language-change', () => {
    const active = [...examples].find(button => button.getAttribute('aria-pressed') === 'true');
    if (active) search.value = active.querySelector('code').textContent;
    refresh();
  });
  refresh();
}

function initializeMedia() {
  const film = document.querySelector('video');
  const player = film.closest('dialog');
  const gallery = document.querySelector('#gallery');
  const stage = gallery.querySelector('.deck-stage');
  const topics = gallery.querySelectorAll('.topic button');
  const rotation = gallery.querySelector('.rotation');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let automatic = !reducedMotion.matches;
  let visible = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (!automatic || !visible || document.hidden || player.open || !film.paused ||
        gallery.matches(':hover, :focus-within')) return;
    timer = setTimeout(() => carousel.next(), 15000);
  }

  function setRotation() {
    rotation.setAttribute('aria-label', automatic ? labels.pause : labels.resume);
    rotation.querySelector('path').setAttribute('d', automatic ? 'M8 5v14M16 5v14' : 'M6 4l13 8-13 8Z');
    schedule();
  }

  function expand(topic) {
    for (const button of topics) {
      const id = button.getAttribute('aria-controls');
      button.setAttribute('aria-expanded', id === topic);
      document.getElementById(id).hidden = id !== topic;
    }
  }

  const carousel = createCarousel(gallery.querySelector('.gallery-carousel'), slide => {
    deckPreview.showBlock(stage, slide.dataset.view);
    expand(slide.dataset.topic);
    schedule();
  });
  const workspaceSlide = gallery.querySelector('[data-view="workspaces"]');
  document.querySelector('.demo-workspace a').addEventListener('click', () => {
    carousel.selectTopic(workspaceSlide.dataset.topic);
  });
  for (const button of topics) {
    button.addEventListener('click', () => {
      const id = button.getAttribute('aria-controls');
      if (carousel.current.dataset.topic === id) {
        expand(button.getAttribute('aria-expanded') === 'true' ? null : id);
      } else {
        carousel.selectTopic(id);
      }
    });
  }

  player.querySelector('.close-modal').addEventListener('click', () => player.close());
  player.addEventListener('click', e => {
    if (e.target === player) player.close();
  });
  player.addEventListener('close', () => {
    film.pause();
    schedule();
  });
  function localizeMedia() {
    const url = new URL('./assets/media/demo-' + root.lang + '.mp4', document.baseURI);
    if (film.src !== url.href) film.src = url.href;
    player.querySelector('[download]').href = url.href;
    setRotation();
  }

  document.querySelector('[data-play-overview]').addEventListener('click', () => {
    player.showModal();
    schedule();
    film.play().catch(() => { /* Native controls remain available. */ });
  });
  rotation.addEventListener('click', () => {
    automatic = !automatic;
    setRotation();
  });
  for (const event of ['pointerenter', 'focusin']) {
    gallery.addEventListener(event, () => clearTimeout(timer));
  }
  for (const event of ['pointerleave', 'focusout']) {
    // Let the browser update :hover and :focus-within before checking for idle time.
    gallery.addEventListener(event, () => requestAnimationFrame(schedule));
  }
  film.addEventListener('play', schedule);
  film.addEventListener('pause', schedule);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      automatic = false;
      setRotation();
    }
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(gallery.querySelector('.gallery-carousel'));
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('site-language-change', localizeMedia);
  localizeMedia();
}
