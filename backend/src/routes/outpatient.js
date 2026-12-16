import { Router } from 'express';
import { z } from 'zod';
import { Appointment } from '../models/index.js';
import { allow } from '../middlewares/auth.js';
import { validate, validateId } from '../middlewares/validate.js';
import { bookingForm, consultationForm } from '../validators/forms.js';
import {
  visitRefs,
  doctorScope,
  bookVisit,
  changeVisit,
  consult,
  getVisit,
} from '../services/outpatient.js';

export const outpatientRoutes = Router();
outpatientRoutes.param('id', validateId);
outpatientRoutes.use(allow('Admin', 'Reception', 'Doctor'));
const desk = allow('Admin', 'Reception');
outpatientRoutes.get('/', async (req, res) =>
  res.json(
    await Appointment.find(doctorScope(req.user)).populate(visitRefs).sort({ date: -1, time: 1 }),
  ),
);
outpatientRoutes.get('/:id', async (req, res) => res.json(await getVisit(req.params.id, req.user)));
outpatientRoutes.post('/', desk, validate(bookingForm), async (req, res) =>
  res.status(201).json(await bookVisit(req.body)),
);
outpatientRoutes.patch(
  '/:id/status',
  desk,
  validate(z.strictObject({ status: z.enum(['Confirmed', 'Checked-in', 'Cancelled']) })),
  async (req, res) => res.json(await changeVisit(req.params.id, req.user, req.body.status)),
);
outpatientRoutes.post(
  '/:id/consultation',
  allow('Admin', 'Doctor'),
  validate(consultationForm),
  async (req, res) => res.json(await consult(req.params.id, req.user, req.body)),
);
