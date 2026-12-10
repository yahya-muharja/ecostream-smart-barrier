export default function StatusBadge({ status }) {
  const colors = {
    NORMAL: { bg: '#D1FAE5', text: '#065F46' },
    WARNING: { bg: '#FEF3C7', text: '#92400E' },
    CRITICAL: { bg: '#FEE2E2', text: '#991B1B' },
    ONLINE: { bg: '#D1FAE5', text: '#065F46' },
    OFFLINE: { bg: '#FEE2E2', text: '#991B1B' },
  };
  const c = colors[status] || colors.NORMAL;
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 9999,
        fontSize: 12,
        fontWeight: 600,
        background: c.bg,
        color: c.text,
        textTransform: 'uppercase',
      }}
    >
      {status}
    </span>
  );
}
