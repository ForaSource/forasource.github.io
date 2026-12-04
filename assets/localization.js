'use strict';

const localizationReady = loadLocale();

async function loadLocale() {
  const url = new URL(location.href);
  if (url.searchParams.get('lang') !== 'ru') return;

  // A classic script also works when the page is opened directly from disk.
  const translations = document.createElement('script');
  translations.src = './ru/translations.js';
  const loaded = await new Promise(resolve => {
    translations.onload = () => resolve(true);
    translations.onerror = () => resolve(false);
    document.head.append(translations);
  });
  if (!loaded || typeof russianTranslations === 'undefined') return;

  document.querySelectorAll('[data-i18n]').forEach(element => {
    const message = russianTranslations[element.dataset.i18n];
    if (typeof message !== 'string') return;
    // Keep icons, decorative spans and links inside translated elements.
    const text = Array.from(element.childNodes)
      .find(node => node.nodeType === Node.TEXT_NODE && node.data.trim());
    if (text) text.data = text.data.replace(text.data.trim(), () => message);
  });

  document.querySelectorAll('[data-i18n-attrs]').forEach(element => {
    for (const binding of element.dataset.i18nAttrs.split(/\s+/)) {
      const [attribute, key] = binding.split(':');
      const message = russianTranslations[key];
      if (typeof message === 'string') element.setAttribute(attribute, message);
    }
  });

  document.documentElement.lang = 'ru';
  url.searchParams.delete('lang');
  const alternate = document.querySelector('link[rel="alternate"][hreflang="ru"]');
  alternate.hreflang = 'en';
  alternate.href = url.href.split('#')[0];

  const languageLink = document.querySelector('.language');
  languageLink.href = url.href;
  languageLink.hreflang = 'en';
  languageLink.lang = 'en';
  languageLink.setAttribute('aria-label', 'English');
  languageLink.textContent = 'EN';
}
