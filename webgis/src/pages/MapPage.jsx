import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBarriers, getAlerts, getEvacuations, getHealth } from '../api/endpoints';
import MapView from '../components/MapView';
import StatusBadge from '../components/StatusBadge';
import Logo from '../components/Logo';

export default function MapPage({ onLogout, user }) {
  const [barriers, setBarriers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [totalEvacKg, setTotalEvacKg] = useState(0);
  const [health, setHealth] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    Promise.all([
      getBarriers(),
      getAlerts('OPEN'),
      getEvacuations().catch((e) => { console.warn('Gagal memuat total evakuasi', e); return { data: { total_weight_kg: 0 } }; }),
      getHealth().catch((e) => { console.warn('Gagal memuat status koneksi', e); return { data: null }; }),
    ])
      .then(([b, a, ev, h]) => {
        setBarriers(b.data.data || []);
        setAlerts(a.data.data || []);
        setTotalEvacKg(Number(ev.data.total_weight_kg || 0));
        setHealth(h.data || null);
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
          <button className="eco-btn eco-nav-btn is-active" onClick={() => navigate('/')}>
            Peta &amp; Ringkasan
          </button>
          <button className="eco-btn eco-nav-btn" onClick={() => navigate('/alerts')}>
            Pusat Peringatan
            {alerts.length > 0 && <span className="eco-nav-badge">{alerts.length}</span>}
          </button>
          <button className="eco-btn eco-nav-btn" onClick={() => navigate('/reports')}>
            Laporan Evakuasi
          </button>
          <button className="eco-btn" onClick={() => navigate('/about')}>
            Tentang
          </button>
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
            <h2>Daftar Unit Smart Barrier ({barriers.length})</h2>
            {barriers.map((b) => {
              const barColor = b.capacity_status === 'CRITICAL' ? '#EF4444' : b.capacity_status === 'WARNING' ? '#F59E0B' : '#10B981';
              return (
                <button
                  key={b.device_id}
                  className="eco-device"
                  style={{ borderLeftColor: barColor }}
                  onClick={() => navigate(`/barrier/${b.device_id}`)}
                >
                  <span className="eco-device-top">
                    <span className="eco-device-name">{b.device_id}</span>
                    <StatusBadge status={b.capacity_status} />
                  </span>
                  <span className="eco-device-meta">{b.location_name || 'Barrier IoT'}</span>
                  <span className="eco-cap-bar">
                    <span className="eco-cap-fill" style={{ width: `${Math.min(100, b.capacity_percent || 0)}%`, background: barColor, display: 'block' }} />
                  </span>
                  <span className="eco-device-metrics">
                    <span>Isi: <b>{b.capacity_percent}%</b></span>
                    <span>Beban: <b>{Number(b.weight_kg || 0).toFixed(1)} kg</b></span>
                    <span>Batt: <b>{b.battery_percent ?? '—'}%</b></span>
                  </span>
                </button>
              );
            })}
          </section>

          <section className="eco-section" aria-label="Status koneksi sistem">
            <div style={{ background: 'rgba(15,23,42,0.40)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 12, padding: 13, fontSize: 12 }}>
              <div style={{ fontWeight: 700, color: '#FFFFFF', marginBottom: 8 }}>
                <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: '#10B981', marginRight: 6 }} />
                Status Broker MQTT
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#94A3B8' }}>Broker MQTT</span>
                <span style={{ fontFamily: 'Consolas, monospace', color: '#99F6E4' }}>{health?.mqtt_broker || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#94A3B8' }}>Database</span>
                <span style={{ fontFamily: 'Consolas, monospace', color: '#99F6E4' }}>{health?.database || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#94A3B8' }}>Node Online</span>
                <span style={{ fontFamily: 'Consolas, monospace', color: '#10B981' }}>
                  {barriers.filter((b) => b.connection_status === 'ONLINE').length} / {barriers.length}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94A3B8' }}>Sync Terakhir</span>
                <span style={{ fontFamily: 'Consolas, monospace', color: '#99F6E4' }}>
                  {updatedAt ? updatedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—'}
                </span>
              </div>
            </div>
          </section>
        </aside>

        <div className="eco-maincol">
<div className="eco-kpi-grid">
        <div className="eco-kpi" style={{ '--accent': '#0D9488' }}>
          <div className="eco-kpi-label">Node Barrier Aktif (LWT)</div>
          <div className="eco-kpi-val">{barriers.filter((b) => b.connection_status === 'ONLINE').length} / {barriers.length}</div>
          <div className="eco-kpi-sub">Panel Surya 10 Wp &bull; Siklus 15 menit</div>
        </div>
        <div className="eco-kpi" style={{ '--accent': '#EF4444' }}>
          <div className="eco-kpi-label">Status Kritis (&ge; 80%)</div>
          <div className="eco-kpi-val" style={{ color: '#DC2626' }}>
            {barriers.filter((b) => b.capacity_status === 'CRITICAL').length} Node
          </div>
          <div className="eco-kpi-sub">{barriers.filter((b) => b.capacity_status === 'CRITICAL').map((b) => b.device_id).join(', ') || 'Tidak ada node kritis'}</div>
        </div>
        <div className="eco-kpi" style={{ '--accent': '#F59E0B' }}>
          <div className="eco-kpi-label">Peringatan Terbuka (OPEN)</div>
          <div className="eco-kpi-val" style={{ color: '#D97706' }}>{alerts.length} Alert</div>
          <div className="eco-kpi-sub">Klik kartu alert untuk membuka detail unit</div>
        </div>
        <div className="eco-kpi" style={{ '--accent': '#10B981' }}>
          <div className="eco-kpi-label">Total Sampah Terevakuasi</div>
          <div className="eco-kpi-val">{totalEvacKg.toFixed(1).replace('.', ',')} kg</div>
          <div className="eco-kpi-sub">Dari seluruh laporan K3 petugas</div>
        </div>
      </div>

              <main className="eco-main">
          <MapView barriers={barriers} onBarrierClick={(id) => navigate(`/barrier/${id}`)} />
        </main>
        </div>
      </div>
    </div>
  );
}
