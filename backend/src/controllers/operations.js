import { Patient, Appointment, BedUse } from '../models/index.js';
import { billTotals, bedInventory } from '../services/inpatient.js';
import { dayKey, dayOffset } from '../utils/time.js';

export async function overview(_req, res) {
  const today = dayKey();
  const [patients, visits, beds, stays] = await Promise.all([
    Patient.countDocuments(),
    Appointment.find({ date: { $gte: dayOffset(-6), $lte: today } })
      .populate(['patient', 'doctor'])
      .sort({ time: 1 })
      .lean(),
    bedInventory(),
    BedUse.find({ kind: 'Admission', active: true }).lean(),
  ]);
  const todayVisits = visits.filter((v) => v.date === today);
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = dayOffset(index - 6);
    const daily = visits.filter((v) => v.date === date && v.status !== 'Cancelled');
    return {
      date,
      booked: daily.length,
      completed: daily.filter((v) => v.status === 'Completed').length,
    };
  });
  const bedCounts = { Available: 0, Occupied: 0, Cleaning: 0, Maintenance: 0 };
  for (const bed of beds) bedCounts[bed.status]++;
  res.json({
    today,
    patients,
    appointments: todayVisits.length,
    activeAdmissions: stays.length,
    dues: stays.reduce((sum, stay) => sum + billTotals(stay).balance, 0),
    bedCounts,
    week,
    todayVisits,
  });
}
