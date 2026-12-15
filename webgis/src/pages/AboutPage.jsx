import AppShell from "../components/AppShell";

const developers = [
  {
    nama: "Yahya Muharja",
    nim: "6304240060",
    peran: "Project Manager",
    badges: [
      { label: "Hustler", bg: "#CCFBF1", color: "#0F766E" },
      { label: "Lead Dev", bg: "#E0F2FE", color: "#0369A1" },
    ],
    email: "ymid426@gmail.com",
    noHp: "0895601650343",
    waIntl: "62895601650343",
    foto: "/team/yahyamuharja.jpg",
  },
  {
    nama: "Muthohhirin Hakimi",
    nim: "6304240061",
    peran: "UI/UX & Mobile Developer",
    badges: [
      { label: "Hipster", bg: "#F3E8FF", color: "#7E22CE" },
      { label: "Kotlin", bg: "#DBEAFE", color: "#1D4ED8" },
    ],
    email: "mthnkimi@gmail.com",
    noHp: "081365887417",
    waIntl: "6281365887417",
    foto: "/team/muthohhirinhakimi.jpg",
    scale: 1.35,
    origin: "50% 22%",
  },
  {
    nama: "Ratmawati",
    nim: "6304240074",
    peran: "IoT & Backend Developer",
    badges: [
      { label: "Hacker", bg: "#DCFCE7", color: "#15803D" },
      { label: "IoT & Backend", bg: "#F1F5F9", color: "#334155" },
    ],
    email: "ratmawati310805@gmail.com",
    noHp: "082283520141",
    waIntl: "6282283520141",
    foto: "/team/ratmawati.jpg",
    scale: 2.05,
    origin: "50% 40%",
  },
];

