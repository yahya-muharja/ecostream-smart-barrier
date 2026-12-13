import AppShell from '../components/AppShell';

export default function AboutPage() {

  return (
    <AppShell>

      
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
            <h3 style={{ margin: '0 0 12px', color: '#1E3A5F', textAlign: 'center' }}>Profil Developer</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              {[
                { nama: 'Yahya Muharja', nim: '6304240060', peran: 'Project Manager / Hustler' },
                { nama: 'Muthohhirin Hakimi', nim: '6304240061', peran: 'UI/UX & Mobile Kotlin / Hipster' },
                { nama: 'Ratmawati', nim: '6304240074', peran: 'IoT & Backend / Hacker' },
              ].map((m) => (
                <div key={m.nim} style={{
                  padding: '16px', background: '#FFFFFF', borderRadius: 12,
                  border: '1px solid #E2E8F0', boxShadow: '0 4px 14px rgba(15,23,42,0.06)', textAlign: 'left'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#0D9488', flex: '0 0 auto',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>
                      {m.nama.split(' ').map(w => w[0]).join('')}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: '#1E3A5F', fontSize: 16 }}>{m.nama}</div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>NIM: {m.nim}</div>
                      <div style={{ fontSize: 12, color: '#0D9488', fontWeight: 600 }}>{m.peran}</div>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '4px 12px', fontSize: 13 }}>
                    <span style={{ color: '#64748B' }}>Email tim</span><span style={{ color: '#334155' }}>kelompok1.rpl@polbeng.ac.id</span>
                    <span style={{ color: '#64748B' }}>Nomor HP/WA</span><span style={{ color: '#94A3B8' }}>—</span>
                    <span style={{ color: '#64748B' }}>Program Studi</span><span style={{ color: '#334155' }}>Sarjana Terapan Rekayasa Perangkat Lunak (D4 RPL)</span>
                    <span style={{ color: '#64748B' }}>Jurusan</span><span style={{ color: '#334155' }}>Teknik Informatika</span>
                    <span style={{ color: '#64748B' }}>Perguruan Tinggi</span><span style={{ color: '#334155' }}>Politeknik Negeri Bengkalis</span>
                  </div>
                </div>
              ))}
            </div>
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
          </section>

        </div>
      
    </AppShell>
  );
}
