'use strict';

const labels = document.body.dataset;
const root = document.documentElement;
const themeButton = document.querySelector('#theme-button');
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeColor.content = theme === 'light' ? '#F4F5F7' : '#191B20';
  themeButton.setAttribute('aria-label', theme === 'light' ? labels.showDark : labels.showLight);
  themeButton.title = themeButton.getAttribute('aria-label');
}

const releaseApi = 'https://api.github.com/repos/ForaSource/Fora.Deck/releases/latest';
const releasePage = 'https://github.com/ForaSource/Fora.Deck/releases/';
const packagePatterns = {
  setup: /windows[-_.]x64.*setup\.exe$/i,
  portable: /windows[-_.]x64.*portable\.zip$/i,
  deb: /_amd64\.deb$/i,
  appimage: /linux.*x86[_-]64\.appimage$/i
};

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
    const response = await fetch(releaseApi, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout?.(5500)
    });
    if (!response.ok) return;
    const release = await response.json();
    if (release.draft || release.prerelease || !Array.isArray(release.assets) ||
        typeof release.tag_name !== 'string' ||
        typeof release.html_url !== 'string' || !release.html_url.startsWith(releasePage + 'tag/')) return;

    document.querySelectorAll('[data-package]').forEach(link => {
      const pattern = packagePatterns[link.dataset.package];
      const asset = release.assets.find(item => pattern.test(item.name) &&
        typeof item.browser_download_url === 'string' &&
        item.browser_download_url.startsWith(releasePage + 'download/'));
      link.href = asset ? asset.browser_download_url : release.html_url;
      link.hidden = !asset;
      link.querySelector('[data-package-size]').dataset.packageSize = asset?.size ?? '';
    });
    formatPackageSizes();
    version.href = release.html_url;
    version.textContent = release.tag_name;
    const notes = document.querySelector('#release-notes');
    if (release.tag_name !== notes.dataset.releaseTag) {
      notes.href = release.html_url;
      updateExternalLink(notes);
    }
  } catch {
    // The page includes verified download links for the packaged release.
  }
}

initializeSiteMenu();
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

function initializeSiteMenu() {
  const menu = document.querySelector('#site-menu');
  if (!menu || !('popover' in HTMLElement.prototype)) return;

  const toggle = document.querySelector('#site-menu-toggle');
  const compact = matchMedia('(max-width: 42rem)');
  const header = menu.closest('.site-header');
  header.classList.add('has-site-popover');

  function updateMenu() {
    const menuHasFocus = menu.contains(document.activeElement);
    menu.toggleAttribute('popover', compact.matches);
    if (!compact.matches && document.activeElement === toggle) menu.querySelector('a').focus();
    toggle.hidden = !compact.matches;
    if (compact.matches && menuHasFocus) toggle.focus();
  }

  compact.addEventListener('change', updateMenu);
  updateMenu();
  menu.addEventListener('click', event => {
    if (event.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover();
  });
}

function initializeSite() {
  applyTheme(root.dataset.theme);
  formatPackageSizes();
  document.addEventListener('site-language-change', () => {
    applyTheme(root.dataset.theme);
    formatPackageSizes();
  });
  const gallery = document.querySelector('.media-gallery');
  const updateGalleryTheme = gallery && initializeGallery(gallery);
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(theme);
    updateGalleryTheme?.();
    try {
      localStorage.setItem('fora-site-theme', theme);
    } catch {
      // The active page can still change themes without persistent storage.
    }
  });

  initializeFeatureArt();
  if (document.querySelector('#release-version') && location.protocol !== 'file:') loadLatestRelease();
}

