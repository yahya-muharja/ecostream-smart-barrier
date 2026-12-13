export default function Logo({ size = 36 }) {
  return (
    <img
      src="/logo-icon.png"
      alt="Logo EcoStream"
      height={size}
      style={{ display: 'block', flex: '0 0 auto', height: size, width: 'auto' }}
    />
  );
}
