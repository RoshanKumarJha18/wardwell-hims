import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid record.');
export const validate = (schema) => (req, _res, next) => {
  req.body = schema.parse(req.body);
  next();
};
export function validateId(req, _res, next, value) {
  objectId.parse(value);
  next();
}
