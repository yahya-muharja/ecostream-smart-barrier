"""
EcoStream Mock ESP32 Node - WBS 1.3.1
=====================================
Simulator node IoT tanpa hardware. Memancarkan payload 1:1 sesuai kontrak
WBS 1.2.5 (mqtt_contract.json): telemetry (QoS 1), alert (QoS 2), status (LWT retained),
dan menerima perintah pada topik /cmd.

Pemakaian:
  python mock_esp32.py --transport stdout --scenario cycle --interval 1 --count 6
  python mock_esp32.py --transport mqtt --broker broker.emqx.io --scenario critical --count 3
  python mock_esp32.py --selftest

Tanpa broker lokal: pakai --transport stdout (NDJSON) atau broker publik
broker.emqx.io / test.mosquitto.org.
"""
import argparse
import json
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

DEVICE_ID = "ECOSTREAM-NODE-01"
HEIGHT_CM = 100.0          # TRASH_BARRIER_HEIGHT_CM
DEAD_ZONE_CM = 20.0        # TRASH_DEAD_ZONE_CM
CRITICAL_PCT = 80.0
GEOFENCE_M = 25.0
HOME = (1.48275, 102.13840)
LOCATION_NAME = "Kanal Parit Bangkong - Titik 01"
CONTRACT = Path(__file__).resolve().parent.parent / "WBS 1.2.5" / "mqtt_contract.json"

SCENARIOS = {"normal": 75.0, "warning": 45.0, "critical": 32.3}
CYCLE = ["normal", "warning", "critical"]


def now_iso():
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def capacity_percent(distance_cm):
    usable = HEIGHT_CM - DEAD_ZONE_CM
    return round(max(0.0, min(100.0, (HEIGHT_CM - distance_cm) / usable * 100.0)), 2)


def capacity_status(pct):
    if pct >= CRITICAL_PCT:
        return "CRITICAL"
    if pct >= 60.0:
        return "WARNING"
    return "NORMAL"


def haversine_m(lat1, lon1, lat2, lon2):
    from math import radians, sin, cos, asin, sqrt
    dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return 6371000.0 * 2 * asin(sqrt(a))


def build_telemetry(device_id, scenario, step):
    distance = round(SCENARIOS[scenario] + random.uniform(-0.4, 0.4), 2)
    pct = capacity_percent(distance)
    drift = round(random.uniform(0.4, 2.3), 2)
    lat = round(HOME[0] + drift / 111320.0, 6)
    lon = round(HOME[1] + drift / 111320.0, 6)
    drift = round(haversine_m(HOME[0], HOME[1], lat, lon), 2)
    battery_v = round(max(3.30, 3.92 - 0.004 * (step % 40)), 2)
    battery_pct = int(round(max(5, min(100, (battery_v - 3.30) / (4.20 - 3.30) * 100))))
    return {
        "device_id": device_id,
        "timestamp": now_iso(),
        "metrics": {
            "trash_distance_cm": distance,
            "capacity_percent": pct,
            "weight_kg": round(min(20.0, pct / 100.0 * 20.0), 2),
            "battery_voltage": battery_v,
            "battery_percent": battery_pct,
        },
        "gps": {
            "latitude": lat,
            "longitude": lon,
            "drift_distance_m": drift,
            "satellites": random.randint(6, 9),
            "is_fix": True,
        },
        "flags": {
            "is_critical": pct >= CRITICAL_PCT,
            "is_geofence_violation": drift > GEOFENCE_M,
        },
    }


