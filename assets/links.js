'use strict';

const updateExternalLink = link => {
  const isHttp = link.protocol === 'http:' || link.protocol === 'https:';
  if (!isHttp || link.origin === location.origin) return;

  link.target = '_blank';
  link.relList.add('noopener', 'noreferrer');
};

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href]').forEach(updateExternalLink);
});