function initializeGallery(gallery) {
  const track = gallery.querySelector('.gallery-track');
  const allSlides = Array.from(track.querySelectorAll('.gallery-slide'));
  const allMarkers = Array.from(gallery.querySelectorAll('[data-slide-to]'));
  const counter = gallery.querySelector('[data-gallery-count]');
  const total = gallery.querySelector('.counter-total');
  const status = gallery.querySelector('[data-gallery-status]');
  const rotation = gallery.querySelector('[data-gallery-rotation]');
  const rotationIcon = rotation.querySelector('path');
  const film = gallery.querySelector('video');
  const playButton = gallery.querySelector('[data-play-film]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rotationDelay = 15000;
  const formatNumber = number => String(number).padStart(2, '0');
  let slides = [];
  let markers = [];
  let active = 0;
  let settled = 0;
  let parked = null;
  let pending = null;
  let frame = 0;
  let parkingFrame = 0;
  let settleTimer;
  let rotationTimer;
  let allowRotation = !reducedMotion.matches;
  let hoveringTrack = false;

  function slideOffset(slide) {
    return track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
  }

  function nearestSlide() {
    const edge = track.getBoundingClientRect().left;
    let closest = 0;
    let distance = Infinity;
    slides.forEach((slide, index) => {
      const offset = Math.abs(slide.getBoundingClientRect().left - edge);
      if (offset < distance) {
        closest = index;
        distance = offset;
      }
    });
    return closest;
  }

  function rotationAvailable() {
    return allowRotation && film.paused && !document.hidden &&
      !hoveringTrack && !track.matches(':focus-visible') &&
      !track.querySelector(':focus-visible') && pending === null;
  }

  function scheduleRotation() {
    clearTimeout(rotationTimer);
    if (!rotationAvailable()) return;
    rotationTimer = setTimeout(() => {
      if (rotationAvailable()) stepBy(1, true);
    }, rotationDelay);
  }

  function syncRotationButton() {
    const label = allowRotation ? rotation.dataset.pauseLabel : rotation.dataset.resumeLabel;
    rotation.setAttribute('aria-label', label);
    rotation.title = label;
    rotationIcon.setAttribute('d', allowRotation ? 'M9 6v12m6-12v12' : 'm9 5 11 7-11 7z');
  }

  function releaseParking() {
    cancelAnimationFrame(parkingFrame);
    parkingFrame = 0;
    track.classList.remove('gallery-repositioning');
  }

  function parkAround(index) {
    if (parked === index || slides.length < 3) return;
    parked = index;
    track.classList.add('gallery-repositioning');
    const first = (index - 1 + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.style.order = (position - first + slides.length) % slides.length;
    });
    track.scrollTo({ left: slideOffset(slides[index]), behavior: 'instant' });
    // Keep the reordered track clipped through the next paint on iOS.
    parkingFrame = requestAnimationFrame(() => {
      parkingFrame = requestAnimationFrame(releaseParking);
    });
  }

  function markSlide(index) {
    if (index === active) return;
    slides[active].removeAttribute('data-active');
    markers[active].removeAttribute('aria-current');
    slides[index].setAttribute('data-active', '');
    markers[index].setAttribute('aria-current', 'true');
    counter.textContent = formatNumber(index + 1);
    active = index;
    if (!slides[index].contains(film)) film.pause();
  }

  function slideAnnouncement(index) {
    return slides[index].getAttribute('aria-label') + ' (' + (index + 1) + '/' + slides.length + ')';
  }

  function updateTheme() {
    const previous = slides[active];
    releaseParking();
    cancelAnimationFrame(frame);
    clearTimeout(settleTimer);
    frame = 0;
    pending = null;
    parked = null;

    slides = allSlides.filter(slide => !slide.dataset.galleryTheme || slide.dataset.galleryTheme === root.dataset.theme);
    markers = allMarkers.filter(marker => slides.includes(allSlides[Number(marker.dataset.slideTo)]));
    const match = slides.findIndex(slide => slide === previous ||
      (previous?.dataset.galleryTopic && slide.dataset.galleryTopic === previous.dataset.galleryTopic));
    settled = active = match < 0 ? Math.min(active, slides.length - 1) : match;

    allSlides.forEach(slide => slide.toggleAttribute('data-active', slide === slides[active]));
    allMarkers.forEach(marker => marker.removeAttribute('aria-current'));
    markers[active].setAttribute('aria-current', 'true');
    counter.textContent = formatNumber(active + 1);
    total.textContent = '/ ' + formatNumber(slides.length);
    if (previous && previous !== slides[active]) status.textContent = slideAnnouncement(active);
    parkAround(active);
    scheduleRotation();
  }

  function settle() {
    if (parkingFrame) return;
    const next = nearestSlide();
    if (pending && next !== pending.index && Math.abs(track.scrollLeft - pending.start) < 1) return;
    const announce = !pending?.automatic;
    pending = null;
    markSlide(next);
    if (next !== settled) {
      settled = next;
      if (announce) status.textContent = slideAnnouncement(next);
      parkAround(next);
    }
    scheduleRotation();
  }

  function goTo(index, automatic = false) {
    if (parkingFrame) releaseParking();
    const offset = slideOffset(slides[index]);
    if (Math.abs(track.scrollLeft - offset) < 1) {
      pending = null;
      track.scrollTo({ left: offset, behavior: 'instant' });
      settle();
      return;
    }
    clearTimeout(rotationTimer);
    pending = { index, automatic, start: track.scrollLeft };
    markSlide(index);
    track.scrollTo({ left: offset, behavior: 'auto' });
  }

  function stepBy(amount, automatic = false) {
    const index = pending?.index ?? nearestSlide();
    const next = (index + amount + slides.length) % slides.length;
    goTo(next, automatic);
  }

  const hasScrollEnd = 'onscrollend' in track;
  if (hasScrollEnd) track.addEventListener('scrollend', settle);
  track.addEventListener('scroll', () => {
    if (parkingFrame) return;
    clearTimeout(rotationTimer);
    if (!hasScrollEnd) {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, 150);
    }
    if (pending !== null || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (pending === null && !parkingFrame) markSlide(nearestSlide());
    });
  }, { passive: true });

  function releasePendingTarget() {
    pending = null;
    scheduleRotation();
  }
  track.addEventListener('pointerdown', releasePendingTarget, { passive: true });
  track.addEventListener('wheel', releasePendingTarget, { passive: true });
  track.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    hoveringTrack = true;
    scheduleRotation();
  });
  track.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    hoveringTrack = false;
    scheduleRotation();
  });
  track.addEventListener('focusin', scheduleRotation);
  track.addEventListener('focusout', () => requestAnimationFrame(scheduleRotation));

  track.addEventListener('keydown', event => {
    if (event.target !== track || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    switch (event.key) {
      case 'ArrowLeft': stepBy(-1); break;
      case 'ArrowRight': stepBy(1); break;
      case 'Home': goTo(0); break;
      case 'End': goTo(slides.length - 1); break;
      default: return;
    }
    event.preventDefault();
  });

  allMarkers.forEach(marker => marker.addEventListener('click', () => goTo(markers.indexOf(marker))));
  gallery.querySelectorAll('[data-gallery-step]').forEach(button => {
    button.addEventListener('click', () => stepBy(Number(button.dataset.galleryStep)));
  });
  rotation.addEventListener('click', () => {
    allowRotation = !allowRotation;
    syncRotationButton();
    scheduleRotation();
  });
  reducedMotion.addEventListener('change', event => {
    allowRotation = !event.matches;
    syncRotationButton();
    scheduleRotation();
  });
  document.addEventListener('visibilitychange', scheduleRotation);

  // Keep the text node that localization updates when the language changes.
  const playLabel = playButton.querySelector('[data-play-label]').firstChild;
  let playText = playLabel.data;
  const playIcon = playButton.querySelector('path');
  const playPath = playIcon.getAttribute('d');
  function updatePlaybackButton() {
    playLabel.data = film.paused ? playText : playButton.dataset.pauseLabel;
    playIcon.setAttribute('d', film.paused ? playPath : 'M9 6v12m6-12v12');
    scheduleRotation();
  }
  film.addEventListener('play', updatePlaybackButton);
  film.addEventListener('pause', updatePlaybackButton);
  film.addEventListener('ended', updatePlaybackButton);
  document.addEventListener('site-language-change', () => {
    playText = playLabel.data;
    syncRotationButton();
    updatePlaybackButton();
    status.textContent = '';
  });
  playButton.addEventListener('click', () => {
    if (!film.paused) {
      film.pause();
      return;
    }
    film.play().catch(() => {
      status.textContent = gallery.dataset.playbackError;
    });
  });

  gallery.querySelectorAll('[data-gallery-controls]').forEach(control => { control.hidden = false; });
  gallery.classList.add('gallery-ready');
  playButton.hidden = false;
  syncRotationButton();
  updateTheme();
  return updateTheme;
}

function initializeFeatureArt() {
  const pointerMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  document.querySelectorAll('.feature-visual').forEach(visual => {
    let frame = 0;

    visual.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || !pointerMotion.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = visual.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        visual.style.setProperty('--pointer-x', x * 100 + '%');
        visual.style.setProperty('--pointer-y', y * 100 + '%');
        visual.style.setProperty('--tilt-x', (0.5 - y) * 8 + 'deg');
        visual.style.setProperty('--tilt-y', (x - 0.5) * 10 + 'deg');
        visual.setAttribute('data-pointer', '');
      });
    }, { passive: true });

    visual.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      visual.removeAttribute('data-pointer');
    });
  });
}
