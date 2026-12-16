const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
};
const make = (children) =>
  function Icon(props) {
    return <svg {...base} {...props}>{children}</svg>;
  };

export const HomeIcon = make(<><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10" /></>);
export const PlusIcon = make(<><path d="M12 5v14M5 12h14" /></>);
export const ListIcon = make(<><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r=".8" /><circle cx="4" cy="12" r=".8" /><circle cx="4" cy="18" r=".8" /></>);
export const ChartIcon = make(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>);
export const UserIcon = make(<><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>);
export const LogoutIcon = make(<><path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9" /></>);
export const PencilIcon = make(<><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></>);
export const TrashIcon = make(<><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></>);
export const CheckIcon = make(<><path d="m5 12.5 4.5 4.5L19 7.5" /></>);
export const AlertIcon = make(<><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" /></>);
export const CalendarIcon = make(<><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></>);

export function DropIcon({ size = 24, ...props }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" {...props}>
      <rect width="64" height="64" rx="18" fill="#7448DB" />
      <path d="M32 12c8 11 14 18 14 27a14 14 0 0 1-28 0c0-9 6-16 14-27z" fill="#FFE3EF" />
      <path d="M25 40a8 8 0 0 0 7 7" fill="none" stroke="#7448DB" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
