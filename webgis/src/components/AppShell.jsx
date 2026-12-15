import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getAlerts, getBarriers, getHealth } from '../api/endpoints';
import Logo from './Logo';

const TITLES = {
  '/': ['Executive Overview & Peta Spasial Leaflet', 'WebGIS DLH Bengkalis › Peta kanal & status unit — diperbarui otomatis'],
  '/alerts': ['Pusat Peringatan Kritis & Geofencing', 'WebGIS DLH Bengkalis › Peringatan perangkat'],
  '/reports': ['Laporan Evakuasi Darat K3 & Ekspor Data', 'WebGIS DLH Bengkalis › Riwayat evakuasi petugas'],
  '/about': ['Tentang Aplikasi', 'Profil developer & teknologi'],
  '/profile': ['Profil Admin', 'WebGIS DLH Bengkalis › Informasi akun pengguna'],
};

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [openAlerts, setOpenAlerts] = useState(0);
  const [onlineText, setOnlineText] = useState('-');
  const [health, setHealth] = useState(null);
  const [syncTime, setSyncTime] = useState(null);
  const [detailId, setDetailId] = useState('ECOSTREAM-NODE-01');

  const loadMeta = useCallback(() => {
    getHealth()
      .then((r) => setHealth(r.data || null))
      .catch((e) => { console.warn('Gagal memuat status koneksi', e); setHealth(null); });
    getAlerts('OPEN')
      .then((r) => setOpenAlerts((r.data.data || []).length))
      .catch((e) => { console.warn('Gagal memuat jumlah alert', e); setOpenAlerts(0); });
    getBarriers()
      .then((r) => {
        const list = r.data.data || [];
        const online = list.filter((b) => b.connection_status === 'ONLINE').length;
        setOnlineText(`${online} / ${list.length}`);
        if (list[0]?.device_id) setDetailId((prev) => prev || list[0].device_id);
      })
      .catch((e) => { console.warn('Gagal memuat daftar unit', e); setOnlineText('-'); })
      .finally(() => setSyncTime(new Date()));
  }, []);

  useEffect(() => {
    loadMeta();
    const timer = setInterval(loadMeta, 30000);
    return () => clearInterval(timer);
  }, [loadMeta]);

  useEffect(() => {
    if (location.pathname.startsWith('/barrier/')) {
      setDetailId(location.pathname.split('/')[2]);
    }
  }, [location.pathname]);

  const path = location.pathname;
  const onDetail = path.startsWith('/barrier/');
  const [title, crumb] = onDetail
    ? ['Detail Node IoT & Grafik Tren Telemetri', 'WebGIS DLH Bengkalis › Detail unit & tren 24 jam']
    : TITLES[path] || TITLES['/'];

  const initials = (user?.full_name || 'DLH')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const item = (to, label, active, badge) => (
    <button
      type="button"
      className={`proto-nav-item${active ? ' is-active' : ''}`}
      aria-current={active ? 'page' : undefined}
      onClick={() => navigate(to)}
    >
      <span>{label}</span>
      {badge > 0 && <span className="proto-nav-badge" aria-label={`${badge} alert terbuka`}>{badge}</span>}
    </button>
  );

  return (
    <div className="proto-shell">
      <aside className="proto-sidebar">
        <div className="proto-brand">
          <Logo size={38} />
          <div>
            <div className="proto-brand-title">EcoStream</div>
            <div className="proto-brand-sub">WebGIS DLH Bengkalis</div>
          </div>
        </div>

        <nav className="proto-nav" aria-label="Navigasi utama">
          {item('/', 'Peta & Ringkasan', path === '/')}
          {item(`/barrier/${detailId}`, 'Detail Node & Tren', onDetail)}
          {item('/alerts', 'Pusat Peringatan', path === '/alerts', openAlerts)}
          {item('/reports', 'Laporan Evakuasi', path === '/reports')}
          {item('/about', 'Tentang', path === '/about')}
          <button
            type="button"
            className="proto-nav-item proto-nav-logout"
            onClick={logout}
          >
            <span>Keluar</span>
          </button>
        </nav>

        <div className="proto-sb-status" aria-label="Status koneksi sistem">
          <div className="proto-sb-title">
            <span className="proto-dot" aria-hidden="true" />
            Status Broker MQTT
          </div>
          <div className="proto-sb-row"><span>Broker MQTT</span><b>{health?.mqtt_broker || '-'}</b></div>
          <div className="proto-sb-row"><span>Database</span><b>{health?.database || '-'}</b></div>
          <div className="proto-sb-row"><span>Node Online</span><b className="proto-sb-green">{onlineText}</b></div>
          <div className="proto-sb-row">
            <span>Sync Terakhir</span>
            <b>{syncTime ? syncTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}</b>
          </div>
        </div>
      </aside>

      <div className="proto-maincol">
        <header className="proto-topbar">
          <div>
            <h1 className="proto-page-title">{title}</h1>
            <div className="proto-crumb">{crumb}</div>
          </div>
          <div className="proto-topbar-right">
            <span className="proto-pill">
              <span className="proto-dot" aria-hidden="true" />
              MQTT {health?.mqtt_broker || '—'} &bull; QoS 1/2
            </span>
            <button
              type="button"
              className="proto-userchip"
              onClick={() => navigate('/profile')}
              style={{ cursor: 'pointer', font: 'inherit', textAlign: 'left' }}
              title="Lihat Profil Admin"
            >
              <span className="proto-avatar" aria-hidden="true">{initials}</span>
              <span className="proto-usertext">
                <strong>{user?.full_name || 'Operator DLH'}</strong>
                <small>{user?.role || ''}</small>
              </span>
            </button>
            <button type="button" className="eco-btn proto-topbar-logout" onClick={logout}>
              Keluar
            </button>
          </div>
        </header>

        <main className="proto-content">{children}</main>
      </div>
    </div>
  );
}
