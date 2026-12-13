import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getBarrier,
  getTelemetry,
  getAlerts,
  getBarriers,
  postEvacuation,
} from "../api/endpoints";
import TelemetryChart from "../components/TelemetryChart";
import StatusBadge from "../components/StatusBadge";
import AppShell from "../components/AppShell";

const fmtTime = (v) => {
  if (!v) return "—";
  const d = new Date(v);
  if (isNaN(d)) return "—";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const fmtClock = (v) => {
  const d = new Date(v);
  return isNaN(d)
    ? "—"
    : d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
};

const fmtDay = (v) => {
  const d = new Date(v);
  return isNaN(d)
    ? "Belum ada data"
    : d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

export default function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [barrier, setBarrier] = useState(null);
  const [allBarriers, setAllBarriers] = useState([]);
  const [telemetry, setTelemetry] = useState([]);
  const [alertId, setAlertId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [form, setForm] = useState({
    collected_weight_kg: "",
    before_capacity_pct: "",
    after_capacity_pct: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    Promise.all([
      getBarrier(id),
      getTelemetry(id),
      getAlerts("OPEN"),
      getBarriers().catch(() => ({ data: { data: [] } })),
    ])
      .then(([b, t, a, all]) => {
        const detail = b.data.data;
        setBarrier(detail);
        setAllBarriers(all.data.data || []);
        setTelemetry(t.data.data || []);
        const open = (a.data.data || []).find((x) => x.device_id === id);
        setAlertId(open?.alert_id || null);
        if (detail) {
          setForm((f) => ({
            ...f,
            before_capacity_pct: String(detail.capacity_percent ?? ""),
          }));
        }
      })
      .catch(() => setLoadError("Gagal memuat detail barrier"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitSuccess(false);
    setSubmitting(true);
    try {
      await postEvacuation({
        device_id: id,
        alert_id: alertId,
        collected_weight_kg: Number(form.collected_weight_kg),
        before_capacity_pct: Number(form.before_capacity_pct),
        after_capacity_pct: Number(form.after_capacity_pct),
        photo_url: "https://cdn.ecostream-bengkalis.id/evac/web_demo.jpg",
        notes: form.notes,
      });
      setSubmitSuccess(true);
      setForm({
        collected_weight_kg: "",
        before_capacity_pct: "",
        after_capacity_pct: "",
        notes: "",
      });
      setAlertId(null);
      setBarrier((b) =>
        b
          ? {
              ...b,
              open_alert_count: Math.max(0, (b.open_alert_count || 1) - 1),
            }
          : b,
      );
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Gagal mengirim evakuasi");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div aria-busy="true" aria-label="Memuat detail">
          <div className="eco-detail-top">
            {[0, 1, 2].map((i) => (
              <div key={i} className="eco-skeleton" style={{ height: 180 }} />
            ))}
          </div>
          <div className="eco-detail-bottom">
            <div className="eco-skeleton" style={{ height: 320 }} />
            <div className="eco-skeleton" style={{ height: 320 }} />
          </div>
          <span className="sr-only" role="status">Memuat detail...</span>
        </div>
      </AppShell>
    );
  }

  if (!barrier) {
    return (
      <div className="eco-login">
        <div style={{ textAlign: "center" }}>
          <p style={{ color: "#64748B" }}>
            {loadError || "Barrier tidak ditemukan"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <AppShell>
      <div className="eco-detail-inner" style={{ maxWidth: 1240 }}>
        <div className="eco-detail-head">
          <div>
            <h1>{barrier.device_id}</h1>
            <p>
              {barrier.location_name || "Barrier IoT"} &middot; Segmen{" "}
              {barrier.river_segment || "—"} &middot; Terakhir kirim{" "}
              {fmtTime(barrier.last_seen_at)}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <StatusBadge status={barrier.capacity_status} />
            <StatusBadge status={barrier.connection_status} />
          </div>
        </div>

        {loadError && (
          <div
            className="eco-notice"
            style={{ background: "#FEE2E2", color: "#991B1B" }}
          >
            {loadError}
          </div>
        )}

        {allBarriers.length > 0 && (
          <div className="eco-toolbar-row">
            <button
              type="button"
              className="eco-btn"
              onClick={() => navigate("/")}
            >
              &larr; Kembali ke Peta
            </button>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#1E3A5F" }}>
              Pilih Unit:
            </span>
            <div className="eco-tabs">
              {allBarriers.map((b) => (
                <button
                  key={b.device_id}
                  className={`eco-tab-btn${b.device_id === id ? " active" : ""}`}
                  onClick={() => navigate(`/barrier/${b.device_id}`)}
                >
                  {b.device_id.replace("ECOSTREAM-", "")} (
                  {b.river_segment || b.location_name || ""})
                </button>
              ))}
            </div>
            <span className="badge b-navy">Siklus: 15 Menit</span>
          </div>
        )}

        <div className="eco-detail-top">
          <section className="eco-panel" style={{ marginBottom: 0 }}>
            <div
              className="eco-panel-head"
              style={{ padding: "0 0 10px", borderBottom: "none" }}
            >
              <h2 style={{ margin: 0 }}>Kapasitas Kantong (JSN-SR04T)</h2>
              <StatusBadge status={barrier.capacity_status} />
            </div>
            <div className="eco-gauge-wrap">
              <svg
                width="110"
                height="110"
                viewBox="0 0 120 120"
                role="img"
                aria-label={`Gauge kapasitas ${barrier.capacity_percent}%`}
              >
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="12"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke={
                    barrier.capacity_status === "CRITICAL"
                      ? "#EF4444"
                      : barrier.capacity_status === "WARNING"
                        ? "#F59E0B"
                        : "#10B981"
                  }
                  strokeWidth="12"
                  strokeDasharray="289"
                  strokeDashoffset={
                    289 *
                    (1 - Math.min(100, barrier.capacity_percent || 0) / 100)
                  }
                  strokeLinecap="round"
                  transform="rotate(-90 60 60)"
                />
                <text
                  x="60"
                  y="65"
                  textAnchor="middle"
                  fontFamily="Consolas, monospace"
                  fontSize="20"
                  fontWeight="800"
                  fill="#0F172A"
                >
                  {Number(barrier.capacity_percent || 0)
                    .toFixed(1)
                    .replace(".", ",")}
                  %
                </text>
              </svg>
              <div style={{ fontSize: 12.5, lineHeight: 1.65 }}>
                <div>
                  Jarak Sensor:{" "}
                  <b style={{ fontFamily: "Consolas, monospace" }}>
                    {barrier.trash_distance_cm ?? "—"} cm
                  </b>
                </div>
                <div>
                  Kalibrasi:{" "}
                  <span
                    style={{
                      fontFamily: "Consolas, monospace",
                      color: "#64748B",
                    }}
                  >
                    20–600 cm
                  </span>
                </div>
                <div>
                  Ambang Kritis: <b style={{ color: "#DC2626" }}>&ge; 80%</b>
                </div>
                <div>
                  Alert terbuka: <b>{barrier.open_alert_count ?? 0}</b>
                </div>
              </div>
            </div>
          </section>

          <section className="eco-panel" style={{ marginBottom: 0 }}>
            <div
              className="eco-panel-head"
              style={{ padding: "0 0 10px", borderBottom: "none" }}
            >
              <h2 style={{ margin: 0 }}>Massa Beban (HX711 Load Cell)</h2>
              <span style={{ fontSize: 12, color: "#64748B" }}>
                Maks: 20,0 kg
              </span>
            </div>
            <div
              style={{
                fontFamily: "Consolas, monospace",
                fontSize: 32,
                fontWeight: 800,
                color: "#1E3A5F",
              }}
            >
              {Number(barrier.weight_kg || 0)
                .toFixed(2)
                .replace(".", ",")}{" "}
              kg
            </div>
            <div className="eco-weight-bar">
              <div
                className="eco-weight-fill"
                style={{
                  width: `${Math.min(100, (Number(barrier.weight_kg || 0) / 20) * 100)}%`,
                }}
              />
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#64748B" }}>
              ADC 24-bit (GPIO 21/22) &bull; Evakuasi darat disarankan saat
              beban &ge; 15 kg
            </p>
          </section>

          <section className="eco-panel" style={{ marginBottom: 0 }}>
            <div
              className="eco-panel-head"
              style={{ padding: "0 0 10px", borderBottom: "none" }}
            >
              <h2 style={{ margin: 0 }}>Catu Daya Surya &amp; GPS NEO-6M</h2>
              <span
                className={`badge ${barrier.is_geofence_violation ? "b-critical" : "b-normal"}`}
              >
                {barrier.is_geofence_violation
                  ? "DI LUAR GEOFENCE"
                  : "GEOFENCE AMAN"}
              </span>
            </div>
            <div className="eco-kv-list">
              <div className="eco-kv-row">
                <span className="k">Baterai 2&times;18650 (5200 mAh)</span>
                <span className="v">
                  {barrier.battery_voltage ?? "—"} V (
                  {barrier.battery_percent ?? "—"}%)
                </span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Panel &amp; Charger</span>
                <span className="v">10 Wp + TP4056</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Drift Haversine (&le; 25 m)</span>
                <span className="v">{barrier.drift_distance_m ?? 0} m</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Koordinat GPS Fix</span>
                <span className="v">
                  {Number(barrier.current_latitude ?? barrier.lat_home).toFixed(
                    5,
                  )}
                  ,{" "}
                  {Number(
                    barrier.current_longitude ?? barrier.lon_home,
                  ).toFixed(5)}
                </span>
              </div>
            </div>
          </section>
        </div>

        <div className="eco-detail-bottom">
          <section className="eco-panel" style={{ marginBottom: 0 }}>
            <h2>Grafik Tren Kapasitas &amp; Massa 24 Jam</h2>
            <p className="eco-panel-note" style={{ color: "#64748B" }}>
              Garis teal: kapasitas. Garis navy putus-putus: massa. Ambang 60%
              dan 80%.
            </p>
            <div className="eco-chart">
              <TelemetryChart data={telemetry} />
            </div>
          </section>

          <section className="eco-panel" style={{ marginBottom: 0 }}>
            <div
              className="eco-panel-head"
              style={{ padding: "0 0 10px", borderBottom: "none" }}
            >
              <h2 style={{ margin: 0 }}>
                Metadata Perangkat &amp; Paket Terakhir
              </h2>
              <StatusBadge status={barrier.connection_status} />
            </div>
            <div className="eco-kv-list">
              <div className="eco-kv-row">
                <span className="k">Device ID</span>
                <span className="v">{barrier.device_id}</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Segmen Kanal</span>
                <span className="v">{barrier.river_segment || "—"}</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Lokasi</span>
                <span className="v">{barrier.location_name || "—"}</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Mikrokontroler</span>
                <span className="v">ESP32-WROOM-32 (IP65)</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Sensor Ultrasonik</span>
                <span className="v">JSN-SR04T V3.0 (IP67)</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Rangka Mekanik</span>
                <span className="v">V-Shape Pasif 45°–60°</span>
              </div>
              <div className="eco-kv-row">
                <span className="k">Timestamp Terakhir</span>
                <span className="v">
                  {fmtDay(barrier.last_telemetry_at)}{" "}
                  {fmtClock(barrier.last_telemetry_at)}
                </span>
              </div>
            </div>
          </section>
        </div>

        <section className="eco-panel">
          <h2>Kirim Evakuasi</h2>
          <p
            className="eco-panel-note"
            style={{ color: alertId ? "#065F46" : "#991B1B" }}
          >
            {alertId
              ? `Alert OPEN: ${alertId}`
              : "Tidak ada alert OPEN. Evakuasi tidak dapat dikirim."}
          </p>

          {submitSuccess && (
            <div
              className="eco-notice"
              style={{ background: "#D1FAE5", color: "#065F46" }}
            >
              Evakuasi berhasil dikirim. Alert otomatis RESOLVED.
            </div>
          )}
          {submitError && (
            <div
              className="eco-notice"
              style={{ background: "#FEE2E2", color: "#991B1B" }}
            >
              {submitError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ display: "grid", gap: 14, maxWidth: 560 }}
          >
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
                style={{ resize: "vertical" }}
                placeholder="Catatan kondisi keselamatan kerja..."
              />
            </label>

            <button
              className="eco-submit"
              type="submit"
              disabled={submitting || !alertId}
            >
              {submitting ? "Mengirim..." : "Kirim Evakuasi"}
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
