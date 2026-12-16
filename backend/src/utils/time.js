const hospitalDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export const dayKey = (value = new Date()) => hospitalDate.format(value);
export function dayOffset(offset) {
  return dayKey(new Date(Date.now() + offset * 86400000));
}
export function weekday(date) {
  return new Date(date + 'T12:00:00Z').getUTCDay();
}
