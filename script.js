/**
 * MaviŞeftali - Vanilla JavaScript
 * Side navigation drawer controls (accessibility + focus trap) and footer year.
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
