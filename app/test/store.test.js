'use strict';
// Fast unit checks of the business rules (node --test). UI tests live in /tests.
const test = require('node:test');
const assert = require('node:assert');
const { Store } = require('../src/store');

const fixedNow = new Date(2026, 11, 10, 8, 0, 0); // 10 Dec 2026 08:00 local
const mk = () => new Store(() => fixedNow);
const patient = (s, n = 1) => s.users.find((u) => u.email === `patient${n}@demo.test`);

test('login succeeds with valid credentials and fails otherwise', () => {
  const s = mk();
  assert.equal(s.login('patient1@demo.test', 'Passw0rd!').user.role, 'Patient');
  assert.throws(() => s.login('patient1@demo.test', 'wrong'), /Invalid email or password/);
});

test('search filters by specialty and date', () => {
  const s = mk();
  const res = s.searchDoctors({ specialty: 'Cardiology', date: '2026-12-11' });
  assert.deepEqual(res.map((p) => p.name).sort(), ['Dr. John Smith', 'Dr. Raj Patel']);
  assert.throws(() => s.searchDoctors({ date: '2026-12-09' }), /past/);
});

test('booking an already-booked slot is rejected (slot-conflict check)', () => {
  const s = mk();
  s.book(patient(s, 1), { slotId: 'p-1_2026-12-11_0900' });
  assert.throws(() => s.book(patient(s, 2), { slotId: 'p-1_2026-12-11_0900' }), /no longer available/);
});

test('patient cannot hold two appointments at the same time', () => {
  const s = mk();
  s.book(patient(s), { slotId: 'p-1_2026-12-11_0900' });
  assert.throws(() => s.book(patient(s), { slotId: 'p-2_2026-12-11_0900' }), /already have an appointment/);
});

test('cancellation is allowed at >= 2h and blocked at < 2h', () => {
  const s = mk();
  const ok = s.createAppointmentAt({ patientEmail: 'patient1@demo.test', doctorId: 'p-1', minutesFromNow: 120 });
  assert.equal(s.cancel(patient(s), ok.id).status, 'Cancelled');
  const late = s.createAppointmentAt({ patientEmail: 'patient1@demo.test', doctorId: 'p-2', minutesFromNow: 119 });
  assert.throws(() => s.cancel(patient(s), late.id), /at least 2 hours/);
});

test('cancelled slot becomes open again', () => {
  const s = mk();
  const a = s.book(patient(s), { slotId: 'p-1_2026-12-11_0900' });
  assert.ok(!s.openSlots('p-1', '2026-12-11').slots.some((x) => x.id === 'p-1_2026-12-11_0900'));
  s.cancel(patient(s), a.id);
  assert.ok(s.openSlots('p-1', '2026-12-11').slots.some((x) => x.id === 'p-1_2026-12-11_0900'));
});

test('admin sees all appointments, others are refused', () => {
  const s = mk();
  s.book(patient(s, 1), { slotId: 'p-1_2026-12-11_0900' });
  s.book(patient(s, 2), { slotId: 'p-2_2026-12-11_1000' });
  const admin = s.users.find((u) => u.role === 'Admin');
  assert.equal(s.allAppointments(admin).length, 2);
  assert.throws(() => s.allAppointments(patient(s)), /Admin access required/);
});

test('demo seed is populated, future-only, and supports both cancel outcomes', () => {
  const s = mk();
  const r = s.seedDemoData();
  assert.ok(r.doctors >= 10 && r.patients >= 10 && r.appointments >= 50);
  assert.equal(s.slots.filter((x) => x.start <= fixedNow).length, 0, 'no past slots');
  const views = s.appointments.map((a) => s.apptView(a));
  assert.equal(views.filter((v) => v.status === 'Completed').length, 0, 'no past bookings');
  assert.ok(views.some((v) => v.status === 'Booked' && v.canCancel), 'a cancellable booking exists');
  assert.ok(views.some((v) => v.status === 'Booked' && !v.canCancel), 'a booking inside the 2h window exists');
  assert.ok(views.some((v) => v.status === 'Cancelled'));
});

test('reseeding keeps existing logins (no "Please log in" after scripts/reseed.sh)', () => {
  const s = mk();
  const { token } = s.login('patient1@demo.test', 'Passw0rd!');
  s.seedDemoData();
  assert.equal(s.userForToken(token)?.email, 'patient1@demo.test');
  s.seedDemoData();
  assert.equal(s.userForToken(token)?.email, 'patient1@demo.test');
});
