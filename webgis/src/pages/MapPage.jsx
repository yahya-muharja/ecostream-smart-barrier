import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBarriers, getAlerts } from '../api/endpoints';
import MapView from '../components/MapView';
import StatusBadge from '../components/StatusBadge';
import Logo from '../components/Logo';

export default function MapPage({ onLogout, user }) {
  const [barriers, setBarriers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    Promise.all([getBarriers(), getAlerts('OPEN')])
      .then(([b, a]) => {
        setBarriers(b.data.data || []);
        setAlerts(a.data.data || []);
        setUpdatedAt(new Date());
        setError('');
      })
      .catch((err) => setError(err.response?.data?.message || 'Gagal memuat data barrier'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  if (loading) {
    return (
      <div className="eco-login">
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 40,
              height: 40,
              border: '3px solid #E2E8F0',
              borderTopColor: '#0D9488',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px',
            }}
          />
          <p style={{ color: '#64748B', margin: 0 }}>Memuat peta...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="eco-shell">
      <header className="eco-header">
        <div className="eco-brand">
          <Logo size={36} />
          <div>
            <h1>EcoStream</h1>
            <p>Monitoring Barrier Real-time</p>
          </div>
        </div>

        <div className="eco-header-right">
          <span className="eco-legend">
            <StatusBadge status="NORMAL" />
            <StatusBadge status="WARNING" />
            <StatusBadge status="CRITICAL" />
          </span>
          <span className="eco-updated">
            {barriers.length} barrier &middot; {alerts.length} alert
            {updatedAt ? ` · ${updatedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </span>
          <span className="eco-user">
            {user?.full_name} &middot; {user?.role}
          </span>
          <button className="eco-btn" onClick={onLogout}>
            Keluar
          </button>
        </div>
      </header>

      {error && (
        <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 20px', fontSize: 13 }}>
          {error}
        </div>
      )}

      <div className="eco-body">
        <aside className="eco-sidebar">
          <section className="eco-section">
            <h2>Alert Terbuka ({alerts.length})</h2>
            {alerts.length === 0 && <p className="eco-empty">Tidak ada alert terbuka.</p>}
            {alerts.map((a) => (
              <button
                key={a.alert_id}
                className="eco-alert"
                onClick={() => navigate(`/barrier/${a.device_id}`)}
              >
                <span className="eco-alert-title">
                  {a.alert_type === 'CAPACITY_CRITICAL_THRESHOLD'
                    ? 'Kapasitas kritis'
                    : a.alert_type === 'GEOFENCE_VIOLATION'
                    ? 'Keluar geofence'
                    : a.alert_type === 'DEVICE_OFFLINE_LWT'
                    ? 'Perangkat offline'
                    : a.alert_type || 'Alert'}
                </span>
                <span className="eco-alert-meta">
                  {a.device_id} &middot; {a.trigger_value} &middot;{' '}
                  {a.triggered_at
                    ? new Date(a.triggered_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '—'}
                </span>
              </button>
            ))}
          </section>

          <section className="eco-section">
            <h2>Titik Barrier ({barriers.length})</h2>
            {barriers.map((b) => (
              <button
                key={b.device_id}
                className="eco-device"
                onClick={() => navigate(`/barrier/${b.device_id}`)}
              >
                <span className="eco-device-top">
                  <span className="eco-device-name">{b.device_id}</span>
                  <StatusBadge status={b.capacity_status} />
                </span>
                <span className="eco-device-meta">
                  {b.location_name || 'Barrier IoT'} &middot; {b.capacity_percent}% &middot;{' '}
                  {b.connection_status}
                </span>
              </button>
            ))}
          </section>
        </aside>

        <main className="eco-main">
          <MapView barriers={barriers} onBarrierClick={(id) => navigate(`/barrier/${id}`)} />
        </main>
      </div>
    </div>
  );
}
