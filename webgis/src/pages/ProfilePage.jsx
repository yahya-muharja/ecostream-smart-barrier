import { useNavigate } from "react-router-dom";
import AppShell from "../components/AppShell";
import { useAuth } from "../contexts/AuthContext";

export default function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const initials = (user?.full_name || "DLH")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <AppShell>
      <div className="eco-detail-inner" style={{ maxWidth: 640, textAlign: "center" }}>
        <section className="eco-panel" style={{ textAlign: "left", marginBottom: 20 }}>
          <h3 style={{ margin: "0 0 16px", color: "var(--eco-heading)", textAlign: "center" }}>
            Profil Admin
          </h3>

          <div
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
                <span style={{ color: "#FFFFFF", fontSize: 24, fontWeight: 700 }}>
                  {initials}
                </span>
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
                {user?.role || "-"}
              </div>
              <div style={{ fontWeight: 700, color: "var(--eco-heading)", fontSize: 17, margin: "4px 0 2px" }}>
                {user?.full_name || "-"}
              </div>
              <div style={{ fontSize: 12, color: "var(--eco-text-secondary)", marginBottom: 10 }}>
                {user?.email || "-"}
              </div>

              <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 14 }}>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: 9999,
                    fontSize: 11,
                    fontWeight: 600,
                    background: "#CCFBF1",
                    color: "#0F766E",
                  }}
                >
                  {user?.role || "Admin"}
                </span>
                <span
                  style={{
                    padding: "3px 10px",
                    borderRadius: 9999,
                    fontSize: 11,
                    fontWeight: 600,
                    background: "#E0F2FE",
                    color: "#0369A1",
                  }}
                >
                  DLH Bengkalis
                </span>
              </div>

              {/* Detail Akun */}
              <div
                style={{
                  borderTop: "1px solid var(--eco-border)",
                  paddingTop: 12,
                  textAlign: "left",
                  fontSize: 12.5,
                  color: "var(--eco-text)",
                  display: "grid",
                  gap: 8,
                }}
              >
                <div>
                  <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Nama Lengkap:</strong>{" "}
                  {user?.full_name || "-"}
                </div>
                <div>
                  <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Email Dinas:</strong>{" "}
                  {user?.email ? (
                    <a href={`mailto:${user.email}`} style={{ color: "var(--eco-link)" }}>
                      {user.email}
                    </a>
                  ) : (
                    "-"
                  )}
                </div>
                <div>
                  <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Peran / Role:</strong>{" "}
                  {user?.role || "-"}
                </div>
                <div>
                  <strong style={{ color: "var(--eco-text-secondary)", fontWeight: 500 }}>Instansi:</strong>{" "}
                  Dinas Lingkungan Hidup (DLH) Kabupaten Bengkalis
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 18, display: "flex", justifyContent: "center" }}>
            <button
              type="button"
              className="eco-btn"
              onClick={() => navigate("/")}
            >
              Kembali ke Beranda
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
