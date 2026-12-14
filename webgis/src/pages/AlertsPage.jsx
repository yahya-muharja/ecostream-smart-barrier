import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllAlerts, patchAlert } from '../api/endpoints';
import StatusBadge from '../components/StatusBadge';
import AppShell from '../components/AppShell';

const sevClass = (s) => (s === 'CRITICAL' ? 'b-critical' : s === 'HIGH' ? 'b-warning' : 'b-navy');
const badgeCls = { critical: 'b-critical', warning: 'b-warning', normal: 'b-normal' };

function Badge({ kind, children }) {
  const cls = badgeCls[kind] || sevClass(children) || 'b-navy';
  return <span className={`badge ${cls}`}>{children}</span>;
}

function AlertRow({ alert, onUpdate, onNavigate, busyId }) {
  return (
    <tr>
      <td>
        <b>{alert.alert_id}</b>
        <div className="eco-cell-sub">{alert.triggered_at ? new Date(alert.triggered_at).toLocaleString('id-ID') : ''}</div>
      </td>
      <td>
        <b>{alert.device_id}</b>
        <div className="eco-cell-sub">{alert.location_name || ''}</div>
      </td>
      <td style={{ fontFamily: 'Consolas, monospace' }}>{alert.alert_type}</td>
      <td><b>{alert.trigger_value || '-'}</b></td>
      <td>
        {alert.severity ? <Badge kind={alert.severity === 'CRITICAL' ? 'critical' : alert.severity === 'HIGH' ? 'warning' : 'normal'}>{alert.severity}</Badge> : '-'}
      </td>
      <td><StatusBadge status={alert.status} /></td>
      <td>
        {alert.status === 'OPEN' && (
          <button className="eco-btn-sm eco-btn-ack" disabled={busyId === alert.alert_id} onClick={() => onUpdate(alert.alert_id, 'ACKNOWLEDGED')}>Acknowledge</button>
        )}
        {alert.status === 'ACKNOWLEDGED' && (
          <button className="eco-btn-sm eco-btn-res" disabled={busyId === alert.alert_id} onClick={() => onUpdate(alert.alert_id, 'RESOLVED')}>Tandai Selesai</button>
        )}
        {alert.status === 'RESOLVED' && <span style={{ color: 'var(--eco-text-secondary)', fontSize: 11.5 }}>Terverifikasi</span>}
        {' '}
        <button className="eco-btn-sm" style={{ background: 'var(--eco-surface-variant)', color: 'var(--eco-heading)' }} onClick={() => onNavigate(`/barrier/${alert.device_id}`)}>Detail</button>
      </td>
    </tr>
  );
}

function AlertRowSkeleton() {
  return (
    <tr>
      <td><div className="eco-skeleton" style={{ width: 120, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 160, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 80, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 60, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 70, height: 20, borderRadius: 99 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 80, height: 20, borderRadius: 99 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 100, height: 30, borderRadius: 6 }} /></td>
    </tr>
  );
}

function AlertCard({ alert, onUpdate, onNavigate, busyId }) {
  const sevColor = alert.severity === 'CRITICAL' ? '#EF4444' : alert.severity === 'HIGH' ? '#F59E0B' : '#10B981';
  const statusColor = alert.status === 'OPEN' ? '#EF4444' : alert.status === 'ACKNOWLEDGED' ? '#F59E0B' : '#10B981';
  return (
    <article style={{ padding: '14px 16px', background: '#fff', border: '1px solid var(--eco-border)', borderRadius: 10, borderLeft: `4px solid ${sevColor}`, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <b style={{ fontFamily: 'Consolas, monospace', fontSize: 13 }}>{alert.alert_id}</b>
          <div className="eco-cell-sub" style={{ marginTop: 2 }}>{alert.triggered_at ? new Date(alert.triggered_at).toLocaleString('id-ID') : ''}</div>
        </div>
        <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: 10, fontWeight: 700, background: `${sevColor}20`, color: sevColor }}>{alert.severity || '-'}</span>
      </div>
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--eco-text-secondary)' }}>
        <span><b>{alert.device_id}</b></span>
        <span>{alert.location_name || ''}</span>
        <span style={{ fontFamily: 'Consolas, monospace' }}>{alert.alert_type}</span>
        <span>Pemicu: <b>{alert.trigger_value || '-'}</b></span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <StatusBadge status={alert.status} />
        <span style={{ color: statusColor, fontWeight: 600, fontSize: 12 }}>{alert.status}</span>
        <button className="eco-btn-sm eco-btn-ack" disabled={busyId === alert.alert_id} onClick={() => onUpdate(alert.alert_id, 'ACKNOWLEDGED')} style={{ display: alert.status === 'OPEN' ? 'inline-flex' : 'none' }}>Acknowledge</button>
        <button className="eco-btn-sm eco-btn-res" disabled={busyId === alert.alert_id} onClick={() => onUpdate(alert.alert_id, 'RESOLVED')} style={{ display: alert.status === 'ACKNOWLEDGED' ? 'inline-flex' : 'none' }}>Tandai Selesai</button>
        {alert.status === 'RESOLVED' && <span style={{ color: 'var(--eco-text-secondary)', fontSize: 11.5 }}>Terverifikasi</span>}
        <button className="eco-btn-sm" style={{ background: 'var(--eco-surface-variant)', color: 'var(--eco-heading)', marginLeft: 'auto' }} onClick={() => onNavigate(`/barrier/${alert.device_id}`)}>Detail</button>
      </div>
    </article>
  );
}

