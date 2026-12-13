import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllAlerts, patchAlert } from '../api/endpoints';
import { useAuth } from '../contexts/AuthContext';
import StatusBadge from '../components/StatusBadge';
import Logo from '../components/Logo';

const sevClass = (s) => (s === 'CRITICAL' ? 'b-critical' : s === 'HIGH' ? 'b-warning' : 'b-navy');
const badgeCls = { critical: 'b-critical', warning: 'b-warning', normal: 'b-normal' };

function Badge({ kind, children }) {
  const cls = badgeCls[kind] || sevClass(children) || 'b-navy';
  return <span className={`badge ${cls}`}>{children}</span>;
}

export default function AlertsPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    getAllAlerts()
      .then((r) => setAlerts(r.data.data || []))
      .catch(() => setError('Gagal memuat daftar peringatan'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const update = async (id, status) => {
    setBusyId(id);
    setError('');
    try {
      await patchAlert(id, status);
      setAlerts((list) => list.map((a) => (a.alert_id === id ? { ...a, status } : a)));
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memperbarui status alert');
    } finally {
      setBusyId(null);
    }
  };

  const rows = alerts.filter((a) => filter === 'ALL' || a.status === filter);
  const openCount = alerts.filter((a) => a.status === 'OPEN').length;

  return (
    <div className="eco-shell">
      <header className="eco-header">
        <div className="eco-brand">
          <Logo size={36} />
          <div><h1>EcoStream</h1><p>WebGIS DLH Bengkalis</p></div>
        </div>
        <div className="eco-header-right">
          <button className="eco-btn" onClick={() => navigate('/')}>Peta &amp; Ringkasan</button>
          <button className="eco-btn eco-nav-btn is-active" onClick={() => navigate('/alerts')}>
            Pusat Peringatan{openCount > 0 && <span className="eco-nav-badge">{openCount}</span>}
          </button>
          <button className="eco-btn" onClick={() => navigate('/reports')}>Laporan Evakuasi</button>
          <button className="eco-btn" onClick={() => navigate('/about')}>Tentang</button>
          <button className="eco-btn" onClick={logout}>Keluar</button>
        </div>
      </header>

      <main className="eco-page">
        <div className="eco-page-inner">
          <div className="eco-toolbar-row">
            <div className="eco-tabs">
              {[['ALL', `Semua Alert (${alerts.length})`], ['OPEN', 'OPEN'], ['ACKNOWLEDGED', 'ACKNOWLEDGED'], ['RESOLVED', 'RESOLVED']].map(([k, label]) => (
                <button key={k} className={`eco-tab-btn${filter === k ? ' active' : ''}`} onClick={() => setFilter(k)}>{label}</button>
              ))}
            </div>
          </div>
          <p style={{ margin: '-6px 0 14px', fontSize: 12, color: '#64748B' }}>
            OPEN = belum ditangani petugas &bull; ACKNOWLEDGED = sedang ditangani &bull; RESOLVED = selesai dan terverifikasi.
          </p>

          {error && <div className="eco-notice" style={{ background: '#FEE2E2', color: '#991B1B' }}>{error}</div>}

          <section className="eco-panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="eco-panel-head">
              <h2 style={{ margin: 0 }}>Log Peringatan Kritis, Geofencing &amp; Konektivitas</h2>
              <span style={{ fontSize: 12, color: '#64748B' }}>Notifikasi lapangan: aplikasi Android petugas</span>
            </div>
            <div className="eco-table-wrap">
              <table className="eco-tbl">
                <thead>
                  <tr><th>Alert ID</th><th>Perangkat &amp; Lokasi</th><th>Tipe Peringatan</th><th>Nilai Pemicu</th><th>Severity</th><th>Status</th><th>Aksi Operator</th></tr>
                </thead>
                <tbody>
                  {loading && <tr><td colSpan="7" style={{ color: '#64748B' }}>Memuat peringatan...</td></tr>}
                  {!loading && rows.length === 0 && <tr><td colSpan="7" style={{ color: '#64748B' }}>Tidak ada alert pada filter ini.</td></tr>}
                  {rows.map((a) => (
                    <tr key={a.alert_id}>
                      <td><b>{a.alert_id}</b><div className="eco-cell-sub">{a.triggered_at ? new Date(a.triggered_at).toLocaleString('id-ID') : ''}</div></td>
                      <td><b>{a.device_id}</b><div className="eco-cell-sub">{a.location_name || ''}</div></td>
                      <td style={{ fontFamily: 'Consolas, monospace' }}>{a.alert_type}</td>
                      <td><b>{a.trigger_value || '-'}</b></td>
                      <td>{a.severity ? <Badge kind={a.severity === 'CRITICAL' ? 'critical' : a.severity === 'HIGH' ? 'warning' : 'normal'}>{a.severity}</Badge> : '-'}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td>
                        {a.status === 'OPEN' && (
                          <button className="eco-btn-sm eco-btn-ack" disabled={busyId === a.alert_id} onClick={() => update(a.alert_id, 'ACKNOWLEDGED')}>Acknowledge</button>
                        )}
                        {a.status === 'ACKNOWLEDGED' && (
                          <button className="eco-btn-sm eco-btn-res" disabled={busyId === a.alert_id} onClick={() => update(a.alert_id, 'RESOLVED')}>Tandai Selesai</button>
                        )}
                        {a.status === 'RESOLVED' && <span style={{ color: '#64748B', fontSize: 11.5 }}>Terverifikasi</span>}
                        {' '}
                        <button className="eco-btn-sm" style={{ background: '#F1F5F9', color: '#1E3A5F' }} onClick={() => navigate(`/barrier/${a.device_id}`)}>Detail</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
