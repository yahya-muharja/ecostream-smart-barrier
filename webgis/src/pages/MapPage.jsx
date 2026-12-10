import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBarriers } from '../api/endpoints';
import MapView from '../components/MapView';
import StatusBadge from '../components/StatusBadge';

export default function MapPage({ onLogout, user }) {
  const [barriers, setBarriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = useCallback(() => {
    getBarriers()
      .then((r) => {
        setBarriers(r.data.data || []);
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
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F8FAFC' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '3px solid #E2E8F0', borderTopColor: '#0D9488', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16' }} />
          <p style={{ color: '#64748B' }}>Memuat peta...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: '#F8FAFC' }}>
      <header
        style={{
          background: 'white',
          padding: '12px 24px',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: '#0D9488', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 18 }}>
            🌊
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 18, color: '#1E3A5F' }}>EcoStream</h1>
            <p style={{ margin: 0, fontSize: 12, color: '#64748B' }}>Monitoring Barrier Real-time</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 12, color: '#64748B' }}>{barriers.length} barrier</span>
          <span style={{ display: 'flex', gap: 4 }}>
            <StatusBadge status="NORMAL" />
            <StatusBadge status="WARNING" />
            <StatusBadge status="CRITICAL" />
          </span>
          <span style={{ fontSize: 13, color: '#334155' }}>
            {user?.full_name} &#183; {user?.role}
          </span>
          <button
            onClick={onLogout}
            style={{
              padding: '6px 14px',
              background: '#F1F5F9',
              color: '#334155',
              border: '1px solid #CBD5E1',
              borderRadius: 6,
              cursor: 'pointer',
              fontSize: 13,
            }}
          >
            Keluar
          </button>
        </div>
      </header>

      {error && (
        <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 24px', fontSize: 13 }}>
          {error}
        </div>
      )}

      <main style={{ flex: 1, minHeight: 0 }}>
        <MapView barriers={barriers} onBarrierClick={(id) => navigate(`/barrier/${id}`)} />
      </main>
    </div>
  );
}
