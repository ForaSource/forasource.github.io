'use strict';

const localizationReady = initializeLocalization();

async function initializeLocalization() {
  const scriptUrl = document.currentScript.src;
  const root = document.documentElement;
  const canonical = document.querySelector('link[rel="canonical"]');
  const shareUrl = document.querySelector('meta[property="og:url"]');
  const locale = document.querySelector('meta[property="og:locale"]');
  const languageLink = document.querySelector('.language');
  const languageFlag = languageLink?.querySelector('img');
  const options = document.querySelectorAll('#language-options button');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const bindings = [];
  const labels = languageFlag ? [languageFlag] : [];
  let dictionaryRequest;
  let request = 0;
  let animations = [];

  function registerLabel(element, text) {
    // Keep the text node and any icons, backgrounds or focus outlines on the control.
    let label = element;
    if (!element.matches('span') || element.children.length) {
      label = document.createElement('span');
      text.replaceWith(label);
      label.append(text);
    }
    label.classList.add('locale-text');
    labels.push(label);
  }


  document.querySelectorAll('[data-i18n]').forEach(element => {
    // Keep icons, decorative spans and links inside translated elements.
    const text = Array.from(element.childNodes)
      .find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
    if (!text) return;
    const original = text.data;
    const key = element.dataset.i18n;
    if (document.body.contains(element) && !element.matches('option')) registerLabel(element, text);
    bindings.push(messages => {
      const message = messages?.[key];
      text.data = typeof message === 'string'
        ? original.replace(original.trim(), () => message)
        : original;
    });
  });

  document.querySelectorAll('[data-i18n-attrs]').forEach(element => {
    for (const binding of element.dataset.i18nAttrs.split(/\s+/)) {
      const [attribute, key] = binding.split(':');
      const original = element.getAttribute(attribute);
      bindings.push(messages => {
        const message = messages?.[key];
        if (typeof message === 'string') element.setAttribute(attribute, message);
        else if (original === null) element.removeAttribute(attribute);
        else element.setAttribute(attribute, original);
      });
    }
  });

  function loadRussian() {
    dictionaryRequest ??= new Promise(resolve => {
      // A classic script also works when the page is opened directly from disk.
      const script = document.createElement('script');
      script.src = new URL('../ru/translations.js', scriptUrl).href;
      script.onload = () => resolve(typeof russianTranslations === 'undefined' ? null : russianTranslations);
      script.onerror = () => {
        script.remove();
        dictionaryRequest = null;
        resolve(null);
      };
      document.head.append(script);
    });
    return dictionaryRequest;
  }

  function updateLinks() {
    const target = new URL(location.href);
    const nextLanguage = root.lang === 'ru' ? 'en' : 'ru';
    if (nextLanguage === 'en') target.searchParams.delete('lang');
    else target.searchParams.set('lang', 'ru');

    if (languageLink) {
      languageLink.href = target.href;
      languageLink.hreflang = languageLink.lang = nextLanguage;
      languageLink.setAttribute('aria-label', nextLanguage === 'ru' ? 'Русский' : 'English');
      const flag = nextLanguage === 'ru' ? 'flag-us.svg' : 'flag-ru.svg';
      languageFlag.src = new URL(flag, scriptUrl).href;
    }
    options.forEach(option => option.setAttribute('aria-pressed', option.lang === root.lang));
    const alternate = document.querySelector(`link[hreflang="${root.lang}"]`);
    canonical.href = shareUrl.content = alternate.href;
    locale.content = root.lang === 'ru' ? 'ru_RU' : 'en_US';

    document.querySelectorAll('a[data-localized-link]').forEach(link => {
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;
      if (url.protocol === 'file:' && link.hasAttribute('data-directory-index') && url.pathname.endsWith('/')) {
        url.pathname += 'index.html';
      }
      if (root.lang === 'ru') url.searchParams.set('lang', 'ru');
      else url.searchParams.delete('lang');
      link.href = url.href;
    });
  }

  function applyLanguage(language, messages) {
    bindings.forEach(update => update(messages));
    root.lang = language;
    updateLinks();
    document.dispatchEvent(new Event('site-language-change'));
  }

  function cancelAnimations() {
    animations.forEach(animation => animation.cancel());
    animations = [];
  }

  async function animateLanguage(update, currentRequest) {
    const visibleLabels = labels.filter(label => {
      const box = label.getBoundingClientRect();
      return box.width && box.height && box.bottom > 0 && box.top < innerHeight &&
        box.right > 0 && box.left < innerWidth;
    });

    animations = visibleLabels.map(label => label.animate(
      [{ opacity: 1 }, { opacity: 0, translate: '0 -2px' }],
      { duration: 50, easing: 'ease-in', fill: 'forwards' }
    ));
    await Promise.allSettled(animations.map(animation => animation.finished));
    if (currentRequest !== request) return;

    const blocks = new Set(visibleLabels.map(label => label.closest('p, h2, h4, h5')).filter(Boolean));
    const heights = Array.from(blocks, block => [block, block.getBoundingClientRect().height]);
    update();
    cancelAnimations();
    if (reducedMotion.matches) return;

    // Keep paragraphs in flow as their line count changes, with one language in the DOM.
    const sizes = heights.map(([block, from]) => [block, from, block.getBoundingClientRect().height]);
    const enter = { duration: 130, easing: 'ease-out' };
    animations = visibleLabels.map(label => label.animate(
      [{ opacity: 0, translate: '0 2px' }, { opacity: 1, translate: 'none' }], enter
    ));
    for (const [block, from, to] of sizes) {
      if (Math.abs(to - from) < 1) continue;
      animations.push(block.animate(
        [{ blockSize: from + 'px', overflow: 'clip' }, { blockSize: to + 'px', overflow: 'clip' }], enter
      ));
    }
  }

  async function changeLanguage(url, { navigate = false, animate = true } = {}) {
    const currentRequest = ++request;
    cancelAnimations();
    const language = url.searchParams.get('lang') === 'ru' ? 'ru' : 'en';
    if (root.lang === language) {
      updateLinks();
      return;
    }

    const messages = language === 'ru' ? await loadRussian() : null;
    if (currentRequest !== request || (language === 'ru' && !messages)) return;

    const update = () => {
      if (currentRequest !== request) return;
      if (navigate) {
        try {
          history.pushState(null, '', url.href);
        } catch {
          location.assign(url.href);
          return;
        }
      }
      applyLanguage(language, messages);
    };

    if (animate && !reducedMotion.matches && root.animate) {
      await animateLanguage(update, currentRequest);
    } else {
      update();
    }
  }

  await changeLanguage(new URL(location.href), { animate: false });
  reducedMotion.addEventListener('change', cancelAnimations);
  languageLink?.addEventListener('pointerenter', loadRussian, { once: true });
  languageLink?.addEventListener('focus', loadRussian, { once: true });
  languageLink?.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    changeLanguage(new URL(languageLink.href), { navigate: true });
  });
  options.forEach(option => option.addEventListener('click', () => {
    const url = new URL(location.href);
    if (option.lang === 'ru') url.searchParams.set('lang', 'ru');
    else url.searchParams.delete('lang');
    changeLanguage(url, { navigate: true });
  }));
  window.addEventListener('popstate', () => changeLanguage(new URL(location.href)));
}
