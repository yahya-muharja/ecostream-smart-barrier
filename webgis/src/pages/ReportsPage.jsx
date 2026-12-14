import { useEffect, useState } from 'react';
import { getEvacuations } from '../api/endpoints';
import AppShell from '../components/AppShell';

const fmtDt = (v) => (v ? new Date(v).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-');

function ReportRow({ r }) {
  return (
    <tr>
      <td><b>EV-{String(r.report_id).padStart(3, '0')}</b></td>
      <td style={{ fontFamily: 'Consolas, monospace', fontSize: 12 }}>{fmtDt(r.evacuated_at)}</td>
      <td><b>{r.device_id}</b><div className="eco-cell-sub">{r.location_name || ''}</div></td>
      <td>{r.officer_name || '-'}</td>
      <td style={{ fontWeight: 700, color: 'var(--eco-success-text)' }}>{Number(r.collected_weight_kg).toFixed(1)} kg</td>
      <td style={{ fontFamily: 'Consolas, monospace' }}>{r.before_capacity_pct ?? '-'}% → {r.after_capacity_pct ?? '-'}%</td>
      <td style={{ fontFamily: 'Consolas, monospace', fontSize: 11.5 }}>{r.alert_id || 'TERJADWAL (NULL)'}</td>
      <td>{r.photo_url ? <a href={r.photo_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--eco-success-text)', fontFamily: 'Consolas, monospace', fontSize: 11.5 }}>{r.photo_url.split('/').pop()}</a> : '-'}</td>
    </tr>
  );
}

function ReportRowSkeleton() {
  return (
    <tr>
      <td><div className="eco-skeleton" style={{ width: 80, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 120, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 140, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 80, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 60, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 80, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 100, height: 14 }} /></td>
      <td><div className="eco-skeleton" style={{ width: 100, height: 14 }} /></td>
    </tr>
  );
}

function ReportCard({ r }) {
  return (
    <article style={{ padding: '14px 16px', background: '#fff', border: '1px solid var(--eco-border)', borderRadius: 10, borderLeft: '4px solid var(--eco-success-text)', display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <b style={{ fontFamily: 'Consolas, monospace', fontSize: 13 }}>EV-{String(r.report_id).padStart(3, '0')}</b>
        <span style={{ fontSize: 11, color: 'var(--eco-text-secondary)', fontFamily: 'Consolas, monospace' }}>{fmtDt(r.evacuated_at)}</span>
      </div>
      <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--eco-text-secondary)', flexWrap: 'wrap' }}>
        <span><b>{r.device_id}</b> {r.location_name || ''}</span>
        <span>Petugas: {r.officer_name || '-'}</span>
        <span style={{ fontWeight: 700, color: 'var(--eco-success-text)' }}>Berat: {Number(r.collected_weight_kg).toFixed(1)} kg</span>
        <span style={{ fontFamily: 'Consolas, monospace' }}>{r.before_capacity_pct ?? '-'}% → {r.after_capacity_pct ?? '-'}%</span>
      </div>
      <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--eco-text-secondary)', flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'Consolas, monospace' }}>Alert: {r.alert_id || 'TERJADWAL (NULL)'}</span>
        {r.photo_url && (
          <a href={r.photo_url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--eco-success-text)', fontFamily: 'Consolas, monospace' }}>
            📷 {r.photo_url.split('/').pop()}
          </a>
        )}
      </div>
    </article>
  );
}

function ReportCardSkeleton() {
  return (
    <article style={{ padding: '14px 16px', background: '#fff', border: '1px solid var(--eco-border)', borderRadius: 10, display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div className="eco-skeleton" style={{ width: 80, height: 14 }} />
        <div className="eco-skeleton" style={{ width: 120, height: 12 }} />
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div className="eco-skeleton" style={{ width: 140, height: 12 }} />
        <div className="eco-skeleton" style={{ width: 100, height: 12 }} />
        <div className="eco-skeleton" style={{ width: 80, height: 12 }} />
        <div className="eco-skeleton" style={{ width: 80, height: 12 }} />
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <div className="eco-skeleton" style={{ width: 100, height: 12 }} />
        <div className="eco-skeleton" style={{ width: 100, height: 12 }} />
      </div>
    </article>
  );
}

export default function ReportsPage() {
  const [rows, setRows] = useState([]);
  const [totalKg, setTotalKg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getEvacuations()
      .then((r) => { setRows(r.data.data || []); setTotalKg(Number(r.data.total_weight_kg || 0)); })
      .catch(() => setError('Gagal memuat laporan evakuasi'))
      .finally(() => setLoading(false));
  }, []);

  const avgDrop = rows.length
    ? Math.round(rows.reduce((s, r) => s + (Number(r.before_capacity_pct || 0) - Number(r.after_capacity_pct || 0)), 0) / rows.length)
    : 0;

  const exportCsv = () => {
    const head = 'report_id,evacuated_at,device_id,location_name,officer_name,collected_weight_kg,before_capacity_pct,after_capacity_pct,alert_id,photo_url\n';
    const body = rows.map((r) => [r.report_id, r.evacuated_at, r.device_id, r.location_name || '', r.officer_name || '', r.collected_weight_kg, r.before_capacity_pct, r.after_capacity_pct, r.alert_id || '', r.photo_url || ''].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([head + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'laporan_evakuasi_ecostream.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <AppShell>

        <div className="eco-page-inner">
          <div className="eco-toolbar-row">
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--eco-heading)' }}>Arsip Bukti Evakuasi Darat K3 &amp; Rekap Tonase DLH</div>
              <div style={{ fontSize: 12, color: 'var(--eco-text-secondary)' }}>Data real-time dari aplikasi Android petugas (<code>evacuation_reports</code>)</div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="eco-btn-sm" style={{ background: 'var(--eco-primary)', color: '#fff', padding: '8px 14px' }} onClick={exportCsv} disabled={!rows.length}>⇓ Ekspor CSV (Rekap DLH)</button>
              <button className="eco-btn" onClick={() => window.print()}>Cetak / Ekspor PDF</button>
            </div>
          </div>

          {error && <div className="eco-notice" style={{ background: 'var(--eco-error-container)', color: 'var(--eco-on-error-container)' }}>{error}</div>}

          <div className="eco-kpi-grid" style={{ padding: 0, marginBottom: 14 }}>
            <div className="eco-kpi" style={{ '--accent': 'var(--eco-success-text)' }}><div className="eco-kpi-label">Total Berat Terangkut</div><div className="eco-kpi-val">{totalKg.toFixed(1).replace('.', ',')} kg</div><div className="eco-kpi-sub">Seluruh periode tercatat</div></div>
            <div className="eco-kpi" style={{ '--accent': 'var(--eco-primary)' }}><div className="eco-kpi-label">Jumlah Evakuasi Selesai</div><div className="eco-kpi-val">{rows.length} Kali</div><div className="eco-kpi-sub">Dilengkapi foto bukti K3</div></div>
            <div className="eco-kpi" style={{ '--accent': 'var(--eco-heading)' }}><div className="eco-kpi-label">Rata-rata Berat per Evakuasi</div><div className="eco-kpi-val">{rows.length ? (totalKg / rows.length).toFixed(1).replace('.', ',') : '0'} kg</div><div className="eco-kpi-sub">Per laporan petugas</div></div>
            <div className="eco-kpi" style={{ '--accent': 'var(--eco-status-normal)' }}><div className="eco-kpi-label">Rata-rata Penurunan Isi</div><div className="eco-kpi-val">{avgDrop}%</div><div className="eco-kpi-sub">Sebelum → sesudah evakuasi</div></div>
          </div>

          <section className="eco-panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="eco-panel-head">
              <h2 style={{ margin: 0 }}>Tabel Riwayat Evakuasi Petugas Lapangan</h2>
            </div>
            {loading ? (
              <div style={{ padding: 16, display: 'grid', gap: 10 }}>
                {isMobile ? Array.from({ length: 5 }, (_, i) => <ReportCardSkeleton key={i} />) : <table className="eco-tbl" style={{ width: '100%' }}><tbody>{Array.from({ length: 5 }, (_, i) => <ReportRowSkeleton key={i} />)}</tbody></table>}
              </div>
            ) : rows.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--eco-text-secondary)' }}>Belum ada laporan evakuasi.</div>
            ) : isMobile ? (
              <div style={{ padding: 16, display: 'grid', gap: 10 }}>
                {rows.map((r) => (
                  <ReportCard key={r.report_id} r={r} />
                ))}
              </div>
            ) : (
              <div className="eco-table-wrap">
                <table className="eco-tbl">
                  <thead><tr><th>ID</th><th>Waktu Evakuasi</th><th>Node &amp; Lokasi</th><th>Petugas Lapangan</th><th>Berat</th><th>Sebelum → Sesudah</th><th>Terkait Alert</th><th>Bukti Foto K3</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <ReportRow key={r.report_id} r={r} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
       
    </AppShell>
  );
}