def build_alert(device_id, telemetry, seq):
    metrics, gps = telemetry["metrics"], telemetry["gps"]
    if metrics["capacity_percent"] >= CRITICAL_PCT:
        alert_type, severity = "CAPACITY_CRITICAL_THRESHOLD", "CRITICAL"
        trigger = f'{metrics["capacity_percent"]:.2f}%'
        action = "DISPATCH_TRASH_COLLECTION_CREW"
    elif gps["is_fix"] and gps["drift_distance_m"] > GEOFENCE_M:
        alert_type, severity = "GEOFENCE_VIOLATION", "HIGH"
        trigger = f'{gps["drift_distance_m"]:.1f} m'
        action = "INSPECT_ANCHOR_AND_RECOVER_DEVICE"
    else:
        alert_type, severity = "LOW_BATTERY", "MEDIUM"
        trigger = f'{metrics["battery_voltage"]:.2f} V'
        action = "SCHEDULE_BATTERY_CHECK"
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d")
    return {
        "alert_id": f"ALT-{stamp}-{seq:03d}",
        "device_id": device_id,
        "timestamp": now_iso(),
        "alert_type": alert_type,
        "severity": severity,
        "trigger_value": trigger,
        "location": {
            "name": LOCATION_NAME,
            "latitude": gps["latitude"],
            "longitude": gps["longitude"],
        },
        "action_required": action,
    }


def status_payload(state="ONLINE", reason=None):
    if state == "ONLINE":
        return {"status": "ONLINE", "firmware_version": "1.0.0"}
    return {"status": "OFFLINE", "reason": reason or "UNEXPECTED_DISCONNECT"}


class StdoutTransport:
    def __init__(self):
        self.name = "stdout"

    def connect(self, device_id):
        print(f"[status] {device_id} ONLINE (mode: stdout)", flush=True)

    def publish(self, topic, payload, qos, retain=False):
        print(f"[{topic}] qos={qos} retain={retain} {json.dumps(payload, ensure_ascii=True)}", flush=True)

    def loop(self):
        pass

    def stop(self):
        print("[status] OFFLINE", flush=True)


class MqttTransport:
    def __init__(self, broker, port, tls, device_id):
        import paho.mqtt.client as mqtt
        self.name = "mqtt"
        self.device_id = device_id
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"esp32-{device_id}", protocol=mqtt.MQTTv311)
        self.client.will_set(f"ecostream/device/{device_id}/status", json.dumps(status_payload("OFFLINE")), qos=1, retain=True)
        if tls:
            self.client.tls_set()
        self.client.on_connect = self._on_connect
        self.client.on_message = self._on_message
        self.client.connect(broker, port, keepalive=60)
        self.client.loop_start()

    def _on_connect(self, client, userdata, flags, reason_code, properties=None):
        print(f"[mqtt] connected rc={reason_code}", flush=True)
        client.subscribe(f"ecostream/device/{self.device_id}/cmd", qos=1)

    def _on_message(self, client, userdata, msg):
        print(f"[cmd] {msg.payload.decode('utf-8', 'replace')}", flush=True)

    def connect(self, device_id):
        time.sleep(1.0)
        self.publish(f"ecostream/device/{device_id}/status", status_payload("ONLINE"), 1, retain=True)

    def publish(self, topic, payload, qos, retain=False):
        info = self.client.publish(topic, json.dumps(payload), qos=qos, retain=retain)
        info.wait_for_publish(timeout=5)
        print(f"[{topic}] qos={qos} retain={retain} rc={info.rc}", flush=True)

    def loop(self):
        time.sleep(0.05)

    def stop(self):
        self.publish(f"ecostream/device/{self.device_id}/status", status_payload("OFFLINE", "GRACEFUL_SHUTDOWN"), 1, retain=True)
        self.client.loop_stop()
        self.client.disconnect()


