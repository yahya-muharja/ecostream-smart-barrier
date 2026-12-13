export default function Logo({ size = 36, className = '' }) {
  return (
    <img
      src="/logo-ecostream.svg"
      alt="EcoStream Logo"
      width={size}
      height={size}
      className={className}
      style={{
        display: 'block',
        flex: '0 0 auto',
        width: size,
        height: size,
      }}
    />
  );
}
