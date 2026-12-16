import { z } from 'zod';
import { objectId } from '../middlewares/validate.js';
import { chargeRates } from '../config/catalog.js';
import { dayKey } from '../utils/time.js';

const text = (size = 180) => z.string().trim().min(1, 'This field is required.').max(size);
const date = z.iso.date();
const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d ()-]{7,22}$/)
  .refine((v) => v.replace(/\D/g, '').length >= 7, 'Enter a phone number.');
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a 24-hour time.');
const slot = clock.refine((v) => /:(00|30)$/.test(v), 'Choose a half-hour slot.');

export const patientForm = z.strictObject({
  name: text(100),
  dob: date.refine((v) => v >= '1900-01-01' && v <= dayKey(), 'Enter a valid date of birth.'),
  gender: z.enum(['Female', 'Male', 'Other', 'Prefer not to say']),
  phone,
  address: text(350),
  emergencyContact: phone,
});
export const doctorForm = z
  .strictObject({
    name: text(100),
    department: text(80),
    speciality: text(100),
    days: z.array(z.int().min(0).max(6)).min(1).max(7),
    start: slot,
    end: slot,
  })
  .refine((v) => v.start < v.end, 'End time must follow start time.');
export const bookingForm = z.strictObject({
  patient: objectId,
  doctor: objectId,
  date,
  time: slot,
  reason: text(350),
});
export const consultationForm = z.strictObject({
  symptoms: text(1000),
  diagnosis: text(500),
  notes: text(1500),
  advice: text(1000),
  prescription: z.array(z.strictObject({ name: text(120), instructions: text(250) })).max(20),
});
export const bedForm = z.strictObject({
  ward: text(80),
  room: text(30),
  number: text(30),
  type: text(60),
});
export const stayForm = z.strictObject({
  patient: objectId,
  doctor: objectId,
  bed: objectId,
  reason: text(500),
  admittedAt: z.iso
    .datetime()
    .refine(
      (v) => new Date(v).getTime() <= Date.now() + 60000,
      'Admission time cannot be in the future.',
    ),
});
export const itemForm = z.strictObject({
  category: z.enum(chargeRates.map((r) => r.category)),
  description: text(160),
  quantity: z.int().min(1).max(999),
  unitPaise: z.int().min(1).max(100000000),
  requestId: z.uuid(),
});
export const paymentForm = z.strictObject({
  amountPaise: z.int().positive().max(99999999999),
  mode: z.enum(['Cash', 'Card', 'UPI', 'Bank transfer']),
  reference: z.string().trim().max(100).default(''),
  requestId: z.uuid(),
});
export const dischargeForm = z.strictObject({
  diagnosis: text(500),
  summary: text(1500),
  advice: text(1000),
  followUp: text(400),
  dischargedAt: z.iso
    .datetime()
    .refine(
      (v) => new Date(v).getTime() <= Date.now() + 60000,
      'Discharge time cannot be in the future.',
    ),
});
