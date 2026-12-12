function setThemeColor(theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  meta.content = meta.dataset[theme] || (theme === 'light' ? '#F4F5F7' : '#191B20');
}

try {
  const theme = localStorage.getItem('fora-site-theme');
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
    setThemeColor(theme);
  }
} catch {
  // The default dark theme remains available when storage is blocked.
}
