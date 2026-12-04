try {
  const theme = localStorage.getItem('fora-site-theme');
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content =
      theme === 'light' ? '#F4F5F7' : '#191B20';
  }
} catch {
  // The default dark theme remains available when storage is blocked.
}
