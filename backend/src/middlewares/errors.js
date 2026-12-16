import { ZodError } from 'zod';
import { HttpError } from '../utils/errors.js';

export function errors(error, _req, res, _next) {
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return res
      .status(422)
      .json({ error: [first.path.join('.'), first.message].filter(Boolean).join(' — ') });
  }
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    const messages = {
      doctor: 'This doctor already has an appointment in that slot.',
      bed: 'This bed is already in use. Choose an available bed.',
      patient: 'This patient already has an active admission.',
      number: 'That bed number is already registered.',
    };
    return res.status(409).json({ error: messages[field] || 'This record already exists.' });
  }
  if (error.name === 'VersionError')
    return res.status(409).json({ error: 'This record changed. Refresh it and try again.' });
  if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
  if (error.type === 'entity.parse.failed')
    return res.status(400).json({ error: 'Send a valid JSON body.' });
  if (error.type === 'entity.too.large')
    return res.status(413).json({ error: 'Request is too large.' });
  console.error('Request failed:', error.name);
  res.status(500).json({ error: 'The request could not be completed.' });
}
