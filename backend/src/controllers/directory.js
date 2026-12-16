import { Patient, Doctor, Appointment, BedUse } from '../models/index.js';
import { presentStay, stayRefs } from '../services/inpatient.js';
import { doctorScope, visitRefs } from '../services/outpatient.js';
import { requireRecord } from '../utils/errors.js';

export async function listPatients(req, res) {
  let filter = {};
  if (req.user.role === 'Doctor') {
    const scope = doctorScope(req.user);
    const [outpatients, inpatients] = await Promise.all([
      Appointment.distinct('patient', scope),
      BedUse.distinct('patient', { ...scope, kind: 'Admission' }),
    ]);
    filter = { _id: { $in: [...outpatients, ...inpatients] } };
  }
  res.json(await Patient.find(filter).sort({ createdAt: -1 }));
}
export const addPatient = async (req, res) => res.status(201).json(await Patient.create(req.body));
export const editPatient = async (req, res) =>
  res.json(
    requireRecord(
      await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true }),
      'Patient',
    ),
  );
export async function profile(req, res) {
  const patient = requireRecord(await Patient.findById(req.params.id), 'Patient');
  const filter = { patient: patient._id, ...doctorScope(req.user) };
  const [visits, stays] = await Promise.all([
    Appointment.find(filter).populate(visitRefs).sort({ date: -1, time: -1 }),
    BedUse.find({ ...filter, kind: 'Admission' })
      .populate(stayRefs)
      .sort({ admittedAt: -1 }),
  ]);
  if (req.user.role === 'Doctor') {
    requireRecord(visits.length || stays.length, 'Patient');
    const clinicalStays = stays.map((stay) => {
      const { items, payments, ...clinical } = stay.toObject();
      return clinical;
    });
    return res.json({ patient, visits, stays: clinicalStays });
  }
  res.json({ patient, visits, stays: stays.map(presentStay) });
}
export const listDoctors = async (_req, res) => res.json(await Doctor.find().sort('name'));
export const addDoctor = async (req, res) => res.status(201).json(await Doctor.create(req.body));
export const editDoctor = async (req, res) =>
  res.json(
    requireRecord(await Doctor.findByIdAndUpdate(req.params.id, req.body, { new: true }), 'Doctor'),
  );
