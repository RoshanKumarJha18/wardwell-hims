import { Doctor, Patient, Appointment } from '../models/index.js';
import { requireRecord, HttpError } from '../utils/errors.js';
import { dayKey, weekday } from '../utils/time.js';

export const visitRefs = ['patient', 'doctor'];
export const doctorScope = (user) =>
  user.role === 'Doctor' ? { doctor: user.doctorId || null } : {};
export async function getVisit(id, user) {
  return requireRecord(
    await Appointment.findOne({ _id: id, ...doctorScope(user) }).populate(visitRefs),
    'Appointment',
  );
}
export async function bookVisit(input) {
  const [doctor, patient] = await Promise.all([
    Doctor.findById(input.doctor),
    Patient.findById(input.patient),
  ]);
  requireRecord(doctor, 'Doctor');
  requireRecord(patient, 'Patient');
  if (input.date < dayKey()) throw new HttpError(422, 'Choose today or a future appointment date.');
  if (
    !doctor.days.includes(weekday(input.date)) ||
    input.time < doctor.start ||
    input.time >= doctor.end
  ) {
    throw new HttpError(422, 'Choose a slot within the doctor’s availability.');
  }
  const visit = await Appointment.create({ ...input, department: doctor.department });
  return visit.populate(visitRefs);
}
const transitions = {
  Booked: ['Confirmed', 'Checked-in', 'Cancelled'],
  Confirmed: ['Checked-in', 'Cancelled'],
  'Checked-in': ['Cancelled'],
  Completed: [],
  Cancelled: [],
};
export async function changeVisit(id, user, status) {
  const visit = await getVisit(id, user);
  if (!transitions[visit.status].includes(status))
    throw new HttpError(409, 'This appointment cannot change to ' + status + '.');
  visit.status = status;
  visit.reservesSlot = status !== 'Cancelled';
  return visit.save();
}
export async function consult(id, user, data) {
  const visit = await getVisit(id, user);
  if (['Cancelled', 'Completed'].includes(visit.status))
    throw new HttpError(409, 'This visit is already closed.');
  visit.consultation = { ...data, signedAt: new Date() };
  visit.status = 'Completed';
  return visit.save();
}
