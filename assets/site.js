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
    });
    version.href = release.html_url;
    version.textContent = release.tag_name;
  } catch {
    // The page includes verified download links for the packaged release.
  }
}

localizationReady.then(initializeSite);

function initializeSite() {
  applyTheme(root.dataset.theme);
  const updateGalleryTheme = initializeGallery(document.querySelector('.media-gallery'));
  themeButton.hidden = false;
  themeButton.addEventListener('click', () => {
    const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(theme);
    updateGalleryTheme();
    try {
      localStorage.setItem('fora-site-theme', theme);
    } catch {
      // The active page can still change themes without persistent storage.
    }
  });

  initializeFeatureArt();
  if (location.protocol !== 'file:') loadLatestRelease();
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

  const playLabel = playButton.querySelector('[data-play-label]');
  const playText = playLabel.textContent;
  const playIcon = playButton.querySelector('path');
  const playPath = playIcon.getAttribute('d');
  function updatePlaybackButton() {
    playLabel.textContent = film.paused ? playText : playButton.dataset.pauseLabel;
    playIcon.setAttribute('d', film.paused ? playPath : 'M9 6v12m6-12v12');
    scheduleRotation();
  }
  film.addEventListener('play', updatePlaybackButton);
  film.addEventListener('pause', updatePlaybackButton);
  film.addEventListener('ended', updatePlaybackButton);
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
