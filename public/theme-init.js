// Runs before first paint so the saved theme, hand and background apply with no flash.
// A file, not an inline script, so the CSP can keep script-src 'self' (see src-tauri/README.md).
try {
  const v = JSON.parse(localStorage.getItem('tallylift.settings') || '{}') || {};
  const s = v.state || v;
  const r = document.documentElement;
  const d = s.theme === 'dark' || (s.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  r.dataset.theme = s.theme || 'light';
  r.dataset.hand = s.leftHanded ? 'left' : 'right';
  r.style.colorScheme = d ? 'dark' : 'light';
  // Keep in step with DARK_PAGE_BACKGROUND in src/theme.ts (a test checks it).
  if (d) r.style.background = '#0d1117';
} catch {
  // Unreadable settings: keep the defaults.
}
