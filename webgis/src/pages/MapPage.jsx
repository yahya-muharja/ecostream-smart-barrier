import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBarriers, getAlerts, getEvacuations } from '../api/endpoints';
import AppShell from '../components/AppShell';
import MapView from '../components/MapView';
import StatusBadge from '../components/StatusBadge';

const barColor = (s) =>
  s === 'CRITICAL' ? '#EF4444' : s === 'WARNING' ? '#F59E0B' : '#10B981';

export default function MapPage() {
  const [barriers, setBarriers] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);
  const [totalEvacKg, setTotalEvacKg] = useState(0);
  const navigate = useNavigate();

  const load = useCallback(() => {
    Promise.all([
      getBarriers(),
      getAlerts('OPEN'),
      getEvacuations().catch((e) => { console.warn('Gagal memuat total evakuasi', e); return { data: { total_weight_kg: 0 } }; }),
    ])
      .then(([b, a, ev]) => {
        setBarriers(b.data.data || []);
        setAlerts(a.data.data || []);
        setTotalEvacKg(Number(ev.data.total_weight_kg || 0));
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
      <AppShell>
        <div className="proto-overview" aria-busy="true" aria-label="Memuat peta">
          <div className="eco-skeleton-kpis">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="eco-skeleton" style={{ height: 96 }} />
            ))}
          </div>
          <div className="proto-overview-grid">
            <div className="eco-skeleton" style={{ minHeight: 420 }} />
            <div className="eco-skeleton" style={{ minHeight: 420 }} />
          </div>
          <span className="sr-only" role="status">Memuat peta...</span>
        </div>
      </AppShell>
    );
  }

  const critical = barriers.filter((b) => b.capacity_status === 'CRITICAL');
  const online = barriers.filter((b) => b.connection_status === 'ONLINE').length;

  return (
    <AppShell>
      <div className="proto-overview">
        {error && (
          <div role="alert" style={{ background: 'var(--eco-error-container)', color: 'var(--eco-on-error-container)', padding: '10px 16px', borderRadius: 10, fontSize: 13 }}>
            {error}
          </div>
        )}

        <div className="eco-kpi-grid">
          <div className="eco-kpi" style={{ '--accent': 'var(--eco-primary)' }}>
            <div className="eco-kpi-label">Node Barrier Aktif (LWT)</div>
            <div className="eco-kpi-val">{online} / {barriers.length}</div>
            <div className="eco-kpi-sub">Panel Surya 10 Wp &bull; Siklus 15 menit</div>
          </div>
          <div className="eco-kpi" style={{ '--accent': 'var(--eco-status-critical)' }}>
            <div className="eco-kpi-label">Status Kritis (&ge; 80%)</div>
            <div className="eco-kpi-val" style={{ color: 'var(--eco-status-critical)' }}>{critical.length} Node</div>
            <div className="eco-kpi-sub">{critical.map((b) => b.device_id).join(', ') || 'Tidak ada node kritis'}</div>
          </div>
          <div className="eco-kpi" style={{ '--accent': 'var(--eco-status-warning)' }}>
            <div className="eco-kpi-label">Peringatan Terbuka (OPEN)</div>
            <div className="eco-kpi-val" style={{ color: 'var(--eco-on-warning-container)' }}>{alerts.length} Alert</div>
            <div className="eco-kpi-sub">Belum ditangani petugas</div>
          </div>
          <div className="eco-kpi" style={{ '--accent': 'var(--eco-status-normal)' }}>
            <div className="eco-kpi-label">Total Sampah Terevakuasi</div>
            <div className="eco-kpi-val">{totalEvacKg.toFixed(1).replace('.', ',')} kg</div>
            <div className="eco-kpi-sub">Dari seluruh laporan K3 petugas</div>
          </div>
        </div>

        {alerts.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} aria-label="Alert terbuka terbaru">
            {alerts.slice(0, 3).map((a) => (
              <button
                key={a.alert_id}
                type="button"
                className="eco-btn-sm eco-btn-ack"
                onClick={() => navigate(`/barrier/${a.device_id}`)}
              >
                {a.device_id} &bull; {a.trigger_value || a.alert_type} &bull; {a.alert_id}
              </button>
            ))}
          </div>
        )}

        <div className="proto-overview-grid">
          <section className="proto-map-card" aria-label="Peta interaktif">
            <div className="proto-card-head">
              <h2>Peta Interaktif Leaflet &mdash; Kanal Perkotaan Pulau Bengkalis</h2>
              <span className="proto-card-meta">Radius Geofence: 25 m (Haversine) &bull; OpenStreetMap Tiles</span>
            </div>
            <div className="proto-map-body">
              <MapView barriers={barriers} onBarrierClick={(id) => navigate(`/barrier/${id}`)} />
            </div>
          </section>

          <section className="eco-panel" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', minHeight: 0 }} aria-label="Daftar unit smart barrier">
            <div className="proto-card-head">
              <h2>Daftar Unit Smart Barrier</h2>
              <span className="proto-card-meta">
                {barriers.length} unit{updatedAt ? ` • ${updatedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}` : ''}
              </span>
            </div>
            <div className="proto-unit-list">
              {barriers.length === 0 && <p className="eco-empty">Belum ada data unit.</p>}
              {barriers.map((b) => {
                const c = barColor(b.capacity_status);
                return (
                  <button
                    key={b.device_id}
                    type="button"
                    className="proto-unit-row"
                    style={{ borderLeftColor: c }}
                    onClick={() => navigate(`/barrier/${b.device_id}`)}
                  >
                    <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="proto-unit-name">{b.device_id}</span>
                      <StatusBadge status={b.capacity_status} />
                    </span>
                    <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: 'var(--eco-text)', marginTop: 3 }}>
                      {b.location_name || 'Barrier IoT'}
                    </span>
                    <span style={{ display: 'block', height: 8, background: 'var(--eco-border)', borderRadius: 99, overflow: 'hidden', margin: '7px 0' }}>
                      <span style={{ display: 'block', height: '100%', width: `${Math.min(100, b.capacity_percent || 0)}%`, background: c, borderRadius: 99 }} />
                    </span>
                    <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 11.5, color: 'var(--eco-text-secondary)', fontFamily: "'Consolas', monospace" }}>
                      <span>Isi: <b>{b.capacity_percent}%</b></span>
                      <span>Beban: <b>{Number(b.weight_kg || 0).toFixed(1)} kg</b></span>
                      <span>Batt: <b>{b.battery_percent ?? '—'}%</b></span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
