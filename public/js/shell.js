/* shell.js
   Builds the sidebar + top navigation shell used on every authenticated
   page (Dashboard, Rooms, My Bookings). Reads the user from localStorage
   (already set by routes/auth.js responses) — no backend changes. */

(function () {
  const token = localStorage.getItem('hotel_token');
  const userRaw = localStorage.getItem('hotel_user');

  if (!token) {
    window.location.href = 'auth.html';
    return;
  }

  window.HOTEL_USER = userRaw ? JSON.parse(userRaw) : null;
  window.HOTEL_TOKEN = token;

  window.authedFetch = function (url, options) {
    options = options || {};
    const headers = Object.assign({}, options.headers, {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    });
    return fetch(url, Object.assign({}, options, { headers }));
  };

  function initials(name) {
    if (!name) return '?';
    return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  }

  const NAV_ITEMS = [
    { key: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: '&#127968;' },
    { key: 'rooms', label: 'Rooms', href: 'rooms.html', icon: '&#128719;' },
    { key: 'bookings', label: 'My Bookings', href: 'my-bookings.html', icon: '&#128197;' }
  ];

  function buildSidebar(activeKey) {
    const sidebar = document.querySelector('[data-ds-sidebar]');
    if (!sidebar) return;
    const items = NAV_ITEMS.map((item) =>
      '<a class="ds-nav-item' + (item.key === activeKey ? ' active' : '') + '" href="' + item.href + '">' +
      '<span class="ds-nav-icon">' + item.icon + '</span>' +
      '<span class="ds-nav-label">' + item.label + '</span></a>'
    ).join('');
    sidebar.innerHTML =
      '<div class="ds-brand"><div class="ds-brand-mark">H</div>' +
      '<span>Hotel<span style="color: var(--ds-secondary);">Booking</span></span></div>' +
      '<nav class="ds-nav-list">' + items + '</nav>' +
      '<button class="ds-sidebar-toggle" type="button" data-collapse-toggle title="Collapse sidebar">&#8676;</button>';
  }

  function buildTopbar() {
    const topbar = document.querySelector('[data-ds-topbar]');
    if (!topbar) return;
    const user = window.HOTEL_USER;
    const name = user && user.name ? user.name : 'Guest';
    topbar.innerHTML =
      '<button class="ds-topbar-menu-btn" type="button" data-menu-toggle aria-label="Open navigation menu">&#9776;</button>' +
      '<div class="ds-search"><span aria-hidden="true">&#128269;</span><input type="text" placeholder="Search rooms, bookings..." aria-label="Search"></div>' +
      '<div class="ds-topbar-actions">' +
      '<button class="ds-icon-btn" title="Notifications" aria-label="Notifications">&#128276;<span class="ds-icon-dot" aria-hidden="true"></span></button>' +
      '<div class="ds-user-chip" data-user-chip tabindex="0" role="button" aria-haspopup="true" aria-label="Account menu for ' + name + '">' +
      '<div class="ds-avatar" aria-hidden="true">' + initials(name) + '</div>' +
      '<span class="ds-user-name">' + name + '</span>' +
      '<div class="ds-user-dropdown" data-user-dropdown role="menu">' +
      '<a href="my-bookings.html" role="menuitem">My Bookings</a>' +
      '<button type="button" data-logout role="menuitem">Log out</button>' +
      '</div></div></div>';
  }

  function logout() {
    localStorage.removeItem('hotel_token');
    localStorage.removeItem('hotel_user');
    window.location.href = 'auth.html';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const active = document.body.getAttribute('data-active-nav') || '';
    buildSidebar(active);
    buildTopbar();

    const sidebar = document.querySelector('.ds-sidebar');

    const collapseBtn = document.querySelector('[data-collapse-toggle]');
    if (collapseBtn && sidebar) {
      collapseBtn.addEventListener('click', () => sidebar.classList.toggle('ds-collapsed'));
    }

    const menuBtn = document.querySelector('[data-menu-toggle]');
    if (menuBtn && sidebar) {
      menuBtn.addEventListener('click', () => sidebar.classList.toggle('ds-mobile-open'));
    }

    const chip = document.querySelector('[data-user-chip]');
    const dropdown = document.querySelector('[data-user-dropdown]');
    if (chip && dropdown) {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('open');
      });
      chip.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          dropdown.classList.toggle('open');
        }
        if (e.key === 'Escape') dropdown.classList.remove('open');
      });
      document.addEventListener('click', () => dropdown.classList.remove('open'));
    }

    document.querySelectorAll('[data-logout]').forEach((el) => {
      el.addEventListener('click', logout);
    });
  });
})();
