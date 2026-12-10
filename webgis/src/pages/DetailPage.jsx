import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getBarrier, getTelemetry, getAlerts, postEvacuation } from '../api/endpoints';
import TelemetryChart from '../components/TelemetryChart';
import StatusBadge from '../components/StatusBadge';

export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [barrier, setBarrier] = useState(null);
  const [telemetry, setTelemetry] = useState([]);
  const [alertId, setAlertId] = useState(null);
  const [loading, setLoading] = useState(true);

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
      .catch(() => setSubmitError('Gagal memuat detail barrier'))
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
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      setSubmitError(err.response?.data?.message || 'Gagal mengirim evakuasi');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '3px solid #E2E8F0', borderTopColor: '#0D9488', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16' }} />
          <p style={{ color: '#64748B' }}>Memuat detail...</p>
        </div>
      </div>
    );
  }

  if (!barrier) {
    return <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Barrier tidak ditemukan</div>;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F8FAFC' }}>
      <header
        style={{
          background: 'white',
          padding: '12px 24px',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <button
          onClick={() => navigate('/')}
          style={{ background: 'none', border: 'none', color: '#0D9488', fontSize: 14, cursor: 'pointer' }}
        >
          &larr; Kembali ke Peta
        </button>
        <div style={{ fontSize: 13, color: '#64748B' }}>EcoStream &middot; Detail Barrier</div>
      </header>

      <main style={{ maxWidth: 900, margin: '0 auto', padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, color: '#1E3A5F', fontSize: 26 }}>{barrier.device_id}</h2>
            <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 13 }}>
              {barrier.location_name || barrier.device_id} &middot; Kapasitas {barrier.capacity_percent}%
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <StatusBadge status={barrier.capacity_status} />
            <StatusBadge status={barrier.connection_status} />
          </div>
        </div>

        <div style={{ background: 'white', borderRadius: 12, padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: 20 }}>
          <h3 style={{ margin: '0 0 16px', color: '#1E3A5F', fontSize: 16 }}>Tren Kapasitas 24 Jam</h3>
          <div style={{ height: 300 }}>
            <TelemetryChart data={telemetry} />
          </div>
        </div>

        <div style={{ background: 'white', borderRadius: 12, padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <h3 style={{ margin: '0 0 4px', color: '#1E3A5F', fontSize: 16 }}>Kirim Evakuasi</h3>
          <p style={{ margin: '0 0 16px', fontSize: 12, color: alertId ? '#065F46' : '#991B1B' }}>
            {alertId ? `Alert OPEN: ${alertId}` : 'Tidak ada alert OPEN. Evakuasi tidak dapat dikirim.'}
          </p>

          {submitSuccess && (
            <div style={{ background: '#D1FAE5', color: '#065F46', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14 }}>
              Evakuasi berhasil dikirim. Alert otomatis RESOLVED.
            </div>
          )}
          {submitError && (
            <div style={{ background: '#FEE2E2', color: '#991B1B', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14 }}>
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14, maxWidth: 520 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <Field label="Berat Terkumpul (kg) *">
                <input type="number" step="0.1" name="collected_weight_kg" value={form.collected_weight_kg} onChange={handleChange} required style={inputStyle} placeholder="12.5" />
              </Field>
              <Field label="Kapasitas Sebelum (%) *">
                <input type="number" step="0.1" name="before_capacity_pct" value={form.before_capacity_pct} onChange={handleChange} required style={inputStyle} />
              </Field>
            </div>
            <Field label="Kapasitas Sesudah (%) *">
              <input type="number" step="0.1" name="after_capacity_pct" value={form.after_capacity_pct} onChange={handleChange} required style={inputStyle} placeholder="7.4" />
            </Field>
            <Field label="Catatan K3">
              <textarea name="notes" value={form.notes} onChange={handleChange} rows={3} style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} placeholder="Catatan kondisi keselamatan kerja..." />
            </Field>
            <button
              type="submit"
              disabled={submitting || !alertId}
              style={{
                padding: 14,
                background: alertId ? '#0D9488' : '#94A3B8',
                color: 'white',
                border: 'none',
                borderRadius: 8,
                fontSize: 15,
                fontWeight: 600,
                cursor: submitting || !alertId ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Mengirim...' : 'Kirim Evakuasi'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  border: '1px solid #CBD5E1',
  borderRadius: 8,
  fontSize: 15,
  boxSizing: 'border-box',
};

function Field({ label, children }) {
  return (
    <label style={{ display: 'block' }}>
      <span style={{ display: 'block', marginBottom: 6, fontSize: 13, color: '#334155', fontWeight: 500 }}>{label}</span>
      {children}
    </label>
  );
}
