import 'dotenv/config';
import mqtt from 'mqtt';

const url = process.env.MQTT_URL || 'mqtt://broker.emqx.io:1883';

export const pub = mqtt.connect(url, {
  clientId: `ecostream-api-${process.pid}-${Date.now()}`,
  connectTimeout: 8000,
  reconnectPeriod: 2000,
});

pub.on('connect', () => console.log(`[mqtt] publisher terhubung: ${url}`));
pub.on('error', err => console.error('[mqtt] error:', err.message));

export function publishJson(topic, payload, qos = 1) {
  return new Promise((resolve, reject) => {
    if (!pub.connected) return reject(new Error('MQTT broker belum terhubung'));
    pub.publish(topic, JSON.stringify(payload), { qos }, err => (err ? reject(err) : resolve(topic)));
  });
}
