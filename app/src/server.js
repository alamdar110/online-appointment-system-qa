'use strict';
const path = require('path');
const express = require('express');
const { Store, AppError, toDateStr } = require('./store');

function createApp(store = new Store()) {
  const app = express();
  app.use(express.json());

  // --- tiny cookie-based session ---
  app.use((req, _res, next) => {
    const cookies = Object.fromEntries(
      (req.headers.cookie || '').split(';').filter(Boolean).map((c) => {
        const i = c.indexOf('=');
        return [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1))];
      })
    );
    req.token = cookies.oas_session;
    req.user = store.userForToken(req.token);
    next();
  });

  const requireAuth = (req, _res, next) => (req.user ? next() : next(new AppError(401, 'Please log in')));
  const wrap = (fn) => (req, res, next) => {
    try {
      const out = fn(req, res);
      if (out !== undefined) res.json(out);
    } catch (e) {
      next(e);
    }
  };

  // Never let the browser reuse API answers or HTML pages: a signed-out user must not see signed-in pages via Back/cache.
  app.use((req, res, next) => { if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store'); next(); });

  // --- API ---
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/api/meta', wrap(() => ({ today: toDateStr(store.now()), specialties: store.specialties() })));

  app.post('/api/login', wrap((req, res) => {
    const { token, user } = store.login(req.body.email, req.body.password);
    res.setHeader('Set-Cookie', `oas_session=${token}; Path=/; HttpOnly; SameSite=Lax`);
    return { user };
  }));
  app.post('/api/logout', wrap((req, res) => {
    store.logout(req.token);
    res.setHeader('Set-Cookie', 'oas_session=; Path=/; Max-Age=0');
    return { ok: true };
  }));
  app.post('/api/register', wrap((req, res) => {
    res.status(201);
    return { user: store.register(req.body) };
  }));
  app.get('/api/me', requireAuth, wrap((req) => ({ user: store.publicUser(req.user) })));

  app.get('/api/doctors', requireAuth, wrap((req) => ({ doctors: store.searchDoctors(req.query) })));
  app.get('/api/doctors/:id/slots', requireAuth, wrap((req) => store.openSlots(req.params.id, req.query.date)));
  app.get('/api/slots/:id', requireAuth, wrap((req) => ({ slot: store.slotDetails(req.params.id) })));

  app.post('/api/appointments', requireAuth, wrap((req, res) => {
    res.status(201);
    return { appointment: store.book(req.user, req.body) };
  }));
  app.get('/api/appointments/mine', requireAuth, wrap((req) => ({ appointments: store.myAppointments(req.user) })));
  app.post('/api/appointments/:id/cancel', requireAuth, wrap((req) => ({ appointment: store.cancel(req.user, req.params.id) })));

  app.get('/api/doctor/appointments', requireAuth, wrap((req) => ({ appointments: store.doctorSchedule(req.user, req.query.date) })));
  app.post('/api/doctor/slots', requireAuth, wrap((req, res) => {
    res.status(201);
    return { slot: store.addDoctorSlot(req.user, req.body) };
  }));

  app.get('/api/admin/appointments', requireAuth, wrap((req) => ({ appointments: store.allAppointments(req.user, req.query.status) })));

  // --- test-support hooks (only when TEST_SUPPORT=1) ---
  if (process.env.TEST_SUPPORT === '1') {
    app.post('/api/test/reset', wrap(() => {
      store.reset();
      return { ok: true };
    }));
    app.post('/api/test/seed-demo', wrap(() => ({ ok: true, ...store.seedDemoData() })));
    app.post('/api/test/appointments', wrap((req, res) => {
      res.status(201);
      return { appointment: store.createAppointmentAt(req.body) };
    }));
  }

  // --- static UI ---
  app.use('/vendor/bootstrap', express.static(path.join(__dirname, '..', 'node_modules', 'bootstrap', 'dist')));
  app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'], setHeaders: (res, file) => { if (file.endsWith('.html')) res.set('Cache-Control', 'no-store'); } }));

  // --- errors ---
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: err.message || 'Unexpected error' });
  });
  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const store = new Store();
  if (process.env.SEED_DEMO !== '0') console.log('Demo data seeded:', JSON.stringify(store.seedDemoData()));
  createApp(store).listen(port, '0.0.0.0', () => console.log(`Online Appointment System listening on http://0.0.0.0:${port}`));
}

module.exports = { createApp };
