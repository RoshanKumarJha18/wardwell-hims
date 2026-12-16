const india = 'Asia/Kolkata';
export const money = (paise) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: india }).format(new Date());
export const formatDate = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  value
    ? new Intl.DateTimeFormat('en-GB', { timeZone: india, ...options }).format(new Date(value))
    : '—';
export function timeLabel(time) {
  const [hour, minute] = time.split(':').map(Number);
  return (hour % 12 || 12) + ':' + String(minute).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}
export const initials = (name) =>
  (name || '')
    .replace(/^Dr\. /, '')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .filter((_, i, a) => i === 0 || i === a.length - 1)
    .join('');
export function age(dob) {
  const now = today();
  return Number(now.slice(0, 4)) - Number(dob.slice(0, 4)) - (now.slice(5) < dob.slice(5) ? 1 : 0);
}
export const localInput = (value = new Date()) =>
  new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
