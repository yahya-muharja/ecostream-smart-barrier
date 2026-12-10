import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import StatusBadge from './StatusBadge';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const ICONS = {
  NORMAL: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png',
  WARNING: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png',
  CRITICAL: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
};

const iconFor = (status) =>
  L.icon({
    iconUrl: ICONS[status] || ICONS.NORMAL,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
  });

export default function MapView({ barriers, onBarrierClick, center = [1.48, 102.13], zoom = 12 }) {
  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      {barriers.map((b) => (
        <Marker
          key={b.device_id}
          position={[b.current_latitude ?? b.lat_home, b.current_longitude ?? b.lon_home]}
          icon={iconFor(b.capacity_status)}
        >
          <Popup>
            <div style={{ minWidth: 200 }}>
              <h4 style={{ margin: '0 0 8px' }}>{b.device_id}</h4>
              <StatusBadge status={b.capacity_status} />
              <p style={{ margin: '8px 0 0', fontSize: 13, color: '#475569' }}>
                Kapasitas: {b.capacity_percent}% &bull; {b.connection_status}
              </p>
              <button
                onClick={() => onBarrierClick(b.device_id)}
                style={{
                  marginTop: 8,
                  padding: '6px 12px',
                  background: '#0D9488',
                  color: 'white',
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
      ))}
    </MapContainer>
  );
}
