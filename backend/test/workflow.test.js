import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../src/app.js';
import { connectDatabase } from '../src/db/connect.js';
import { Doctor, User } from '../src/models/index.js';
import { dayKey } from '../src/utils/time.js';

const testDatabase = 'wardwell_test_' + randomUUID().replaceAll('-', '');
const uri = new URL(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017');
uri.pathname = '/' + testDatabase;
const admin = request.agent(app);
const frontDesk = request.agent(app);
const clinician = request.agent(app);
const password = randomUUID();
let doctor;
let secondDoctor;
const write = (agent, method, path, body) =>
  agent[method]('/api' + path)
    .set('X-Wardwell-Client', 'web')
    .send(body);
const login = (agent, role) =>
  write(agent, 'post', '/auth/login', { email: role + '@example.test', password }).expect(200);
const person = (name) => ({
  name,
  dob: '1997-05-04',
  gender: 'Other',
  phone: '5550100000',
  emergencyContact: '5550101000',
  address: '2 Sample Street',
});
const newPatient = async (name) =>
  (await write(admin, 'post', '/patients', person(name)).expect(201)).body;
const newBed = async (number) =>
  (
    await write(admin, 'post', '/beds', {
      number,
      room: '201',
      ward: 'Test Ward',
      type: 'General',
    }).expect(201)
  ).body;
const stayInput = (patient, bed) => ({
  patient,
  doctor: doctor.id,
  bed,
  admittedAt: new Date(Date.now() - 60000).toISOString(),
  reason: 'Fictional observation',
});

before(async () => {
  await connectDatabase(uri.toString());
  const definition = {
    department: 'Demo department',
    speciality: 'General',
    days: [0, 1, 2, 3, 4, 5, 6],
    start: '08:00',
    end: '18:00',
  };
  [doctor, secondDoctor] = await Doctor.create([
    { ...definition, name: 'Dr. Sample One' },
    { ...definition, name: 'Dr. Sample Two' },
  ]);
  const passwordHash = await bcrypt.hash(password, 4);
  for (const role of ['Admin', 'Reception', 'Doctor'])
    await User.create({
      name: role,
      email: (role + '@example.test').toLowerCase(),
      passwordHash,
      role,
      ...(role === 'Doctor' && { doctorId: doctor.id }),
    });
  await Promise.all([
    login(admin, 'Admin'),
    login(frontDesk, 'Reception'),
    login(clinician, 'Doctor'),
  ]);
});
after(async () => {
  if (mongoose.connection.name === testDatabase && mongoose.connection.readyState === 1)
    await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('register → book → consult → admit → itemise → pay → discharge → reuse bed', async () => {
  const patient = await newPatient('Test Journey');
  assert.match(patient.uhid, /^WW-/);
  const booking = {
    patient: patient._id,
    doctor: doctor.id,
    date: dayKey(),
    time: '11:00',
    reason: 'Demo review',
  };
  const visit = (await write(frontDesk, 'post', '/appointments', booking).expect(201)).body;
  await write(admin, 'post', '/appointments', booking).expect(409);
  await write(frontDesk, 'patch', '/appointments/' + visit._id + '/status', {
    status: 'Checked-in',
  }).expect(200);
  const note = {
    symptoms: 'Demo symptom',
    diagnosis: 'Demo diagnosis',
    notes: 'Fictional visit',
    advice: 'Follow-up booked',
    prescription: [{ name: 'Demo item', instructions: 'Sample only' }],
  };
  await write(frontDesk, 'post', '/appointments/' + visit._id + '/consultation', note).expect(403);
  assert.equal(
    (
      await write(clinician, 'post', '/appointments/' + visit._id + '/consultation', note).expect(
        200,
      )
    ).body.status,
    'Completed',
  );
  const bed = await newBed('T-101'),
    stay = (
      await write(frontDesk, 'post', '/admissions', stayInput(patient._id, bed._id)).expect(201)
    ).body;
  const url = '/admissions/' + stay._id;
  assert.equal(
    (await admin.get('/api/beds')).body.find((b) => b._id === bed._id).status,
    'Occupied',
  );
  await write(admin, 'patch', '/beds/' + bed._id + '/status', { status: 'Cleaning' }).expect(409);
  const other = await newPatient('Test Other');
  await write(admin, 'post', '/admissions', stayInput(other._id, bed._id)).expect(409);
  const alternate = await newBed('T-102');
  await write(admin, 'post', '/admissions', stayInput(patient._id, alternate._id)).expect(409);
  const item = {
    category: 'Room / bed',
    description: 'Room night',
    quantity: 2,
    unitPaise: 125025,
    requestId: randomUUID(),
  };
  await write(frontDesk, 'post', url + '/items', item).expect(403);
  await write(admin, 'post', url + '/items', item).expect(200);
  assert.equal((await write(admin, 'post', url + '/items', item)).body.items.length, 1);
  const receipt = (
    await write(admin, 'post', url + '/items', {
      ...item,
      description: 'Demo lab',
      category: 'Lab',
      quantity: 1,
      unitPaise: 45075,
      requestId: randomUUID(),
    }).expect(200)
  ).body;
  assert.equal(receipt.bill.total, 295125);
  const discharge = {
    diagnosis: 'Demo observation',
    summary: 'Observation complete',
    advice: 'Return for review',
    followUp: 'Demo clinic review',
    dischargedAt: new Date().toISOString(),
  };
  await write(admin, 'post', url + '/discharge', discharge).expect(409);
  const payment = { amountPaise: 100000, mode: 'UPI', reference: 'DEMO', requestId: randomUUID() };
  assert.equal(
    (await write(admin, 'post', url + '/payments', payment).expect(200)).body.bill.status,
    'Partially Paid',
  );
  assert.equal((await write(admin, 'post', url + '/payments', payment)).body.bill.paid, 100000);
  await write(admin, 'post', url + '/payments', {
    ...payment,
    requestId: randomUUID(),
    amountPaise: 195126,
  }).expect(409);
  await write(admin, 'post', url + '/discharge', discharge).expect(409);
  assert.equal(
    (
      await write(admin, 'post', url + '/payments', {
        ...payment,
        requestId: randomUUID(),
        amountPaise: 195125,
      })
    ).body.bill.status,
    'Paid',
  );
  assert.equal(
    (await write(admin, 'post', url + '/discharge', discharge).expect(200)).body.status,
    'Discharged',
  );
  assert.equal(
    (await admin.get('/api/beds')).body.find((b) => b._id === bed._id).status,
    'Available',
  );
  await write(admin, 'post', url + '/items', { ...item, requestId: randomUUID() }).expect(409);
  const history = (await admin.get('/api/patients/' + patient._id).expect(200)).body;
  assert.equal(history.visits[0].consultation.diagnosis, note.diagnosis);
  assert.equal(history.stays[0].discharge.summary, discharge.summary);
  await write(frontDesk, 'post', '/admissions', stayInput(other._id, bed._id)).expect(201);
});

test('concurrent claims allow exactly one patient to occupy a bed', async () => {
  const bed = await newBed('T-201');
  const patients = await Promise.all(['Concurrency One', 'Concurrency Two'].map(newPatient));
  const responses = await Promise.all(
    patients.map((p) => write(admin, 'post', '/admissions', stayInput(p._id, bed._id))),
  );
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  const stay = responses.find((r) => r.status === 201).body,
    url = '/admissions/' + stay._id;
  await write(admin, 'post', url + '/items', {
    category: 'Lab',
    description: 'Demo line',
    quantity: 1,
    unitPaise: 9988,
    requestId: randomUUID(),
  });
  const payments = await Promise.all(
    [1, 2].map(() =>
      write(admin, 'post', url + '/payments', {
        amountPaise: 9988,
        mode: 'Cash',
        requestId: randomUUID(),
      }),
    ),
  );
  assert.deepEqual(payments.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await admin.get('/api' + url)).body.bill.balance, 0);
});

test('doctor scope, slot cancellation, input validation, maintenance and session revocation', async () => {
  await request(app).get('/api/patients').expect(401);
  await request(app).post('/api/auth/logout').expect(403);
  await write(admin, 'post', '/patients', {
    ...person('Invalid birth date'),
    dob: '2050-01-01',
  }).expect(422);
  const p = await newPatient('Schedule Test');
  const booking = {
    patient: p._id,
    doctor: secondDoctor.id,
    date: dayKey(),
    time: '09:30',
    reason: 'Fictional visit',
  };
  const visit = (await write(admin, 'post', '/appointments', booking)).body;
  await clinician.get('/api/appointments/' + visit._id).expect(404);
  await clinician.get('/api/patients/' + p._id).expect(404);
  assert.ok(!(await clinician.get('/api/patients')).body.some((patient) => patient._id === p._id));
  assert.ok(
    (await clinician.get('/api/appointments')).body.every((v) => v.doctor._id === doctor.id),
  );
  await write(admin, 'patch', '/appointments/' + visit._id + '/status', {
    status: 'Cancelled',
  }).expect(200);
  await write(admin, 'post', '/appointments', booking).expect(201);
  await write(admin, 'post', '/appointments', { ...booking, time: '20:00' }).expect(422);
  const bed = await newBed('T-301');
  await write(admin, 'patch', '/beds/' + bed._id + '/status', { status: 'Maintenance' }).expect(
    204,
  );
  await write(admin, 'post', '/admissions', stayInput(p._id, bed._id)).expect(409);
  await write(frontDesk, 'patch', '/beds/' + bed._id + '/status', { status: 'Available' }).expect(
    403,
  );
  const temporary = request.agent(app);
  const signIn = await login(temporary, 'Admin');
  const previousCookie = signIn.headers['set-cookie'][0].split(';')[0];
  await write(temporary, 'post', '/auth/logout', {}).expect(204);
  await request(app).get('/api/auth/me').set('Cookie', previousCookie).expect(401);
});