export default function AboutPage() {
  return (
    <AppShell>
      <div className="eco-detail-inner" style={{ maxWidth: 960, textAlign: "center" }}>
        <div style={{ marginBottom: 24 }}>
          <img src="/logo-icon.png" alt="Logo EcoStream" height={140} style={{ height: 140, width: "auto", maxWidth: "60%", margin: "0 auto 16px", display: "block" }} />
          <h2 style={{ margin: "0 0 8px", color: "var(--eco-heading)", fontSize: 28 }}>EcoStream</h2>
          <p style={{ margin: 0, color: "var(--eco-text-secondary)", fontSize: 15 }}>Smart Trash Barrier IoT — Monitoring Kapasitas Real-time</p>
          <p style={{ margin: "8px 0 0", color: "var(--eco-text-muted)", fontSize: 13 }}>DLH Kabupaten Bengkalis &middot; v1.0.0</p>
        </div>

        <section className="eco-panel" style={{ textAlign: "left", marginBottom: 20 }}>
          <h3 style={{ margin: "0 0 12px", color: "var(--eco-heading)", textAlign: "center" }}>Deskripsi</h3>
          <p style={{ margin: 0, color: "var(--eco-text)", lineHeight: 1.6, fontSize: 14, textAlign: "justify" }}>
            EcoStream adalah sistem monitoring berbasis WebGIS dan Android untuk <strong>Smart Trash Barrier</strong> — perangkat IoT bertenaga surya yang dilengkapi sensor ultrasonik (JSN-SR04T), load cell (HX711), dan GPS (NEO-6M) di
            kanal sungai Kabupaten Bengkalis. Data kapasitas, berat, posisi, dan status perangkat dikirim melalui MQTT setiap 15 menit ke backend agar admin DLH dapat memantau kondisi kanal secara real-time melalui peta interaktif,
            sementara petugas lapangan menggunakan aplikasi Android untuk menavigasi titik barrier dan melaporkan evakuasi. Sistem ini dirancang untuk mempercepat respons pengangkutan sampah sebelum menyumbat aliran sungai.
          </p>
        </section>

        <section className="eco-panel" style={{ textAlign: "left", marginBottom: 20 }}>
          <h3 style={{ margin: "0 0 16px", color: "var(--eco-heading)", textAlign: "center" }}>Profil Developer</h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 16,
            }}
          >
            {developers.map((m) => (
              <div
                key={m.nim}
                style={{
                  background: "var(--eco-surface)",
                  borderRadius: 16,
                  border: "1px solid var(--eco-border)",
                  boxShadow: "0 4px 16px rgba(15, 23, 42, 0.06)",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Banner Gradasi Atas */}
                <div
                  style={{
                    height: 84,
                    background: "linear-gradient(135deg, #0D9488 0%, #1E3A5F 100%)",
                  }}
                />

                {/* Floating Avatar */}
                <div style={{ display: "flex", justifyContent: "center", marginTop: -44, marginBottom: 10 }}>
                  <div
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: "50%",
                      border: "4px solid var(--eco-surface)",
                      boxShadow: "0 4px 10px rgba(15, 23, 42, 0.12)",
                      overflow: "hidden",
                      background: "var(--eco-primary)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {m.foto ? (
                      <img
                        src={m.foto}
                        alt={m.nama}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          transform: `scale(${m.scale || 1.55})`,
                          transformOrigin: m.origin || "50% 32%",
                        }}
                      />
                    ) : (
                      <span style={{ color: "#FFFFFF", fontSize: 24, fontWeight: 700 }}>
                        {m.nama
                          .split(" ")
                          .map((w) => w[0])
                          .join("")}
                      </span>
                    )}
                  </div>
                </div>

                {/* Identitas & Badges */}
                <div style={{ padding: "0 18px 18px", textAlign: "center", flex: 1 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--eco-link)",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    {m.peran}
                  </div>
                  <div style={{ fontWeight: 700, color: "var(--eco-heading)", fontSize: 17, margin: "4px 0 2px" }}>{m.nama}</div>
                  <div style={{ fontSize: 12, color: "var(--eco-text-secondary)", marginBottom: 10 }}>NIM: {m.nim}</div>

                  <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 14 }}>
                    {m.badges.map((b) => (
                      <span
                        key={b.label}
                        style={{
                          padding: "3px 10px",
                          borderRadius: 9999,
                          fontSize: 11,
                          fontWeight: 600,
                          background: b.bg,
                          color: b.color,
                        }}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>

                  {/* Detail Akademik & Kontak */}
                  <div
                    style={{
                      borderTop: "1px solid var(--eco-border)",
                      paddingTop: 12,
                      textAlign: "left",
                      fontSize: 12.5,
                      color: "var(--eco-text)",
                      display: "grid",
                      gap: 6,
                    }}
                  >
                    <div>
                      <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Prodi:</strong> D4 Rekayasa Perangkat Lunak
                    </div>
                    <div>
                      <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Jurusan:</strong> Teknik Informatika
                    </div>
                    <div>
                      <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Kampus:</strong> Politeknik Negeri Bengkalis
                    </div>
                    <div>
                      <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Email:</strong>{" "}
                      <a href={`mailto:${m.email}`} style={{ color: "var(--eco-link)" }}>
                        {m.email}
                      </a>
                    </div>
                    <div>
                      <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>HP / WA:</strong>{" "}
                      <a href={`https://wa.me/${m.waIntl}`} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600, color: "var(--eco-link)" }}>
                        {m.noHp}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="eco-panel" style={{ textAlign: "left" }}>
          <h3 style={{ margin: "0 0 12px", color: "var(--eco-heading)", textAlign: "center" }}>Teknologi</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
            {["React 19", "Leaflet", "Chart.js", "Kotlin", "Retrofit", "MPAndroidChart", "osmdroid", "PostgreSQL", "MQTT", "Node.js"].map((tech) => (
              <span
                key={tech}
                style={{
                  padding: "6px 12px",
                  background: "var(--eco-surface-variant)",
                  color: "var(--eco-link)",
                  borderRadius: 9999,
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                {tech}
              </span>
            ))}
          </div>
          <p style={{ margin: "16px 0 0", color: "var(--eco-text-secondary)", fontSize: 13, textAlign: "center" }}>
            Repositori:{" "}
            <a href="https://github.com/yahya-muharja/ecostream-smart-barrier" target="_blank" rel="noopener noreferrer" style={{ color: "var(--eco-link)" }}>
              github.com/yahya-muharja/ecostream-smart-barrier
            </a>
          </p>
        </section>
      </div>
    </AppShell>
  );
}
