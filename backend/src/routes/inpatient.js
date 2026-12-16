import { Router } from 'express';
import { z } from 'zod';
import { BedUse, Bed } from '../models/index.js';
import { allow } from '../middlewares/auth.js';
import { validate, validateId } from '../middlewares/validate.js';
import { bedForm, stayForm, itemForm, paymentForm, dischargeForm } from '../validators/forms.js';
import { chargeRates } from '../config/catalog.js';
import {
  stayRefs,
  admit,
  bedInventory,
  changeBedStatus,
  presentStay,
  findStay,
  postEntry,
  discharge,
} from '../services/inpatient.js';

export const inpatientRoutes = Router();
inpatientRoutes.param('id', validateId);
const desk = allow('Admin', 'Reception');
const finance = allow('Admin', 'Billing');
const readers = allow('Admin', 'Reception', 'Billing');
inpatientRoutes.get('/rates', readers, (_req, res) => res.json(chargeRates));
inpatientRoutes.get('/beds', desk, async (_req, res) => res.json(await bedInventory()));
inpatientRoutes.post('/beds', allow('Admin'), validate(bedForm), async (req, res) =>
  res.status(201).json(await Bed.create(req.body)),
);
inpatientRoutes.patch(
  '/beds/:id/status',
  allow('Admin'),
  validate(z.strictObject({ status: z.enum(['Available', 'Cleaning', 'Maintenance']) })),
  async (req, res) => {
    await changeBedStatus(req.params.id, req.body.status);
    res.sendStatus(204);
  },
);
inpatientRoutes.get('/admissions', readers, async (_req, res) =>
  res.json(
    (await BedUse.find({ kind: 'Admission' }).populate(stayRefs).sort({ admittedAt: -1 })).map(
      presentStay,
    ),
  ),
);
inpatientRoutes.get('/admissions/:id', readers, async (req, res) =>
  res.json(presentStay(await findStay(req.params.id))),
);
inpatientRoutes.post('/admissions', desk, validate(stayForm), async (req, res) =>
  res.status(201).json(await admit(req.body)),
);
inpatientRoutes.post('/admissions/:id/items', finance, validate(itemForm), async (req, res) =>
  res.json(await postEntry(req.params.id, 'items', req.body)),
);
inpatientRoutes.post('/admissions/:id/payments', finance, validate(paymentForm), async (req, res) =>
  res.json(await postEntry(req.params.id, 'payments', req.body)),
);
inpatientRoutes.post('/admissions/:id/discharge', desk, validate(dischargeForm), async (req, res) =>
  res.json(await discharge(req.params.id, req.body, req.user)),
);
