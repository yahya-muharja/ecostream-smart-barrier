export default function Logo({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label="Logo EcoStream"
      style={{ display: 'block', flex: '0 0 auto', width: size, height: size }}
    >
      <rect width="64" height="64" rx="16" fill="#0D9488" />
      <path
        d="M10 40c6 0 6-5 12-5s6 5 12 5 6-5 12-5 6 5 8 5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M10 28c6 0 6-5 12-5s6 5 12 5 6-5 12-5 6 5 8 5"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
