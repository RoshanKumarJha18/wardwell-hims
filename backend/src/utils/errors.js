export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function requireRecord(record, label) {
  if (!record) throw new HttpError(404, label + ' was not found.');
  return record;
}
