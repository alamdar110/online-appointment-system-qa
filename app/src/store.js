'use strict';
// In-memory data store + business rules for the Online Appointment System.
// Deliberately simple: this is a system under test, not a production app.

const crypto = require('crypto');

const CANCEL_CUTOFF_MINUTES = 120; // cancel allowed up to 2 hours before start
const SLOT_HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const DAYS_AHEAD = 7;

class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const pad = (n) => String(n).padStart(2, '0');
const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeStr = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const parseLocal = (date, time) => {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
};
const hashPassword = (pw) => crypto.createHash('sha256').update(pw).digest('hex');

const SEED_USERS = [
  { id: 'u-pat-1', role: 'Patient', name: 'Ali Khan', email: 'patient1@demo.test', password: 'Passw0rd!' },
  { id: 'u-pat-2', role: 'Patient', name: 'Sara Ahmed', email: 'patient2@demo.test', password: 'Passw0rd!' },
  { id: 'u-prv-1', role: 'Doctor', name: 'Dr. John Smith', email: 'dr.smith@demo.test', password: 'Passw0rd!', doctorId: 'p-1' },
  { id: 'u-prv-2', role: 'Doctor', name: 'Dr. Emily Lee', email: 'dr.lee@demo.test', password: 'Passw0rd!', doctorId: 'p-2' },
  { id: 'u-prv-3', role: 'Doctor', name: 'Dr. Raj Patel', email: 'dr.patel@demo.test', password: 'Passw0rd!', doctorId: 'p-3' },
  { id: 'u-prv-4', role: 'Doctor', name: 'Dr. Ayesha Khan', email: 'dr.khan@demo.test', password: 'Passw0rd!', doctorId: 'p-4' },
  { id: 'u-adm-1', role: 'Admin', name: 'Site Admin', email: 'admin@demo.test', password: 'Admin#2026' },
];

const SEED_DOCTORS = [
  { id: 'p-1', name: 'Dr. John Smith', specialty: 'Cardiology', location: 'Karachi Heart Centre' },
  { id: 'p-2', name: 'Dr. Emily Lee', specialty: 'Dermatology', location: 'Skin Care Clinic' },
  { id: 'p-3', name: 'Dr. Raj Patel', specialty: 'Cardiology', location: 'City Hospital' },
  { id: 'p-4', name: 'Dr. Ayesha Khan', specialty: 'Pediatrics', location: 'Children First Clinic' },
];

class Store {
  constructor(clock = () => new Date()) {
    this.now = clock;
    this.reset();
  }

