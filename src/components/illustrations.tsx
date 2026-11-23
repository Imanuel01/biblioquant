export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="8" fill="#5e6ad2" />
      <path d="M9 12.5c4.2-1.6 8.6-1.2 11 1.5v14c-2.4-2.7-6.8-3.1-11-1.5z" fill="#fff" />
      <path
        d="M31 12.5c-4.2-1.6-8.6-1.2-11 1.5v14c2.4-2.7 6.8-3.1 11-1.5z"
        fill="#fff"
        fillOpacity=".55"
      />
    </svg>
  );
}
