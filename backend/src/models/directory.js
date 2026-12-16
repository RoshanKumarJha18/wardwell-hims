import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const { Schema, model } = mongoose;
const user = new Schema(
  {
    name: String,
    email: { type: String, unique: true },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ['Admin', 'Reception', 'Doctor', 'Billing'] },
    doctorId: { type: Schema.Types.ObjectId, ref: 'Doctor' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const session = new Schema({
  digest: { type: String, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, expires: 0 },
});

const patient = new Schema(
  {
    uhid: {
      type: String,
      unique: true,
      default: () => 'WW-' + randomUUID().slice(0, 8).toUpperCase(),
    },
    name: String,
    dob: String,
    gender: String,
    phone: String,
    address: String,
    emergencyContact: String,
  },
  { timestamps: true },
);

const doctor = new Schema(
  {
    name: String,
    department: String,
    speciality: String,
    days: [Number],
    start: String,
    end: String,
  },
  { timestamps: true },
);

const bed = new Schema({
  number: { type: String, unique: true },
  ward: String,
  room: String,
  type: String,
});
export const User = model('User', user);
export const Session = model('Session', session);
export const Patient = model('Patient', patient);
export const Doctor = model('Doctor', doctor);
export const Bed = model('Bed', bed);
