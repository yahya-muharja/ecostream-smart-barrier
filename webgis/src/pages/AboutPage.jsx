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
            <h2 style={{ margin: '0 0 8px', color: 'var(--eco-heading)', fontSize: 28 }}>EcoStream</h2>
            <p style={{ margin: 0, color: 'var(--eco-text-secondary)', fontSize: 15 }}>
              Smart Trash Barrier IoT — Monitoring Kapasitas Real-time
            </p>
            <p style={{ margin: '8px 0 0', color: 'var(--eco-text-muted)', fontSize: 13 }}>
              DLH Kabupaten Bengkalis &middot; v1.0.0
            </p>
          </div>

          <section className="eco-panel" style={{ textAlign: 'left', marginBottom: 20 }}>
            <h3 style={{ margin: '0 0 12px', color: 'var(--eco-heading)', textAlign: 'center' }}>Deskripsi</h3>
            <p style={{ margin: 0, color: 'var(--eco-text)', lineHeight: 1.6, fontSize: 14 }}>
              EcoStream adalah sistem monitoring berbasis WebGIS dan Android untuk
              <strong>Smart Trash Barrier</strong> — perangkat IoT bertenaga surya yang memasang
              sensor ultrasonik (JSN-SR04T), load cell (HX711), dan GPS (NEO-6M) di
              kanal sungai Kabupaten Bengkalis. Data kapasitas, berat, posisi, dan status
              perangkat dikirim melalui MQTT setiap 15 menit ke backend, divisualisasikan
              pada peta interaktif, dan dapat dilaporkan evakuasi oleh petugas lapangan.
            </p>
          </section>

          <section className="eco-panel" style={{ textAlign: 'left', marginBottom: 20 }}>
            <h3 style={{ margin: '0 0 12px', color: 'var(--eco-heading)', textAlign: 'center' }}>Profil Developer</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              {[
                { nama: 'Yahya Muharja', nim: '6304240060', peran: 'Project Manager / Hustler', email: 'ymid426@gmail.com', wa: '0895601650343', waIntl: '62895601650343' },
                { nama: 'Muthohhirin Hakimi', nim: '6304240061', peran: 'UI/UX & Mobile Kotlin / Hipster', email: 'mthnkimi@gmail.com', wa: '081365887417', waIntl: '6281365887417' },
                { nama: 'Ratmawati', nim: '6304240074', peran: 'IoT & Backend / Hacker', email: 'ratmawati310805@gmail.com', wa: '082283520141', waIntl: '6282283520141' },
              ].map((m) => (
                <div key={m.nim} style={{
                  padding: '16px', background: 'var(--eco-surface)', borderRadius: 12,
                  border: '1px solid var(--eco-border)', boxShadow: '0 4px 14px rgba(15,23,42,0.06)', textAlign: 'left'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--eco-primary)', flex: '0 0 auto',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>
                      {m.nama.split(' ').map(w => w[0]).join('')}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--eco-heading)', fontSize: 16 }}>{m.nama}</div>
                      <div style={{ fontSize: 12, color: 'var(--eco-text-secondary)' }}>NIM: {m.nim}</div>
                      <div style={{ fontSize: 12, color: 'var(--eco-link)', fontWeight: 600 }}>{m.peran}</div>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '4px 12px', fontSize: 13 }}>
                    <span style={{ color: 'var(--eco-text-secondary)' }}>Email</span><a href={`mailto:${m.email}`} style={{ color: 'var(--eco-link)' }}>{m.email}</a>
                    <span style={{ color: 'var(--eco-text-secondary)' }}>Nomor HP/WA</span><a href={`https://wa.me/${m.waIntl}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--eco-link)' }}>{m.wa}</a>
                    <span style={{ color: 'var(--eco-text-secondary)' }}>Program Studi</span><span style={{ color: 'var(--eco-text)' }}>Sarjana Terapan Rekayasa Perangkat Lunak (D4 RPL)</span>
                    <span style={{ color: 'var(--eco-text-secondary)' }}>Jurusan</span><span style={{ color: 'var(--eco-text)' }}>Teknik Informatika</span>
                    <span style={{ color: 'var(--eco-text-secondary)' }}>Perguruan Tinggi</span><span style={{ color: 'var(--eco-text)' }}>Politeknik Negeri Bengkalis</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="eco-panel" style={{ textAlign: 'left' }}>
            <h3 style={{ margin: '0 0 12px', color: 'var(--eco-heading)', textAlign: 'center' }}>Teknologi</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {['React 19', 'Leaflet', 'Chart.js', 'Kotlin', 'Retrofit', 'MPAndroidChart', 'osmdroid', 'PostgreSQL', 'MQTT', 'Node.js']
                .map((tech) => (
                  <span
                    key={tech}
                    style={{
                      padding: '6px 12px',
                      background: 'var(--eco-surface-variant)',
                      color: 'var(--eco-link)',
                      borderRadius: 9999,
                      fontSize: 12,
                      fontWeight: 500,
                    }}
                  >
                    {tech}
                  </span>
                ))}
            </div>
            <p style={{ margin: '16px 0 0', color: 'var(--eco-text-secondary)', fontSize: 13, textAlign: 'center' }}>
              Repositori: <a href="https://github.com/yahya-muharja/ecostream-smart-barrier" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--eco-link)' }}>
                github.com/yahya-muharja/ecostream-smart-barrier
              </a>
            </p>
          </section>

        </div>
      
    </AppShell>
  );
}
