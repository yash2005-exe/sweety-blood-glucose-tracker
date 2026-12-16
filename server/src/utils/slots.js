// Single source of truth for the four permitted time slots.
const SLOTS = [
  { value: 'MORNING', label: 'Morning (fasting)' },
  { value: 'AFTER_BREAKFAST', label: 'After breakfast' },
  { value: 'AFTER_LUNCH', label: 'After lunch' },
  { value: 'AFTER_DINNER', label: 'After dinner' },
];

const SLOT_VALUES = SLOTS.map((s) => s.value);
const MAX_READINGS_PER_DAY = SLOTS.length; // 4
const MIN_VALUE = 40;
const MAX_VALUE = 600;

const slotLabel = (value) => SLOTS.find((s) => s.value === value)?.label ?? value;

// SQL expression that sorts rows in chronological slot order.
const SLOT_ORDER_SQL = `CASE "slot" ${SLOTS.map((s, i) => `WHEN '${s.value}' THEN ${i + 1}`).join(' ')} END`;

module.exports = { SLOTS, SLOT_VALUES, MAX_READINGS_PER_DAY, MIN_VALUE, MAX_VALUE, slotLabel, SLOT_ORDER_SQL };
