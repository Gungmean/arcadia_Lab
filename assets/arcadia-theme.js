(() => {
  const root = document.documentElement;
  const defaultTheme = root.dataset.theme === 'dark' ? 'dark' : 'light';
  const themeKey = 'arcadia-theme';
  const previousBioKey = 'arcadia-bio-theme';
  const preview = root.hasAttribute('data-theme-preview');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let button;

  function preferredTheme() {
    if (preview) return root.dataset.theme || defaultTheme;
    try {
      const saved = localStorage.getItem(themeKey) ?? localStorage.getItem(previousBioKey);
      return saved === 'light' || saved === 'dark' ? saved : defaultTheme;
    } catch {
      return root.dataset.theme || defaultTheme;
    }
  }

  function applyTheme(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = theme;
    if (document.body?.hasAttribute('data-theme')) document.body.dataset.theme = theme;
    if (themeColor) themeColor.content = dark ? '#191919' : '#ffffff';
    if (button) {
      button.textContent = dark ? '밝은 테마' : '어두운 테마';
      button.setAttribute('aria-label', dark ? '밝은 테마로 전환' : '어두운 테마로 전환');
    }
    document.dispatchEvent(new Event('arcadia-theme-change'));
  }

  function syncTheme() {
    const theme = preferredTheme();
    if (root.dataset.theme !== theme) applyTheme(theme);
  }

  applyTheme(preferredTheme());

  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('button[data-theme-toggle], button#theme');
    const returnLink = document.querySelector('.ar-lab-nav .ar-return');
    if (!button && returnLink) {
      button = document.createElement('button');
      button.type = 'button';
      if (returnLink.parentElement.matches('nav')) {
        const actions = document.createElement('div');
        actions.className = 'theme-actions';
        returnLink.before(actions);
        actions.append(returnLink, button);
      } else {
        returnLink.after(button);
      }
    }
    applyTheme(root.dataset.theme);
    if (!button) return;
    button.classList.add('theme-toggle');
    button.hidden = false;
    button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (!preview) {
        try {
          localStorage.setItem(themeKey, theme);
        } catch {
          // The page can still switch when storage is unavailable.
        }
      }
      applyTheme(theme);
    });
  }, { once: true });

  window.addEventListener('pageshow', event => {
    if (event.persisted) syncTheme();
  });
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) syncTheme();
  });
})();
