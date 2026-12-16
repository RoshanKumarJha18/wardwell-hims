import { Bed, BedUse, Doctor, Patient } from '../models/index.js';
import { HttpError, requireRecord } from '../utils/errors.js';

export const stayRefs = ['patient', 'doctor', 'bed'];
export function billTotals(stay) {
  const total = stay.items.reduce((sum, item) => sum + item.quantity * item.unitPaise, 0);
  const paid = stay.payments.reduce((sum, payment) => sum + payment.amountPaise, 0);
  return {
    subtotal: total,
    total,
    paid,
    balance: total - paid,
    status: total > 0 && paid === total ? 'Paid' : paid ? 'Partially Paid' : 'Unpaid',
  };
}
export function presentStay(stay) {
  return { ...stay.toObject(), bill: billTotals(stay) };
}
export async function findStay(id) {
  return requireRecord(
    await BedUse.findOne({ _id: id, kind: 'Admission' }).populate(stayRefs),
    'Admission',
  );
}
export async function admit(data) {
  const [patient, doctor, bed] = await Promise.all([
    Patient.findById(data.patient),
    Doctor.findById(data.doctor),
    Bed.findById(data.bed),
  ]);
  requireRecord(patient, 'Patient');
  requireRecord(bed, 'Bed');
  requireRecord(doctor, 'Doctor');
  const stay = await BedUse.create({
    ...data,
    kind: 'Admission',
    status: 'Admitted',
    department: doctor.department,
  });
  return presentStay(await stay.populate(stayRefs));
}
export async function bedInventory() {
  const [beds, uses] = await Promise.all([
    Bed.find().sort({ ward: 1, number: 1 }).lean(),
    BedUse.find({ active: true }).populate('patient', 'name uhid').lean(),
  ]);
  const byBed = new Map(uses.map((use) => [String(use.bed), use]));
  return beds.map((bed) => {
    const use = byBed.get(String(bed._id));
    return {
      ...bed,
      status: use?.kind === 'Admission' ? 'Occupied' : use?.status || 'Available',
      patient: use?.patient,
      admissionId: use?.kind === 'Admission' ? use._id : undefined,
    };
  });
}
export async function changeBedStatus(id, status) {
  requireRecord(await Bed.findById(id), 'Bed');
  const use = await BedUse.findOne({ bed: id, active: true });
  if (use?.kind === 'Admission')
    throw new HttpError(409, 'An occupied bed is released at discharge.');
  if (use) {
    use.status = status;
    use.active = status !== 'Available';
    await use.save();
  } else if (status !== 'Available') {
    await BedUse.create({ kind: 'Hold', bed: id, status });
  }
}
export function ensureActive(stay) {
  if (!stay.active) throw new HttpError(409, 'This admission has already been discharged.');
}
export async function postEntry(id, type, input) {
  const stay = await findStay(id);
  const existing = stay[type].find((item) => item.requestId === input.requestId);
  if (existing) {
    if (Object.entries(input).some(([key, value]) => existing[key] !== value))
      throw new HttpError(409, 'This request ID has already been used.');
    return presentStay(stay);
  }
  ensureActive(stay);
  if (type === 'payments' && input.amountPaise > billTotals(stay).balance)
    throw new HttpError(409, 'Payment exceeds the outstanding balance.');
  stay[type].push(type === 'payments' ? { ...input, paidAt: new Date() } : input);
  await stay.save();
  return presentStay(stay);
}
export async function discharge(id, input, user) {
  const stay = await findStay(id);
  ensureActive(stay);
  if (!stay.items.length) throw new HttpError(409, 'Add at least one bill item before discharge.');
  if (billTotals(stay).balance)
    throw new HttpError(409, 'Settle the outstanding balance before discharge.');
  if (new Date(input.dischargedAt) < stay.admittedAt)
    throw new HttpError(422, 'Discharge time must follow admission.');
  stay.discharge = { ...input, signedBy: user.name };
  stay.status = 'Discharged';
  stay.active = false;
  // The same write locks the final bill and removes the active bed/patient claims.
  await stay.save();
  return presentStay(stay);
}
