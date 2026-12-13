import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getBarrier, getTelemetry, getAlerts, postEvacuation } from '../api/endpoints';
import TelemetryChart from '../components/TelemetryChart';
import StatusBadge from '../components/StatusBadge';
import Logo from '../components/Logo';

const fmtTime = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (isNaN(d)) return '—';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const fmtClock = (v) => {
  const d = new Date(v);
  return isNaN(d) ? '—' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
};

const fmtDay = (v) => {
  const d = new Date(v);
  return isNaN(d)
    ? 'Belum ada data'
    : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

function Card({ label, value, sub }) {  return (
    <div className="eco-card">
      <div className="eco-card-label">{label}</div>
      <div className="eco-card-value">{value}</div>
      {sub && <div className="eco-card-sub">{sub}</div>}
    </div>
  );
}

export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [barrier, setBarrier] = useState(null);
  const [telemetry, setTelemetry] = useState([]);
  const [alertId, setAlertId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState({
    collected_weight_kg: '',
    before_capacity_pct: '',
    after_capacity_pct: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    Promise.all([getBarrier(id), getTelemetry(id), getAlerts('OPEN')])
      .then(([b, t, a]) => {
        const detail = b.data.data;
        setBarrier(detail);
        setTelemetry(t.data.data || []);
        const open = (a.data.data || []).find((x) => x.device_id === id);
        setAlertId(open?.alert_id || null);
        if (detail) {
          setForm((f) => ({ ...f, before_capacity_pct: String(detail.capacity_percent ?? '') }));
        }
      })
      .catch(() => setLoadError('Gagal memuat detail barrier'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess(false);
    setSubmitting(true);
    try {
      await postEvacuation({
        device_id: id,
        alert_id: alertId,
        collected_weight_kg: Number(form.collected_weight_kg),
        before_capacity_pct: Number(form.before_capacity_pct),
        after_capacity_pct: Number(form.after_capacity_pct),
        photo_url: 'https://cdn.ecostream-bengkalis.id/evac/web_demo.jpg',
        notes: form.notes,
      });
      setSubmitSuccess(true);
      setForm({ collected_weight_kg: '', before_capacity_pct: '', after_capacity_pct: '', notes: '' });
      setAlertId(null);
      setBarrier((b) => (b ? { ...b, open_alert_count: Math.max(0, (b.open_alert_count || 1) - 1) } : b));
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Gagal mengirim evakuasi');
    } finally {
      setSubmitting(false);
    }
  };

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
          <p style={{ color: '#64748B', margin: 0 }}>Memuat detail...</p>
        </div>
      </div>
    );
  }

  if (!barrier) {
    return (
      <div className="eco-login">
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#64748B' }}>{loadError || 'Barrier tidak ditemukan'}</p>
          <button className="eco-btn" onClick={() => navigate('/')}>
            Kembali ke Peta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="eco-shell">
      <header className="eco-header">
        <div className="eco-brand">
          <Logo size={32} />
          <div>
            <h1>EcoStream</h1>
            <p>Detail Barrier</p>
          </div>
        </div>
        <div className="eco-header-right">
          <button className="eco-btn" onClick={() => navigate('/')}>
            &larr; Kembali ke Peta
          </button>
        </div>
      </header>

      <main className="eco-detail">
        <div className="eco-detail-inner">
          <div className="eco-detail-head">
            <div>
              <h1>{barrier.device_id}</h1>
              <p>
                {barrier.location_name || 'Barrier IoT'} &middot; Segmen{' '}
                {barrier.river_segment || '—'} &middot; Terakhir kirim {fmtTime(barrier.last_seen_at)}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <StatusBadge status={barrier.capacity_status} />
              <StatusBadge status={barrier.connection_status} />
            </div>
          </div>

          {loadError && (
            <div className="eco-notice" style={{ background: '#FEE2E2', color: '#991B1B' }}>
              {loadError}
            </div>
          )}

          <div className="eco-cards">
            <Card
              label="Kapasitas"
              value={`${barrier.capacity_percent ?? 0}%`}
              sub={barrier.capacity_status}
            />
            <Card label="Berat Sampah" value={`${barrier.weight_kg ?? 0} kg`} sub="Load cell 20 kg" />
            <Card
              label="Baterai"
              value={`${barrier.battery_percent ?? '—'}%`}
              sub={barrier.battery_voltage ? `${barrier.battery_voltage} V` : '—'}
            />
            <Card
              label="Jarak Sensor"
              value={`${barrier.trash_distance_cm ?? '—'} cm`}
              sub="JSN-SR04T 20–600 cm"
            />
            <Card
              label="Koordinat"
              value={`${Number(barrier.current_latitude ?? barrier.lat_home).toFixed(5)}, ${Number(
                barrier.current_longitude ?? barrier.lon_home
              ).toFixed(5)}`}
              sub={barrier.is_geofence_violation ? 'Di luar geofence' : 'Dalam geofence'}
            />
            <Card
              label="Pergeseran"
              value={`${barrier.drift_distance_m ?? 0} m`}
              sub={`Radius ${barrier.geofence_radius_m ?? 0} m`}
            />
            <Card label="Alert Terbuka" value={barrier.open_alert_count ?? 0} sub="Status OPEN" />
            <Card
              label="Telemetri Terakhir"
              value={fmtClock(barrier.last_telemetry_at)}
              sub={fmtDay(barrier.last_telemetry_at)}
            />
          </div>

          <section className="eco-panel">
            <h2>Tren Kapasitas 24 Jam</h2>
            <p className="eco-panel-note" style={{ color: '#64748B' }}>
              Garis putus-putus: ambang WARNING 60% dan CRITICAL 80%.
            </p>
            <div className="eco-chart">
              <TelemetryChart data={telemetry} />
            </div>
          </section>

          <section className="eco-panel">
            <h2>Kirim Evakuasi</h2>
            <p
              className="eco-panel-note"
              style={{ color: alertId ? '#065F46' : '#991B1B' }}
            >
              {alertId
                ? `Alert OPEN: ${alertId}`
                : 'Tidak ada alert OPEN. Evakuasi tidak dapat dikirim.'}
            </p>

            {submitSuccess && (
              <div className="eco-notice" style={{ background: '#D1FAE5', color: '#065F46' }}>
                Evakuasi berhasil dikirim. Alert otomatis RESOLVED.
              </div>
            )}
            {submitError && (
              <div className="eco-notice" style={{ background: '#FEE2E2', color: '#991B1B' }}>
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14, maxWidth: 560 }}>
              <div className="eco-form-grid">
                <label className="eco-field">
                  <span>Berat Terkumpul (kg) *</span>
                  <input
                    className="eco-input"
                    type="number"
                    step="0.1"
                    name="collected_weight_kg"
                    value={form.collected_weight_kg}
                    onChange={handleChange}
                    required
                    placeholder="12.5"
                  />
                </label>
                <label className="eco-field">
                  <span>Kapasitas Sebelum (%) *</span>
                  <input
                    className="eco-input"
                    type="number"
                    step="0.1"
                    name="before_capacity_pct"
                    value={form.before_capacity_pct}
                    onChange={handleChange}
                    required
                  />
                </label>
              </div>

              <label className="eco-field">
                <span>Kapasitas Sesudah (%) *</span>
                <input
                  className="eco-input"
                  type="number"
                  step="0.1"
                  name="after_capacity_pct"
                  value={form.after_capacity_pct}
                  onChange={handleChange}
                  required
                  placeholder="7.4"
                />
              </label>

              <label className="eco-field">
                <span>Catatan K3</span>
                <textarea
                  className="eco-input"
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows={3}
                  style={{ resize: 'vertical' }}
                  placeholder="Catatan kondisi keselamatan kerja..."
                />
              </label>

              <button className="eco-submit" type="submit" disabled={submitting || !alertId}>
                {submitting ? 'Mengirim...' : 'Kirim Evakuasi'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