def selftest():
    contract = json.loads(CONTRACT.read_text(encoding="utf-8")) if CONTRACT.exists() else None
    if contract:
        topics = [t["topic_pattern"] for t in contract["topics"]]
        schemas = {t["topic_pattern"]: t.get("json_schema") for t in contract["topics"]}
        required_top = {"ecostream/device/{device_id}/telemetry", "ecostream/device/{device_id}/alert", "ecostream/device/{device_id}/status", "ecostream/device/{device_id}/cmd"}
        assert set(topics) == required_top, f"Topik berbeda dari kontrak: {topics}"
        tele_schema = schemas["ecostream/device/{device_id}/telemetry"]
        assert tele_schema["required"] == ["device_id", "timestamp", "metrics", "gps", "flags"]
    for scenario, dist in SCENARIOS.items():
        tele = build_telemetry("ECOSTREAM-NODE-01", scenario, 0)
        pct = tele["metrics"]["capacity_percent"]
        assert capacity_status(pct) == {"normal": "NORMAL", "warning": "WARNING", "critical": "CRITICAL"}[scenario], (scenario, pct)
        assert 20.0 <= tele["metrics"]["trash_distance_cm"] <= 600.0
        assert 2.8 <= tele["metrics"]["battery_voltage"] <= 4.25
        if contract:
            for key in tele_schema["required"]:
                assert key in tele, f"Field {key} hilang"
    assert capacity_percent(32.3) == 84.62
    crit = build_telemetry("ECOSTREAM-NODE-01", "critical", 1)
    alert = build_alert("ECOSTREAM-NODE-01", crit, 1)
    assert alert["alert_type"] == "CAPACITY_CRITICAL_THRESHOLD" and alert["severity"] == "CRITICAL"
    assert alert["trigger_value"].endswith("%")
    off = status_payload("OFFLINE")
    assert off["status"] == "OFFLINE" and off["reason"] == "UNEXPECTED_DISCONNECT"
    print("PASS: payload mock 1:1 kontrak WBS 1.2.5 (4 topik, ambang <60/60-79/>=80, LWT, alert CRITICAL).")


def main():
    ap = argparse.ArgumentParser(description="EcoStream mock ESP32 node (WBS 1.3.1)")
    ap.add_argument("--selftest", action="store_true")
    ap.add_argument("--transport", choices=["stdout", "mqtt"], default="stdout")
    ap.add_argument("--broker", default="broker.emqx.io")
    ap.add_argument("--port", type=int, default=1883)
    ap.add_argument("--tls", action="store_true")
    ap.add_argument("--device-id", default=DEVICE_ID)
    ap.add_argument("--scenario", choices=list(SCENARIOS) + ["cycle"], default="cycle")
    ap.add_argument("--interval", type=float, default=900.0)
    ap.add_argument("--count", type=int, default=0, help="0 = tanpa batas")
    ap.add_argument("--log", default="", help="simpan NDJSON bukti uji")
    args = ap.parse_args()

    if args.selftest:
        selftest()
        return

    transport = MqttTransport(args.broker, args.port, args.tls, args.device_id) if args.transport == "mqtt" else StdoutTransport()
    transport.connect(args.device_id)
    log = open(args.log, "a", encoding="utf-8") if args.log else None
    prev_status, seq, step = None, 0, 0

    def emit(topic, payload, qos, retain=False):
        transport.publish(topic, payload, qos, retain)
        if log:
            log.write(json.dumps({"topic": topic, "payload": payload}, ensure_ascii=False) + "\n")
            log.flush()

    try:
        while args.count == 0 or step < args.count:
            scenario = random.choice(CYCLE) if args.scenario == "cycle" else args.scenario
            tele = build_telemetry(args.device_id, scenario, step)
            emit(f"ecostream/device/{args.device_id}/telemetry", tele, 1)
            cur = capacity_status(tele["metrics"]["capacity_percent"])
            if cur == "CRITICAL" and (prev_status != "CRITICAL" or step == 0):
                seq += 1
                emit(f"ecostream/device/{args.device_id}/alert", build_alert(args.device_id, tele, seq), 2)
            prev_status = cur
            step += 1
            transport.loop()
            if args.count == 0 or step < args.count:
                time.sleep(args.interval)
    except KeyboardInterrupt:
        pass
    finally:
        transport.stop()
        if log:
            log.close()


if __name__ == "__main__":
    sys.exit(main())
