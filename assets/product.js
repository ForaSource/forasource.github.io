'use strict';

localizationReady.then(() => {
  for (const container of document.querySelectorAll('.gallery-carousel')) {
    const block = container.querySelector('.deck-stage');
    createCarousel(container, slide => deckPreview.showBlock(block, slide.dataset.view));
  }
});
