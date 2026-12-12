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
  const [tip, feedback] = demo.querySelectorAll('.demo-tip span');
  let filter = 'all';
  let timeout;

  function refresh() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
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
        if (!term.startsWith('#')) return keywords.includes(term);
        return tags.some(tag => {
          const option = picker.querySelector('[value="' + tag + '"]');
          return [tag, option.label.toLowerCase(), option.dataset.keyword].some(value => value.startsWith(term.slice(1)));
        });
      });
      app.hidden = !matches || !(filter === 'all' || tags.includes(filter) || (filter === 'favorites' && favorite));
    }
    empty.hidden = [...apps].some(app => !app.hidden);
    empty.querySelector('p').hidden = !search.value;
    empty.querySelector('.empty-favorites').hidden = !!search.value;
  }

  function resetSearch(value) {
    search.value = value;
    results.scrollTop = 0;
    refresh();
  }

  function selectFilter(value) {
    filter = value;
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);
    picker.value = filter === 'favorites' ? 'all' : filter;
    picker.parentElement.classList.toggle('is-current', picker.value !== 'all');
    resetSearch('');
  }

  for (const button of filters) button.addEventListener('click', () => selectFilter(button.dataset.filter));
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
  document.addEventListener('site-language-change', refresh);
  refresh();
}

function initializeMedia() {
  const film = document.querySelector('video');
  const player = film.closest('dialog');
  const frame = document.querySelector('.zoom-frame');
  const viewer = frame.closest('dialog');
  const zoomButton = viewer.querySelector('.slide-controls button');
  const gallery = document.querySelector('#gallery');
  const preview = gallery.querySelector('.gallery-preview');
  const expandView = gallery.querySelector('.expand-view');
  const slides = [...preview.querySelectorAll('[data-view]')];
  const block = preview.querySelector('.deck-stage');
  const enlarged = deckPreview.attach(frame, frame.querySelector('.deck-stage'));
  const topics = gallery.querySelectorAll('.topic button');
  const rotation = gallery.querySelector('.rotation');
  let automatic = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (!automatic || document.hidden || player.open || viewer.open || !film.paused ||
        gallery.matches(':hover, :focus-within')) return;
    timer = setTimeout(() => show(index + 1), 15000);
  }

  function setRotation() {
    rotation.setAttribute('aria-label', automatic ? labels.pause : labels.resume);
    rotation.querySelector('path').setAttribute('d', automatic ? 'M8 5v14M16 5v14' : 'M6 4l13 8-13 8Z');
    schedule();
  }

  function zoom(enabled) {
    frame.dataset.zoom = enabled;
    enlarged.fit();
    const label = enabled ? labels.fit : labels.zoom;
    zoomButton.setAttribute('aria-label', label);
    frame.querySelector('button').setAttribute('aria-label', viewer.getAttribute('aria-label') + ': ' + label);
    if (!enabled) frame.scrollTo(0, 0);
  }

  function expand(topic) {
    for (const button of topics) {
      const id = button.getAttribute('aria-controls');
      button.setAttribute('aria-expanded', id === topic);
      document.getElementById(id).hidden = id !== topic;
    }
  }

  function show(next) {
    index = (next + slides.length) % slides.length;
    const slide = slides[index];
    const title = slide.dataset.label.replace(/^Fora\.Deck: /, '');
    deckPreview.showBlock(block, slide.dataset.view);
    if (viewer.open) enlarged.show(slide);
    expandView.setAttribute('aria-label', labels.open + ': ' + title);
    viewer.setAttribute('aria-label', title);
    for (const container of [gallery, viewer]) {
      container.querySelector('.slide-name').textContent = title;
      container.querySelector('.slide-count').textContent = String(index + 1).padStart(2, '0') + ' / ' + slides.length;
    }
    zoom(false);
    expand(slide.dataset.topic);
    schedule();
  }

  for (const button of topics) {
    button.addEventListener('click', () => {
      const id = button.getAttribute('aria-controls');
      const target = slides.findIndex(slide => slide.dataset.topic === id);
      if (target < 0 || slides[index].dataset.topic === id) {
        expand(button.getAttribute('aria-expanded') === 'true' ? null : id);
      } else {
        show(target);
      }
    });
  }

  for (const container of [gallery.querySelector('.gallery-carousel'), viewer]) {
    const controls = container.querySelector('.slide-controls');
    controls.querySelector('[data-prev]').addEventListener('click', () => show(index - 1));
    controls.querySelector('[data-next]').addEventListener('click', () => show(index + 1));
    container.addEventListener('keydown', e => {
      if (e.target.closest('input, select, textarea')) return;
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      show(index + (e.key === 'ArrowLeft' ? -1 : 1));
    });

    let start;
    const surface = container === viewer ? frame : preview;
    surface.addEventListener('touchstart', e => {
      start = !e.target.closest('input') && e.touches.length === 1 && frame.dataset.zoom !== 'true' ? e.touches[0] : null;
    }, { passive: true });
    surface.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(48, 1.5 * Math.abs(dy))) {
        if (e.cancelable) e.preventDefault();
        show(index + (dx < 0 ? 1 : -1));
      }
    });
  }

  for (const dialog of [player, viewer]) {
    dialog.querySelector('.close-modal').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', e => {
      if (e.target === dialog || e.target === frame) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (dialog === player) film.pause();
      else zoom(false);
      schedule();
    });
  }
  document.querySelector('.play-button').addEventListener('click', () => {
    player.showModal();
    schedule();
    film.play().catch(() => { /* Native controls remain available. */ });
  });
  expandView.addEventListener('click', () => {
    viewer.showModal();
    enlarged.show(slides[index]);
    enlarged.fit();
    schedule();
  });
  for (const button of [zoomButton, frame.querySelector('button')]) {
    button.addEventListener('click', () => zoom(frame.dataset.zoom !== 'true'));
  }
  rotation.addEventListener('click', () => {
    automatic = !automatic;
    setRotation();
  });
  for (const event of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) {
    gallery.addEventListener(event, () => queueMicrotask(schedule));
  }
  film.addEventListener('play', schedule);
  film.addEventListener('pause', schedule);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('site-language-change', () => {
    setRotation();
    show(index);
  });
  show(0);
  setRotation();
}
