// Shared helpers for every page of the Online Appointment System UI.
/* global window, document, fetch, location */
(function () {
  async function api(path, opts = {}) {
    const res = await fetch(path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
    });
    let data = {};
    try { data = await res.json(); } catch (_) { /* no body */ }
    if (res.status === 401 && path !== '/api/login' && path !== '/api/me' && location.pathname !== '/login') {
      // The session is gone (server restarted, reseeded, or signed out elsewhere): go to sign in and come back here.
      location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}&expired=1`;
      return new Promise(() => {});
    }
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function showAlert(message, type = 'danger', targetId = 'alerts') {
    const box = document.getElementById(targetId);
    box.innerHTML = `<div class="alert alert-${type}" role="${type === 'danger' ? 'alert' : 'status'}">${esc(message)}</div>`;
  }
  function clearAlert(targetId = 'alerts') {
    const box = document.getElementById(targetId);
    if (box) box.innerHTML = '';
  }

  // Where each role lives; used for redirects and for validating the ?next= page after sign in.
  const HOME = { Patient: '/search', Doctor: '/doctor', Admin: '/admin' };
  const PAGES = {
    Patient: ['/search', '/my-appointments', '/slots', '/confirm'],
    Doctor: ['/doctor'],
    Admin: ['/admin'],
  };
  const homeFor = (role) => HOME[role] || '/';
  const canVisit = (role, url) => (PAGES[role] || []).includes(String(url || '').split(/[?#]/)[0]);

  const NAV = {
    Patient: [['/search', 'Find a doctor'], ['/my-appointments', 'My appointments']],
    Doctor: [['/doctor', 'My schedule']],
    Admin: [['/admin', 'Admin dashboard']],
  };

  function renderNav(user) {
    const nav = document.getElementById('nav');
    if (!nav) return;
    const links = (user ? NAV[user.role] : [['/login', 'Sign in'], ['/register', 'Create an account']])
      .map(([href, label]) => `<li class="nav-item"><a class="nav-link${location.pathname === href ? ' active' : ''}" href="${href}"${location.pathname === href ? ' aria-current="page"' : ''}>${label}</a></li>`)
      .join('');
    nav.innerHTML = `
      <nav class="navbar navbar-expand bg-primary navbar-dark mb-4" aria-label="Main">
        <div class="container">
          <a class="navbar-brand" href="/">MediBook</a>
          <ul class="navbar-nav me-auto">${links}</ul>
          ${user ? `<span class="navbar-text me-3" data-testid="signed-in-as">Signed in as ${esc(user.name)} (${esc(user.role)})</span>
          <button type="button" class="btn btn-outline-light btn-sm" id="logout">Log out</button>` : ''}
        </div>
      </nav>`;
    const btn = document.getElementById('logout');
    if (btn) {
      btn.addEventListener('click', async () => {
        await api('/api/logout', { method: 'POST' });
        location.replace('/login'); // replace: Back must not return to a signed-in page
      });
    }
  }

  // Loads the signed-in user; redirects to /login when not signed in.
  // roles: optional list of allowed roles. Returns null when access is denied.
  async function requireUser(roles) {
    let user;
    try {
      user = (await api('/api/me')).user;
    } catch (_) {
      location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
      return new Promise(() => {});
    }
    renderNav(user);
    if (roles && !roles.includes(user.role)) {
      // Wrong role for this page: show nothing and send the user to their own home page.
      document.getElementById('content').innerHTML = '';
      location.replace(homeFor(user.role));
      return new Promise(() => {});
    }
    return user;
  }

  const qs = (name) => new URLSearchParams(location.search).get(name);

  // Coming back with the Back button must never show a signed-in page from the browser's page cache.
  window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

  window.OAS = { api, esc, showAlert, clearAlert, renderNav, requireUser, qs, homeFor, canVisit };
})();
