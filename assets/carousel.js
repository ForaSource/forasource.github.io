'use strict';

function createCarousel(container, render) {
  const preview = container.querySelector('.gallery-preview');
  const slides = [...preview.querySelectorAll('[data-view]')];
  const count = container.querySelector('.slide-count');
  const title = container.querySelector('.slide-name');
  let index = 0;

  function show(next) {
    index = (next + slides.length) % slides.length;
    const slide = slides[index];
    const focusInside = preview.contains(document.activeElement);
    render(slide);
    title.textContent = slide.dataset.label.replace(/^Fora\.Deck: /, '');
    if (count) count.textContent = String(index + 1).padStart(2, '0') + ' / ' + slides.length;
    if (focusInside && !preview.contains(document.activeElement)) {
      container.querySelector('[data-next]')?.focus({ preventScroll: true });
    }
  }

  if (slides.length > 1) {
    container.querySelector('[data-prev]').addEventListener('click', () => show(index - 1));
    container.querySelector('[data-next]').addEventListener('click', () => show(index + 1));
    container.addEventListener('keydown', e => {
      if (e.target.closest('input, select, textarea')) return;
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      show(index + (e.key === 'ArrowLeft' ? -1 : 1));
    });

    let start;
    preview.addEventListener('touchcancel', () => { start = null; });
    preview.addEventListener('touchstart', e => {
      start = !e.target.closest('input') && e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    preview.addEventListener('touchend', e => {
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
  document.addEventListener('site-language-change', () => show(index));
  show(0);
  container.querySelector('.slide-controls').hidden = false;
  return {
    get current() { return slides[index]; },
    next: () => show(index + 1),
    selectTopic: topic => show(slides.findIndex(slide => slide.dataset.topic === topic))
  };
}
