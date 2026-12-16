// Informational colour bands only (mg/dL). Not medical advice; targets differ per person.
export function glucoseStatus(value) {
  if (value < 70) return { key: 'low', label: 'Low', className: 'bg-blush-100 text-blush-600' };
  if (value <= 180) return { key: 'in-range', label: 'In range', className: 'bg-mint-100 text-mint-700' };
  return { key: 'high', label: 'High', className: 'bg-amber-100 text-amber-700' };
}

export const formatAverage = (v) => (v == null ? null : Number(v).toFixed(1));

export const LOW = 70;
export const HIGH = 180;
