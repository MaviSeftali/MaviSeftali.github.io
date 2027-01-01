/**
 * MaviŞeftali - Vanilla JavaScript
 * Accessible slide-out drawer, bilingual TR/EN switcher (broadcasting to videos.js),
 * legal clause number pixel-box enhancement, and dynamic footer year.
 */

document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('side-drawer');
  const drawerBackdrop = document.getElementById('drawer-backdrop');
  const drawerClose = document.getElementById('drawer-close');
  const currentYearEl = document.getElementById('current-year');

  if (currentYearEl) {
    currentYearEl.textContent = String(new Date().getFullYear());
  }

  // Progressive enhancement: wrap leading "1. ", "2. " numbers in legal headings inside pixel boxes
  // without altering a single character of legal HTML content.
  document.querySelectorAll('.legal-section-block h2').forEach((heading) => {
    if (heading.querySelector('.clause-num')) {
      return;
    }
    const text = heading.textContent.trim();
    const match = text.match(/^(\d+\.)\s+(.+)$/);
    if (!match) {
      return;
    }
    heading.textContent = '';
    const numSpan = document.createElement('span');
    numSpan.className = 'clause-num';
    numSpan.textContent = match[1];
    const titleSpan = document.createElement('span');
    titleSpan.className = 'clause-heading-text';
    titleSpan.textContent = match[2];
    heading.appendChild(numSpan);
    heading.appendChild(titleSpan);
  });

  // Bilingual TR / EN language switcher (supports all pages)
  const langSwitchers = Array.from(document.querySelectorAll('[data-lang-switcher]'));
  if (langSwitchers.length > 0) {
    const langButtons = Array.from(document.querySelectorAll('[data-lang-btn]'));
    const langContents = Array.from(document.querySelectorAll('[data-lang-content]'));
    const i18nElements = Array.from(document.querySelectorAll('[data-i18n-tr][data-i18n-en]'));
    const ariaElements = Array.from(document.querySelectorAll('[data-aria-tr][data-aria-en]'));
    const storageKey = 'maviseftali_lang';

    const normalizeLang = (value) => {
      if (typeof value !== 'string') {
        return null;
      }
      const lower = value.toLowerCase().trim();
      if (lower === 'tr' || lower.startsWith('tr-')) {
        return 'tr';
      }
      if (lower === 'en' || lower.startsWith('en-')) {
        return 'en';
      }
      return null;
    };

    const getInitialLang = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const fromUrl = normalizeLang(params.get('lang'));
        if (fromUrl) {
          return fromUrl;
        }
      } catch (err) {
        // Ignore URL parsing errors in restricted environments
      }

      try {
        const stored = normalizeLang(window.localStorage.getItem(storageKey));
        if (stored) {
          return stored;
        }
      } catch (err) {
        // Ignore storage errors (e.g. file:// privacy restrictions)
      }

      // Always default to English on first visit
      return 'en';
    };

    const applyLanguage = (rawLang, { persist = false } = {}) => {
      const lang = normalizeLang(rawLang) || 'en';
      document.documentElement.lang = lang;

      const titleAttr = lang === 'tr' ? document.body.dataset.titleTr : document.body.dataset.titleEn;
      if (titleAttr) {
        document.title = titleAttr;
      }

      langContents.forEach((el) => {
        el.hidden = el.dataset.langContent !== lang;
      });

      i18nElements.forEach((el) => {
        el.textContent = lang === 'tr' ? el.dataset.i18nTr : el.dataset.i18nEn;
      });

      ariaElements.forEach((el) => {
        el.setAttribute('aria-label', lang === 'tr' ? el.dataset.ariaTr : el.dataset.ariaEn);
      });

      langButtons.forEach((btn) => {
        const isActive = btn.dataset.langBtn === lang;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });

      if (persist) {
        try {
          window.localStorage.setItem(storageKey, lang);
        } catch (err) {
          // Ignore storage errors
        }
      }

      // Notify dynamic modules such as assets/js/videos.js
      document.dispatchEvent(new CustomEvent('maviseftali:langchange', { detail: { lang } }));
    };

    langButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyLanguage(btn.dataset.langBtn, { persist: true });
      });
    });

    applyLanguage(getInitialLang());
  }

  if (!menuToggle || !drawer || !drawerBackdrop) {
    return;
  }

  const focusableSelector =
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const isDrawerOpen = () => drawer.classList.contains('is-open');

  const getFocusableElements = () =>
    Array.from(drawer.querySelectorAll(focusableSelector)).filter(
      (el) => el.offsetParent !== null
    );

  const openDrawer = () => {
    drawer.classList.add('is-open');
    drawerBackdrop.classList.add('is-open');
    document.body.classList.add('drawer-open');
    menuToggle.setAttribute('aria-expanded', 'true');
    drawer.setAttribute('aria-hidden', 'false');
    drawerBackdrop.setAttribute('aria-hidden', 'false');

    const focusTarget = drawerClose || getFocusableElements()[0];
    if (focusTarget) {
      window.setTimeout(() => focusTarget.focus({ preventScroll: true }), 80);
    }
  };

  const closeDrawer = ({ restoreFocus = true } = {}) => {
    if (!isDrawerOpen()) {
      return;
    }
    drawer.classList.remove('is-open');
    drawerBackdrop.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    drawer.setAttribute('aria-hidden', 'true');
    drawerBackdrop.setAttribute('aria-hidden', 'true');

    if (restoreFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  };

  menuToggle.addEventListener('click', () => {
    if (isDrawerOpen()) {
      closeDrawer();
    } else {
      openDrawer();
    }
  });

  if (drawerClose) {
    drawerClose.addEventListener('click', () => closeDrawer());
  }

  drawerBackdrop.addEventListener('click', () => closeDrawer());

  drawer.querySelectorAll('.drawer-link[aria-current="page"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      closeDrawer();
    });
  });

  document.addEventListener('keydown', (event) => {
    if (!isDrawerOpen()) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      closeDrawer();
      return;
    }

    if (event.key === 'Tab') {
      const focusable = getFocusableElements();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
});
