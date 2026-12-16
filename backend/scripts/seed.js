import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/db/connect.js';
import { User, Patient, Doctor, Bed, BedUse, Appointment } from '../src/models/index.js';
import { reviewerAccounts, chargeRates } from '../src/config/catalog.js';
import { dayOffset } from '../src/utils/time.js';

const id = (key) =>
  new mongoose.Types.ObjectId(
    createHash('sha256')
      .update('wardwell-demo/' + key)
      .digest('hex')
      .slice(0, 24),
  );
const add = (model, key, values) =>
  model.updateOne({ _id: id(key) }, { $setOnInsert: values }, { upsert: true });
const patients = [
  'Ananya Shah',
  'Arjun Mehta',
  'Meera Iyer',
  'Rohan Desai',
  'Diya Nair',
  'Kabir Rao',
  'Aisha Khan',
  'Neil Verma',
  'Tara Sen',
  'Ishaan Patel',
  'Maya Thomas',
  'Aarav Sethi',
  'Zoya Ali',
  'Dev Malhotra',
  'Sana Bose',
  'Vihaan Das',
  'Leela Roy',
  'Rehan Kapoor',
  'Avni Joshi',
  'Nikhil Menon',
  'Siya Jain',
  'Aryan Sinha',
  'Riya Vyas',
  'Kiran Suri',
];
const doctors = [
  ['Dr. Kavya Menon', 'General Medicine', 'Internal medicine'],
  ['Dr. Rishi Shah', 'Orthopaedics', 'Joint care'],
  ['Dr. Mira Kapoor', 'Cardiology', 'Cardiology'],
  ['Dr. Anil Rao', 'Neurology', 'Neurology'],
  ['Dr. Sara Dutta', 'Paediatrics', 'Paediatric medicine'],
  ['Dr. Leena Sethi', 'Dermatology', 'Dermatology'],
];
const wardNames = ['Maple Ward', 'Cedar Ward', 'Willow Ward'];
async function seed() {
  const password = process.env.DEMO_PASSWORD;
  if (!password || password.length < 12)
    throw new Error('Provide DEMO_PASSWORD (12 or more characters), or run npm run setup first.');
  await connectDatabase();
  for (const [i, [name, department, speciality]] of doctors.entries()) {
    await add(Doctor, 'doctor' + i, {
      name,
      department,
      speciality,
      days: [0, 1, 2, 3, 4, 5, 6],
      start: '08:00',
      end: '18:00',
    });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  for (const [role, email] of Object.entries(reviewerAccounts)) {
    await add(User, role, {
      role,
      email,
      name: {
        Admin: 'Alex Morgan',
        Reception: 'Sam Rivera',
        Doctor: doctors[0][0],
        Billing: 'Mina Roy',
      }[role],
      passwordHash,
      ...(role === 'Doctor' && { doctorId: id('doctor0') }),
    });
  }
  for (const [i, name] of patients.entries()) {
    await add(Patient, 'patient' + i, {
      name,
      uhid: 'WW-' + (10001 + i),
      gender: i % 2 ? 'Male' : 'Female',
      dob: 1972 + ((i * 3) % 39) + '-06-14',
      phone: '555010' + String(i).padStart(4, '0'),
      emergencyContact: '555011' + String(i).padStart(4, '0'),
      address: i + 1 + ' Sample Lane, Demo City',
    });
  }
  for (let i = 0; i < 18; i++) {
    const ward = Math.floor(i / 6);
    await add(Bed, 'bed' + i, {
      number: ['M', 'C', 'W'][ward] + '-' + (101 + (i % 6)),
      room: String(101 + Math.floor(i / 2)),
      ward: wardNames[ward],
      type: ['General', 'Semi-private', 'Private'][ward],
    });
  }
  for (let offset = -6; offset <= 0; offset++) {
    const count = [7, 10, 8, 12, 9, 14, 10][offset + 6];
    for (let i = 0; i < count; i++) {
      const doctorIndex = i % 6;
      const status =
        offset < 0
          ? i % 5 === 1
            ? 'Cancelled'
            : 'Completed'
          : ['Checked-in', 'Confirmed', 'Booked', 'Completed', 'Booked'][i % 5];
      await add(Appointment, 'visit' + offset + '/' + i, {
        patient: id('patient' + ((i + offset + 24) % 24)),
        doctor: id('doctor' + doctorIndex),
        department: doctors[doctorIndex][1],
        date: dayOffset(offset),
        time: String(9 + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'),
        reason: ['Routine follow-up', 'Scheduled review', 'Outpatient consultation'][i % 3],
        status,
        reservesSlot: status !== 'Cancelled',
        ...(status === 'Completed' && {
          consultation: {
            symptoms: 'Routine review',
            diagnosis: 'Demo follow-up',
            notes: 'Fictional visit reviewed.',
            advice: 'Attend the scheduled follow-up.',
            prescription: [],
            signedAt: new Date(dayOffset(offset) + 'T04:30:00Z'),
          },
        }),
      });
    }
  }
  for (let i = 0; i < 8; i++) {
    await add(BedUse, 'stay' + i, {
      kind: 'Admission',
      active: true,
      status: 'Admitted',
      patient: id('patient' + (i + 10)),
      doctor: id('doctor' + (i % 6)),
      bed: id('bed' + i * 2),
      admittedAt: new Date(Date.now() - (i + 1) * 86400000),
      department: doctors[i % 6][1],
      reason: 'Overnight observation',
      items: chargeRates.slice(0, 2).map((rate) => ({ ...rate, quantity: 1 })),
      payments: i % 3 === 0 ? [{ amountPaise: 50000, mode: 'Cash', paidAt: new Date() }] : [],
    });
  }
  for (const [i, status] of [
    [15, 'Cleaning'],
    [17, 'Maintenance'],
  ])
    await add(BedUse, 'hold' + i, { kind: 'Hold', bed: id('bed' + i), active: true, status });
  console.log(
    'Seed complete. Reviewer account emails:',
    Object.values(reviewerAccounts).join(', '),
  );
}
try {
  await seed();
} catch (error) {
  console.error(
    'Seed failed.',
    error.code || error.name,
    error.name === 'Error' ? error.message : 'Check database and configuration.',
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
