export const SLOTS = [
  { value: 'MORNING', label: 'Morning (fasting)', short: 'Morning' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast', short: 'Breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch', short: 'Lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner', short: 'Dinner' },
];

export const MAX_READINGS_PER_DAY = SLOTS.length;
export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

export const slotLabel = (value) => SLOTS.find((s) => s.value === value)?.label ?? value;