  reset() {
    this.users = SEED_USERS.map((u) => ({ ...u, passwordHash: hashPassword(u.password), password: undefined }));
    this.doctors = SEED_DOCTORS.map((p) => ({ ...p }));
    this.slots = [];
    this.appointments = [];
    this.sessions = new Map();
    this.apptSeq = 1000;
    const today = this.now();
    for (const p of this.doctors) {
      for (let day = 0; day <= DAYS_AHEAD; day++) {
        const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + day);
        for (const h of SLOT_HOURS) {
          // Only future slots are ever offered: never generate a slot that has already started.
          if (parseLocal(toDateStr(d), `${pad(h)}:00`) <= today) continue;
          this.addSlotInternal(p.id, toDateStr(d), `${pad(h)}:00`);
        }
      }
    }
  }

  addSlotInternal(doctorId, date, time) {
    const slot = { id: `${doctorId}_${date}_${time.replace(':', '')}`, doctorId, date, time, start: parseLocal(date, time) };
    this.slots.push(slot);
    return slot;
  }

  // ---------- helpers ----------
  publicUser(u) {
    return u && { id: u.id, name: u.name, email: u.email, role: u.role, doctorId: u.doctorId };
  }
  doctor(id) {
    return this.doctors.find((p) => p.id === id);
  }
  activeAppointmentForSlot(slotId) {
    return this.appointments.find((a) => a.slotId === slotId && a.status === 'Booked');
  }
  isOpen(slot) {
    return slot.start > this.now() && !this.activeAppointmentForSlot(slot.id);
  }
  apptView(a) {
    const slot = this.slots.find((s) => s.id === a.slotId);
    const prov = this.doctor(slot.doctorId);
    const patient = this.users.find((u) => u.id === a.patientId);
    let status = a.status;
    if (status === 'Booked' && slot.start <= this.now()) status = 'Completed';
    return {
      id: a.id,
      reference: a.reference,
      status,
      reason: a.reason,
      date: slot.date,
      time: slot.time,
      start: slot.start.toISOString(),
      doctorId: prov.id,
      doctorName: prov.name,
      specialty: prov.specialty,
      location: prov.location,
      patientName: patient ? patient.name : 'Unknown',
      patientEmail: patient ? patient.email : '',
      createdAt: a.createdAt,
      cancelledAt: a.cancelledAt || null,
      canCancel: a.status === 'Booked' && slot.start - this.now() >= CANCEL_CUTOFF_MINUTES * 60000,
    };
  }

  // ---------- auth ----------
  login(email, password) {
    if (!email || !password) throw new AppError(400, 'Email and password are required');
    const u = this.users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
    if (!u || u.passwordHash !== hashPassword(password)) throw new AppError(401, 'Invalid email or password');
    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, u.id);
    return { token, user: this.publicUser(u) };
  }
  logout(token) {
    this.sessions.delete(token);
  }
  userForToken(token) {
    const id = token && this.sessions.get(token);
    return id ? this.users.find((u) => u.id === id) : null;
  }
  register({ name, email, password }) {
    name = String(name || '').trim();
    email = String(email || '').trim().toLowerCase();
    if (!name || !email || !password) throw new AppError(400, 'Name, email and password are required');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new AppError(400, 'Please enter a valid email address');
    if (String(password).length < 8) throw new AppError(400, 'Password must be at least 8 characters');
    if (this.users.some((u) => u.email === email)) throw new AppError(409, 'An account with this email already exists');
    const u = { id: `u-pat-${crypto.randomBytes(4).toString('hex')}`, role: 'Patient', name, email, passwordHash: hashPassword(password) };
    this.users.push(u);
    return this.publicUser(u);
  }

  // ---------- search ----------
  specialties() {
    return [...new Set(this.doctors.map((p) => p.specialty))].sort();
  }
  searchDoctors({ specialty, date }) {
    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new AppError(400, 'Please enter a valid date');
      if (date < toDateStr(this.now())) throw new AppError(400, 'Date cannot be in the past');
    }
    return this.doctors
      .filter((p) => !specialty || p.specialty.toLowerCase() === String(specialty).toLowerCase())
      .map((p) => {
        const open = this.slots.filter((s) => s.doctorId === p.id && (!date || s.date === date) && this.isOpen(s));
        return { ...p, openSlots: open.length };
      })
      .filter((p) => p.openSlots > 0);
  }
  openSlots(doctorId, date) {
    const p = this.doctor(doctorId);
    if (!p) throw new AppError(404, 'Doctor not found');
    return {
      doctor: p,
      slots: this.slots
        .filter((s) => s.doctorId === doctorId && (!date || s.date === date) && this.isOpen(s))
        .sort((a, b) => a.start - b.start)
        .map((s) => ({ id: s.id, date: s.date, time: s.time })),
    };
  }
  slotDetails(slotId) {
    const s = this.slots.find((x) => x.id === slotId);
    if (!s) throw new AppError(404, 'Slot not found');
    const p = this.doctor(s.doctorId);
    return { id: s.id, date: s.date, time: s.time, doctorId: p.id, doctorName: p.name, specialty: p.specialty, location: p.location, open: this.isOpen(s) };
  }

  // ---------- booking ----------
  book(user, { slotId, reason }) {
    if (!user || user.role !== 'Patient') throw new AppError(403, 'Only patients can book appointments');
    const slot = this.slots.find((s) => s.id === slotId);
    if (!slot) throw new AppError(404, 'Slot not found');
    if (slot.start <= this.now()) throw new AppError(400, 'Cannot book a slot in the past');
    reason = String(reason || '').trim();
    if (reason.length > 200) throw new AppError(400, 'Reason must be 200 characters or fewer');
    // Slot-conflict check: a slot can hold only one active appointment.
    if (this.activeAppointmentForSlot(slot.id)) {
      throw new AppError(409, 'This slot is no longer available. Please choose another time.');
    }
    // Patient double-booking check: one active appointment per patient per start time.
    const clash = this.appointments.find((a) => {
      if (a.patientId !== user.id || a.status !== 'Booked') return false;
      const s = this.slots.find((x) => x.id === a.slotId);
      return s.start.getTime() === slot.start.getTime();
    });
    if (clash) throw new AppError(409, 'You already have an appointment at this time');
    const appt = {
      id: `a-${++this.apptSeq}`,
      reference: `APT-${this.apptSeq}`,
      slotId: slot.id,
      patientId: user.id,
      reason,
      status: 'Booked',
      createdAt: this.now().toISOString(),
    };
    this.appointments.push(appt);
    return this.apptView(appt);
  }

  cancel(user, apptId) {
    const a = this.appointments.find((x) => x.id === apptId);
    if (!a) throw new AppError(404, 'Appointment not found');
    if (!user || a.patientId !== user.id) throw new AppError(403, 'You can only cancel your own appointments');
    if (a.status === 'Cancelled') throw new AppError(400, 'Appointment is already cancelled');
    const slot = this.slots.find((s) => s.id === a.slotId);
    const minutesLeft = (slot.start - this.now()) / 60000;
    if (minutesLeft < CANCEL_CUTOFF_MINUTES) {
      throw new AppError(400, 'Appointments can only be cancelled at least 2 hours before the start time');
    }
    a.status = 'Cancelled';
    a.cancelledAt = this.now().toISOString();
    return this.apptView(a);
  }

  myAppointments(user) {
    return this.appointments
      .filter((a) => a.patientId === user.id)
      .map((a) => this.apptView(a))
      .sort((x, y) => x.start.localeCompare(y.start));
  }

  // ---------- doctor ----------
  doctorSchedule(user, date) {
    if (!user || user.role !== 'Doctor') throw new AppError(403, 'Doctor access required');
    return this.appointments
      .map((a) => this.apptView(a))
      .filter((v) => v.doctorId === user.doctorId && (!date || v.date === date))
      .sort((x, y) => x.start.localeCompare(y.start));
  }
  addDoctorSlot(user, { date, time }) {
    if (!user || user.role !== 'Doctor') throw new AppError(403, 'Doctor access required');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) throw new AppError(400, 'Date and time are required');
    const start = parseLocal(date, time);
    if (start <= this.now()) throw new AppError(400, 'Cannot add a slot in the past');
    if (this.slots.some((s) => s.doctorId === user.doctorId && s.date === date && s.time === time)) {
      throw new AppError(409, 'A slot already exists at this date and time');
    }
    const s = this.addSlotInternal(user.doctorId, date, time);
    return { id: s.id, date: s.date, time: s.time };
  }

  // ---------- admin ----------
  allAppointments(user, status) {
    if (!user || user.role !== 'Admin') throw new AppError(403, 'Admin access required');
    return this.appointments
      .map((a) => this.apptView(a))
      .filter((v) => !status || v.status === status)
      .sort((x, y) => x.start.localeCompare(y.start));
  }

  // ---------- demo seeding ----------
  // Rich, repeatable demo data, always anchored on the CURRENT time: every slot and every
  // appointment is in the future, so booking and cancellation (>= 2h) can both be demonstrated.
  // Not used by reset(), so automated tests keep their small deterministic dataset.
  seedDemoData({ daysAhead = 14 } = {}) {
    const keptSessions = new Map(this.sessions); // reseeding must not log people out
    this.reset();
    const now = this.now();
    let seed = 42;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

    const extraDoctors = [
      ['Dr. Sofia Rossi', 'Dentistry', 'Bright Smile Dental'],
      ['Dr. Omar Farooq', 'Orthopedics', 'Bone & Joint Centre'],
      ['Dr. Hina Malik', 'Gynecology', 'Women Care Hospital'],
      ['Dr. David Chen', 'Neurology', 'NeuroCare Institute'],
      ['Dr. Maria Lopez', 'Dermatology', 'Skin Care Clinic'],
      ['Dr. Bilal Qureshi', 'ENT', 'City ENT Clinic'],
      ['Dr. Anna Novak', 'Pediatrics', 'Children First Clinic'],
      ['Dr. Kamran Sheikh', 'General Medicine', 'Family Health Centre'],
    ];
    const firstNew = this.doctors.length;
    extraDoctors.forEach(([name, specialty, location], i) => {
      const id = `p-${5 + i}`;
      this.doctors.push({ id, name, specialty, location });
      this.users.push({ id: `u-prv-${5 + i}`, role: 'Doctor', name, email: `dr${5 + i}@demo.test`, passwordHash: hashPassword('Passw0rd!'), doctorId: id });
    });
    const names = ['Usman Raza', 'Fatima Noor', 'Hassan Ali', 'Zara Sheikh', 'Imran Baig', 'Noor Fatima', 'Bilal Ahmed', 'Mehreen Syed', 'Taha Siddiqui', 'Hira Javed'];
    names.forEach((name, i) => {
      this.users.push({ id: `u-pat-${3 + i}`, role: 'Patient', name, email: `patient${3 + i}@demo.test`, passwordHash: hashPassword('Passw0rd!') });
    });

    // calendars: new doctors get the standard window, everyone is extended to `daysAhead` (future slots only)
    for (const [idx, p] of this.doctors.entries()) {
      const from = idx >= firstNew ? 0 : DAYS_AHEAD + 1;
      for (let day = from; day <= daysAhead; day++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day);
        for (const h of SLOT_HOURS) {
          if (parseLocal(toDateStr(d), `${pad(h)}:00`) <= now) continue;
          this.addSlotInternal(p.id, toDateStr(d), `${pad(h)}:00`);
        }
      }
    }

    const patients = this.users.filter((u) => u.role === 'Patient');
    const reasons = ['Routine check-up', 'Follow-up visit', 'Persistent headache', 'Skin rash', 'Chest discomfort', 'Annual screening', 'Vaccination', 'Second opinion', 'Back pain', 'Blood test review'];

    // (a) cancel-scenario fixtures relative to NOW: inside the 2h window (cancel refused) and outside it (cancel allowed)
    const fixtures = [
      ['patient1@demo.test', 'p-1', 150, 'Cardiac check (cancellable, starts in ~2.5h)'],
      ['patient1@demo.test', 'p-2', 90, 'Skin review (starts in ~1.5h, too late to cancel)'],
      ['patient2@demo.test', 'p-3', 180, 'ECG follow-up (cancellable, starts in ~3h)'],
      ['patient2@demo.test', 'p-4', 60, 'Child wellness visit (starts in ~1h, too late to cancel)'],
    ];
    for (const [email, doctorId, mins, reason] of fixtures) {
      const v = this.createAppointmentAt({ patientEmail: email, doctorId, minutesFromNow: mins });
      this.appointments.find((a) => a.id === v.id).reason = reason;
    }

    // (b) many future bookings spread across the calendar
    for (let n = 0; n < 70; n++) {
      const open = this.slots.filter((s) => this.isOpen(s));
      if (!open.length) break;
      try { this.book(pick(patients), { slotId: pick(open).id, reason: pick(reasons) }); } catch (_) { /* clash: skip */ }
    }

    // (c) some cancelled history (the freed slots become available again)
    const cancellable = this.appointments.filter((a) => a.status === 'Booked' && this.apptView(a).canCancel && !a.reason.includes('cancellable'));
    for (let n = 0; n < 12 && cancellable.length; n++) {
      const a = cancellable.splice(Math.floor(rnd() * cancellable.length), 1)[0];
      this.cancel(this.users.find((u) => u.id === a.patientId), a.id);
    }
    for (const [token, userId] of keptSessions) if (this.users.some((u) => u.id === userId)) this.sessions.set(token, userId);
    return { doctors: this.doctors.length, patients: patients.length, slots: this.slots.length, appointments: this.appointments.length };
  }

  // ---------- test support ----------
  createAppointmentAt({ patientEmail, doctorId, minutesFromNow }) {
    const user = this.users.find((u) => u.email === patientEmail);
    if (!user) throw new AppError(404, 'Patient not found');
    if (!this.doctor(doctorId)) throw new AppError(404, 'Doctor not found');
    const start = new Date(this.now().getTime() + Number(minutesFromNow) * 60000);
    start.setSeconds(0, 0);
    const slot = this.addSlotInternal(doctorId, toDateStr(start), toTimeStr(start));
    const appt = {
      id: `a-${++this.apptSeq}`,
      reference: `APT-${this.apptSeq}`,
      slotId: slot.id,
      patientId: user.id,
      reason: 'Seeded by test support',
      status: 'Booked',
      createdAt: this.now().toISOString(),
    };
    this.appointments.push(appt);
    return this.apptView(appt);
  }
}

module.exports = { Store, AppError, toDateStr, CANCEL_CUTOFF_MINUTES };
