import { Router } from 'express';
import { allow } from '../middlewares/auth.js';
import { validate, validateId } from '../middlewares/validate.js';
import { patientForm, doctorForm } from '../validators/forms.js';
import * as directory from '../controllers/directory.js';

export const directoryRoutes = Router();
directoryRoutes.param('id', validateId);
const desk = allow('Admin', 'Reception');
directoryRoutes.get('/patients', allow('Admin', 'Reception', 'Doctor'), directory.listPatients);
directoryRoutes.post('/patients', desk, validate(patientForm), directory.addPatient);
directoryRoutes.get('/patients/:id', allow('Admin', 'Reception', 'Doctor'), directory.profile);
directoryRoutes.put('/patients/:id', desk, validate(patientForm), directory.editPatient);
directoryRoutes.get('/doctors', directory.listDoctors);
directoryRoutes.post('/doctors', allow('Admin'), validate(doctorForm), directory.addDoctor);
directoryRoutes.put('/doctors/:id', allow('Admin'), validate(doctorForm), directory.editDoctor);
