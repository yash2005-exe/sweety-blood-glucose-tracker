import { Link } from 'react-router-dom';
import { SLOTS } from '../utils/constants.js';
import { CheckIcon, PlusIcon } from './icons.jsx';

const R = 68;
const C = 2 * Math.PI * R;
const GAP = 28; // arc gap; must exceed the stroke width (16) because round caps overhang
const SEG = C / SLOTS.length - GAP;

/** Four arcs = four daily slots. Filled arcs are logged readings. */
export default function DayRing({ readings = [], date }) {
  const bySlot = new Map(readings.map((r) => [r.slot, r]));
  const count = bySlot.size;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center lg:flex-col xl:flex-row">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 176 176" className="h-full w-full -rotate-90" role="img" aria-label={`${count} of ${SLOTS.length} readings logged today`}>
          {SLOTS.map((slot, i) => (
            <circle
              key={slot.value}
              cx="88"
              cy="88"
              r={R}
              fill="none"
              strokeWidth="16"
              strokeLinecap="round"
              stroke={bySlot.has(slot.value) ? '#7448DB' : '#EEE7FF'}
              strokeDasharray={`${SEG} ${C - SEG}`}
              strokeDashoffset={-(i * (C / SLOTS.length) + GAP / 2)}
            />
          ))}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="font-display text-5xl font-semibold leading-none">
            {count}<span className="text-2xl text-ink-mute">/{SLOTS.length}</span>
          </span>
          <span className="mt-1 text-xs font-medium text-ink-soft">logged today</span>
        </div>
      </div>

      <ul className="w-full space-y-2" aria-label="Today's slots">
        {SLOTS.map((slot) => {
          const r = bySlot.get(slot.value);
          return (
            <li key={slot.value} className="flex items-center justify-between rounded-2xl bg-lilac-25 px-3.5 py-2.5 text-sm">
              <span className="flex items-center gap-2.5">
                <span className={`grid h-6 w-6 place-items-center rounded-full ${r ? 'bg-lilac-600 text-white' : 'bg-lilac-100 text-lilac-400'}`}>
                  {r ? <CheckIcon className="h-3.5 w-3.5" strokeWidth={2.4} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                </span>
                <span className="font-medium">{slot.label}</span>
              </span>
              {r ? (
                <span className="font-display text-base font-semibold">{r.value} <span className="font-sans text-xs font-normal text-ink-mute">mg/dL</span></span>
              ) : (
                <Link to={`/readings/new?slot=${slot.value}&date=${date}`} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-lilac-700 hover:bg-lilac-100">
                  <PlusIcon className="h-3.5 w-3.5" /> Add
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
