import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';

export default function LoginPage() {
  const [email, setEmail] = useState('admin.dlh@bengkaliskab.go.id');
  const [password, setPassword] = useState('EcoStream#2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="eco-login-split">
      <section className="eco-login-hero">
        <div className="eco-login-brand">
          <Logo size={48} />
          <div>
            <div className="eco-login-brand-title">EcoStream WebGIS</div>
            <div className="eco-login-brand-sub">Smart Trash Barrier IoT &bull; DLH Kabupaten Bengkalis</div>
          </div>
        </div>

        <div>
          <h1>Pemantauan Kanal Perkotaan Real-Time &amp; Berbasis Data</h1>
          <p className="eco-login-lead">
            Sistem Siber-Fisik V-Shape Passive Barrier (45&deg;&ndash;60&deg;) dengan sensor ultrasonik
            JSN-SR04T IP67, Load Cell 20 kg HX711, dan GPS Geofencing 25 meter bertenaga
            surya mandiri 10 Wp.
          </p>
          <div className="eco-hero-metrics">
            <div className="eco-hero-stat"><div className="val">15 Menit</div><div className="lbl">Siklus Telemetri MQTT QoS 1</div></div>
            <div className="eco-hero-stat"><div className="val">&ge; 80%</div><div className="lbl">Ambang Alert Evakuasi Darat</div></div>
            <div className="eco-hero-stat"><div className="val">49,5 Hari</div><div className="lbl">Otonomi Baterai 2&times;18650</div></div>
          </div>
        </div>

        <div className="eco-login-foot">
          <span>Kelompok 1 D4 RPL &mdash; Politeknik Negeri Bengkalis (TA 2026/2027)</span>
          <span>WBS 1.2.3 &bull; Prototype v1.0</span>
        </div>
      </section>

      <section className="eco-login-panel">
        <div className="eco-login-card2">
          <span className="eco-login-tag">PORTAL OPERATOR DLH (JWT AUTH)</span>
          <h2>Masuk ke Dashboard WebGIS</h2>
          <p className="eco-login-sub">
            Gunakan akun terdaftar pada tabel <code>users</code> (role: <b>ADMIN_DLH</b>).
          </p>

          <form onSubmit={handleSubmit}>
            {error && (
              <div className="eco-notice" style={{ background: '#FEE2E2', color: '#991B1B' }}>
                {error}
              </div>
            )}

            <label className="eco-field" style={{ marginBottom: 16 }}>
              <span>Alamat Email Dinas</span>
              <input
                className="eco-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
                style={{ padding: '12px 14px', fontSize: 14 }}
                placeholder="admin.dlh@bengkaliskab.go.id"
              />
            </label>

            <label className="eco-field" style={{ marginBottom: 16 }}>
              <span>Kata Sandi</span>
              <input
                className="eco-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                style={{ padding: '12px 14px', fontSize: 14 }}
                placeholder="EcoStream#2026"
              />
            </label>

            <div className="eco-login-row">
              <label className="eco-login-remember">
                <input type="checkbox" defaultChecked /> Pertahankan sesi 8 jam
              </label>
              <span className="eco-login-forgot">Hubungi PM bila terkunci</span>
            </div>

            <button className="eco-submit" type="submit" disabled={loading} style={{ opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Memproses...' : 'Masuk Dashboard WebGIS →'}
            </button>
          </form>

          <div className="eco-login-meta">
            <b>Keamanan &amp; Kontrak API (WBS 1.2.2 / 1.2.5):</b><br />
            Autentikasi via <code>POST /api/auth/login</code> (bcrypt + JWT HS256).
            Telemetri dan LWT status perangkat melalui broker MQTT.
            <br />Akun demo: <code>admin.dlh@bengkaliskab.go.id / EcoStream#2026</code>
          </div>
        </div>
      </section>
    </div>
  );
}
