import { MapContainer, TileLayer, Marker, Popup, Circle, Tooltip } from 'react-leaflet';
import L from 'leaflet';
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

export default function MapView({ barriers, onBarrierClick, center = [1.48, 102.13], zoom = 13 }) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom
      dragging
      touchZoom
      doubleClickZoom
      keyboard
      className="eco-map"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />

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
            <Tooltip direction="top">
              <strong>{b.device_id}</strong>
              <br />
              {b.location_name || 'Barrier IoT'} — {b.capacity_percent}%
            </Tooltip>
            <Popup>
              <div style={{ minWidth: 210 }}>
                <h4 style={{ margin: '0 0 2px', fontSize: 14 }}>{b.device_id}</h4>
                <p style={{ margin: '0 0 8px', fontSize: 12, color: '#64748B' }}>
                  {b.location_name || 'Barrier IoT'}
                </p>
                <StatusBadge status={b.capacity_status} />{' '}
                <StatusBadge status={b.connection_status} />
                <p style={{ margin: '8px 0 0', fontSize: 12, color: '#475569' }}>
                  Kapasitas {b.capacity_percent}% &bull; Baterai {b.battery_percent ?? '—'}%
                  <br />
                  Alert terbuka: {b.open_alert_count ?? 0}
                </p>
                <button
                  onClick={() => onBarrierClick(b.device_id)}
                  style={{
                    marginTop: 10,
                    padding: '6px 12px',
                    background: '#0D9488',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                >
                  Lihat Detail
                </button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
