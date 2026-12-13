import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';

export default function AboutPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const goBack = () => navigate(-1);

  return (
    <div className="eco-shell">
      <header className="eco-header">
        <div className="eco-brand">
          <Logo size={36} />
          <div>
            <h1>EcoStream</h1>
            <p>Tentang Aplikasi</p>
          </div>
        </div>
        <div className="eco-header-right">
          <button className="eco-btn" onClick={goBack}>
            &larr; Kembali
          </button>
        </div>
      </header>

      <main className="eco-detail">
        <div className="eco-detail-inner" style={{ maxWidth: 720, textAlign: 'center' }}>

          <div style={{ marginBottom: 24 }}>
            <img
              src="/logo-icon.png"
              alt="Logo EcoStream"
              height={140}
              style={{ height: 140, width: 'auto', maxWidth: '60%', margin: '0 auto 16px', display: 'block' }}
            />
            <h2 style={{ margin: '0 0 8px', color: '#1E3A5F', fontSize: 28 }}>EcoStream</h2>
            <p style={{ margin: 0, color: '#64748B', fontSize: 15 }}>
              Smart Trash Barrier IoT — Monitoring Kapasitas Real-time
            </p>
            <p style={{ margin: '8px 0 0', color: '#94A3B8', fontSize: 13 }}>
              DLH Kabupaten Bengkalis &middot; v1.0.0
            </p>
          </div>

          <section className="eco-panel" style={{ textAlign: 'left', marginBottom: 20 }}>
            <h3 style={{ margin: '0 0 12px', color: '#1E3A5F', textAlign: 'center' }}>Deskripsi</h3>
            <p style={{ margin: 0, color: '#334155', lineHeight: 1.6, fontSize: 14 }}>
              EcoStream adalah sistem monitoring berbasis WebGIS dan Android untuk
              <strong>Smart Trash Barrier</strong> — perangkat IoT bertenaga surya yang memasang
              sensor ultrasonik (JSN-SR04T), load cell (HX711), dan GPS (NEO-6M) di
              kanal sungai Kabupaten Bengkalis. Data kapasitas, berat, posisi, dan status
              perangkat dikirim melalui MQTT setiap 15 menit ke backend, divisualisasikan
              pada peta interaktif, dan dapat dilaporkan evakuasi oleh petugas lapangan.
            </p>
          </section>

          <section className="eco-panel" style={{ textAlign: 'left', marginBottom: 20 }}>
            <h3 style={{ margin: '0 0 12px', color: '#1E3A5F', textAlign: 'center' }}>Anggota Kelompok 1 — D4 RPL</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {[
                { nama: 'Yahya Muharja', nim: '6304240060', peran: 'Project Manager / Hustler' },
                { nama: 'Muthohhirin Hakimi', nim: '6304240061', peran: 'UI/UX & Mobile Kotlin / Hipster' },
                { nama: 'Ratmawati', nim: '6304240074', peran: 'IoT & Backend / Hacker' },
              ].map((m) => (
                <div key={m.nim} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px', background: '#F8FAFC', borderRadius: 8,
                  border: '1px solid #E2E8F0'
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#0D9488',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>
                    {m.nama.split(' ').map(w => w[0]).join('')}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, color: '#1E3A5F' }}>{m.nama}</div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>NIM: {m.nim}</div>
                    <div style={{ fontSize: 12, color: '#0D9488' }}>{m.peran}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="eco-panel" style={{ textAlign: 'left', marginBottom: 20 }}>
            <h3 style={{ margin: '0 0 12px', color: '#1E3A5F', textAlign: 'center' }}>Pembimbing</h3>
            <p style={{ margin: 0, color: '#334155', fontSize: 14 }}>
              <strong>Muhammad Ridho Nosa, S.T., M.Kom.</strong><br />
              NIP: 199412102025211053<br />
              Dosen Pengampu Mata Kuliah Pemrograman Mobile II &amp; Manajemen Proyek Perangkat Lunak
            </p>
          </section>

          <section className="eco-panel" style={{ textAlign: 'left' }}>
            <h3 style={{ margin: '0 0 12px', color: '#1E3A5F', textAlign: 'center' }}>Teknologi</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {['React 19', 'Leaflet', 'Chart.js', 'Kotlin', 'Retrofit', 'MPAndroidChart', 'osmdroid', 'PostgreSQL', 'MQTT', 'Node.js']
                .map((tech) => (
                  <span
                    key={tech}
                    style={{
                      padding: '6px 12px',
                      background: '#F1F5F9',
                      color: '#0D9488',
                      borderRadius: 9999,
                      fontSize: 12,
                      fontWeight: 500,
                    }}
                  >
                    {tech}
                  </span>
                ))}
            </div>
            <p style={{ margin: '16px 0 0', color: '#64748B', fontSize: 13, textAlign: 'center' }}>
              Repositori: <a href="https://github.com/yahya-muharja/ecostream-smart-barrier" target="_blank" rel="noopener" style={{ color: '#0D9488' }}>
                github.com/yahya-muharja/ecostream-smart-barrier
              </a>
            </p>
            <p style={{ margin: '8px 0 0', color: '#94A3B8', fontSize: 12, textAlign: 'center' }}>
              Tahun Akademik 2026/2027 &copy; Kelompok 1 D4 RPL Politeknik Negeri Bengkalis
            </p>
          </section>

        </div>
      </main>
    </div>
  );
}
