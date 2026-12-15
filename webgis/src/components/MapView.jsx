import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-markercluster';
import L from 'leaflet';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import StatusBadge from './StatusBadge';

// Pin digambar inline (SVG) supaya tidak bergantung CDN gambar marker.
const PIN_COLORS = { NORMAL: '#10B981', WARNING: '#F59E0B', CRITICAL: '#EF4444' };

const GEOFENCE_COLOR = '#0D9488';

const pinSvg = (color) =>
  `<svg width="26" height="38" viewBox="0 0 26 38" xmlns="http://www.w3.org/2000/svg">
     <path d="M13 1C6.4 1 1 6.4 1 13c0 9 12 24 12 24s12-15 12-24c0-6.6-5.4-12-12-12z"
           fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
     <circle cx="13" cy="13" r="4.5" fill="#FFFFFF"/>
   </svg>`;

const iconCache = {};
const iconFor = (status) => {
  const key = PIN_COLORS[status] ? status : 'NORMAL';
  if (!iconCache[key]) {
    iconCache[key] = L.divIcon({
      html: pinSvg(PIN_COLORS[key]),
      className: '',
      iconSize: [26, 38],
      iconAnchor: [13, 38],
      popupAnchor: [0, -36],
      tooltipAnchor: [13, -38],
    });
  }
  return iconCache[key];
};