function AlertCardSkeleton() {
  return (
    <article style={{ padding: '14px 16px', background: '#fff', border: '1px solid var(--eco-border)', borderRadius: 10, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="eco-skeleton" style={{ width: 120, height: 14 }} />
        <div className="eco-skeleton" style={{ width: 80, height: 20, borderRadius: 99 }} />
      </div>
      <div style={{ display: 'flex', gap: 16 }}>
        <div className="eco-skeleton" style={{ width: 140, height: 12 }} />
        <div className="eco-skeleton" style={{ width: 100, height: 12 }} />
        <div className="eco-skeleton" style={{ width: 80, height: 12 }} />
        <div className="eco-skeleton" style={{ width: 80, height: 12 }} />
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <div className="eco-skeleton" style={{ width: 80, height: 24, borderRadius: 99 }} />
        <div className="eco-skeleton" style={{ width: 100, height: 24, borderRadius: 99 }} />
        <div className="eco-skeleton" style={{ flex: 1 }} />
        <div className="eco-skeleton" style={{ width: 100, height: 30, borderRadius: 6 }} />
      </div>
    </article>
  );
}

export default function AlertsPage() {
  const navigate = useNavigate();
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
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <AppShell>
      <div className="eco-page-inner">
        <div className="eco-toolbar-row">
          <div className="eco-tabs">
            {[['ALL', `Semua Alert (${alerts.length})`], ['OPEN', 'OPEN'], ['ACKNOWLEDGED', 'ACKNOWLEDGED'], ['RESOLVED', 'RESOLVED']].map(([k, label]) => (
              <button key={k} className={`eco-tab-btn${filter === k ? ' active' : ''}`} onClick={() => setFilter(k)}>{label}</button>
            ))}
          </div>
        </div>
        <p style={{ margin: '-6px 0 14px', fontSize: 12, color: 'var(--eco-text-secondary)' }}>
          OPEN = belum ditangani petugas &bull; ACKNOWLEDGED = sedang ditangani &bull; RESOLVED = selesai dan terverifikasi.
        </p>

        {error && <div className="eco-notice" style={{ background: 'var(--eco-error-container)', color: 'var(--eco-on-error-container)' }}>{error}</div>}

        <section className="eco-panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="eco-panel-head">
            <h2 style={{ margin: 0 }}>Log Peringatan Kritis, Geofencing &amp; Konektivitas</h2>
            <span style={{ fontSize: 12, color: 'var(--eco-text-secondary)' }}>Notifikasi lapangan: aplikasi Android petugas</span>
          </div>
          {loading ? (
            <div style={{ padding: 16, display: 'grid', gap: 10 }}>
              {isMobile ? Array.from({ length: 5 }, (_, i) => <AlertCardSkeleton key={i} />) : <table className="eco-tbl" style={{ width: '100%' }}><tbody>{Array.from({ length: 5 }, (_, i) => <AlertRowSkeleton key={i} />)}</tbody></table>}
            </div>
          ) : rows.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--eco-text-secondary)' }}>Tidak ada alert pada filter ini.</div>
          ) : isMobile ? (
            <div style={{ padding: 16, display: 'grid', gap: 10 }}>
              {rows.map((a) => (
                <AlertCard key={a.alert_id} alert={a} onUpdate={update} onNavigate={navigate} busyId={busyId} />
              ))}
            </div>
          ) : (
            <div className="eco-table-wrap">
              <table className="eco-tbl">
                <thead>
                  <tr><th>Alert ID</th><th>Perangkat &amp; Lokasi</th><th>Tipe Peringatan</th><th>Nilai Pemicu</th><th>Severity</th><th>Status</th><th>Aksi Operator</th></tr>
                </thead>
                <tbody>
                  {rows.map((a) => (
                    <AlertRow key={a.alert_id} alert={a} onUpdate={update} onNavigate={navigate} busyId={busyId} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}