// Custom cluster icon dengan jumlah
const clusterIconCreateFunction = (cluster) => {
  const count = cluster.getChildCount();
  let color = '#0D9488';
  if (count >= 5) color = '#EF4444';
  else if (count >= 3) color = '#F59E0B';
  return L.divIcon({
    html: `<div style="background:${color};border-radius:50%;width:40px;height:40px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,0.3)">${count}</div>`,
    className: 'eco-cluster',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
};

export default function MapView({ barriers, onBarrierClick, center = [1.48, 102.13], zoom = 13 }) {
  const mapRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mediaQuery.addEventListener?.('change', handler);
    return () => mediaQuery.removeEventListener?.('change', handler);
  }, []);

  const handleMapReady = (map) => {
    mapRef.current = map;
  };

  const flyToBarrier = (lat, lon) => {
    const map = mapRef.current;
    if (!map) return;
    if (reducedMotion) {
      map.setView([lat, lon], 16, { animate: false });
    } else {
      map.flyTo([lat, lon], 16, { duration: 1.2 });
    }
  };

  const handleMarkerClick = (barrier) => {
    const lat = barrier.current_latitude ?? barrier.lat_home;
    const lon = barrier.current_longitude ?? barrier.lon_home;
    flyToBarrier(lat, lon);
    onBarrierClick(barrier.device_id);
  };

  // Text alternative untuk screen reader (WCAG map-text-alternative)
  const mapSummary = barriers.length > 0
    ? `Peta menampilkan ${barriers.length} unit Smart Barrier di kanal perkotaan Pulau Bengkalis. ${barriers.filter(b => b.capacity_status === 'CRITICAL').length} unit status kritis (≥80%), ${barriers.filter(b => b.capacity_status === 'WARNING').length} peringatan (60-79%), ${barriers.filter(b => b.capacity_status === 'NORMAL').length} normal (<60%). Radius geofence 25 meter ditampilkan sebagai lingkaran putus-putus teal.`
    : 'Belum ada data unit barrier.';

  return (
    <div className="eco-map-wrapper" role="region" aria-label="Peta interaktif Smart Barrier EcoStream" tabIndex={0}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom
        dragging
        touchZoom
        doubleClickZoom
        keyboard={!reducedMotion} // disable keyboard pan saat reduced motion
        className="eco-map"
        whenCreated={handleMapReady}
        aria-label="Peta interaktif menampilkan lokasi dan status Smart Barrier EcoStream"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {/* Geofence circles - render di bawah cluster */}
        {barriers.map((b) => {
          const lat = b.current_latitude ?? b.lat_home;
          const lon = b.current_longitude ?? b.lon_home;
          return (
            <Circle
              key={`geo-${b.device_id}`}
              center={[lat, lon]}
              radius={b.geofence_radius_m || 25}
              pathOptions={{
                color: GEOFENCE_COLOR,
                weight: 1,
                opacity: 0.6,
                fillColor: GEOFENCE_COLOR,
                fillOpacity: 0.06,
                dashArray: '4 4',
              }}
            />
          );
        })}

        {/* Marker Cluster Group */}
        <MarkerClusterGroup
          chunkedLoading={true}
          showCoverageOnHover={false}
          zoomToBoundsOnClick={true}
          spiderfyOnMaxZoom={true}
          spiderfyDistanceMultiplier={2}
          iconCreateFunction={clusterIconCreateFunction}
          maxClusterRadius={50}
          disableClusteringAtZoom={16}
        >
          {barriers.map((b) => {
            const lat = b.current_latitude ?? b.lat_home;
            const lon = b.current_longitude ?? b.lon_home;
            return (
              <Marker
                key={b.device_id}
                position={[lat, lon]}
                icon={iconFor(b.capacity_status)}
                zIndexOffset={b.capacity_status === 'CRITICAL' ? 500 : 0}
              >
                <Tooltip direction="top" sticky={true}>
                  <strong>{b.device_id}</strong>
                  <br />
                  {b.location_name || 'Barrier IoT'} — {b.capacity_percent}%
                </Tooltip>
                <Popup
                  onOpen={() => flyToBarrier(lat, lon)}
                  closeButton={true}
                  autoClose={true}
                >
                  <div style={{ minWidth: 210 }}>
                    <h4 style={{ margin: '0 0 2px', fontSize: 14 }}>{b.device_id}</h4>
                    <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--eco-text-secondary)' }}>
                      {b.location_name || 'Barrier IoT'}
                    </p>
                    <StatusBadge status={b.capacity_status} />{' '}
                    <StatusBadge status={b.connection_status} />
                    <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--eco-text-secondary)' }}>
                      Kapasitas {b.capacity_percent}% &bull; Baterai {b.battery_percent ?? '—'}%
                      <br />
                      Alert terbuka: {b.open_alert_count ?? 0}
                    </p>
                    <button
                      onClick={() => handleMarkerClick(b)}
                      style={{
                        marginTop: 10,
                        padding: '6px 12px',
                        background: 'var(--eco-primary)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                        fontSize: 13,
                        minHeight: '44px',
                        minWidth: '44px',
                      }}
                    >
                      Lihat Detail
                    </button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MarkerClusterGroup>
      </MapContainer>

      {/* Text alternative untuk screen reader - WCAG map-text-alternative */}
      <div className="sr-only" aria-live="polite" role="status">
        {mapSummary}
      </div>

      {/* Daftar unit untuk aksesibilitas & fallback non-peta */}
      <details className="eco-map-unit-list" style={{ marginTop: 12 }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600, color: 'var(--eco-link)', padding: '8px 0' }}>
          Daftar Unit &amp; Status (aksesibilitas / non-peta)
        </summary>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
          {barriers.map((b) => (
            <li key={b.device_id} style={{ padding: '8px 12px', background: '#fff', border: '1px solid var(--eco-border)', borderRadius: 8, borderLeft: `4px solid ${PIN_COLORS[b.capacity_status] || PIN_COLORS.NORMAL}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontFamily: 'Consolas, monospace', fontSize: 13 }}>{b.device_id}</strong>
                <StatusBadge status={b.capacity_status} />
              </div>
              <div style={{ fontSize: 11, color: 'var(--eco-text-secondary)', marginTop: 2 }}>
                {b.location_name || 'Barrier IoT'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--eco-text-secondary)', marginTop: 2, fontFamily: 'Consolas, monospace' }}>
                Kapasitas: {b.capacity_percent}% • Batt: {b.battery_percent ?? '—'}%
              </div>
              <button
                onClick={() => handleMarkerClick(b)}
                style={{ marginTop: 8, padding: '6px 10px', background: 'var(--eco-primary)', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 12, minHeight: '44px', width: '100%' }}
              >
                Lihat Detail &amp; Fokus Peta
              </button>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
