--
-- PostgreSQL database dump
--

\restrict g9kZSS92mraL1rWs9i2K8rhVRHhyvYLtgfbWfmv3EOpHiUzH79X4yD4LuEodgKA

-- Dumped from database version 15.14
-- Dumped by pg_dump version 15.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alerts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.alerts (
    alert_id character varying(32) NOT NULL,
    device_id character varying(32) NOT NULL,
    triggered_at timestamp with time zone DEFAULT now() NOT NULL,
    alert_type character varying(32) NOT NULL,
    severity character varying(10) NOT NULL,
    trigger_value character varying(64) NOT NULL,
    action_required character varying(64) NOT NULL,
    alert_latitude numeric(9,6),
    alert_longitude numeric(9,6),
    status character varying(16) DEFAULT 'OPEN'::character varying NOT NULL,
    acknowledged_by uuid,
    acknowledged_at timestamp with time zone,
    resolved_at timestamp with time zone,
    CONSTRAINT alerts_alert_latitude_check CHECK (((alert_latitude >= '-90.0'::numeric) AND (alert_latitude <= 90.0))),
    CONSTRAINT alerts_alert_longitude_check CHECK (((alert_longitude >= '-180.0'::numeric) AND (alert_longitude <= 180.0))),
    CONSTRAINT alerts_alert_type_check CHECK (((alert_type)::text = ANY ((ARRAY['CAPACITY_CRITICAL_THRESHOLD'::character varying, 'GEOFENCE_VIOLATION'::character varying, 'DEVICE_OFFLINE_LWT'::character varying, 'LOW_BATTERY'::character varying])::text[]))),
    CONSTRAINT alerts_check CHECK (((acknowledged_at IS NULL) OR (acknowledged_at >= triggered_at))),
    CONSTRAINT alerts_check1 CHECK (((resolved_at IS NULL) OR (resolved_at >= triggered_at))),
    CONSTRAINT alerts_severity_check CHECK (((severity)::text = ANY ((ARRAY['LOW'::character varying, 'MEDIUM'::character varying, 'HIGH'::character varying, 'CRITICAL'::character varying])::text[]))),
    CONSTRAINT alerts_status_check CHECK (((status)::text = ANY ((ARRAY['OPEN'::character varying, 'ACKNOWLEDGED'::character varying, 'RESOLVED'::character varying])::text[])))
);


ALTER TABLE public.alerts OWNER TO postgres;

--
-- Name: barriers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.barriers (
    device_id character varying(32) NOT NULL,
    location_name character varying(120) NOT NULL,
    river_segment character varying(100) NOT NULL,
    lat_home numeric(9,6) NOT NULL,
    lon_home numeric(9,6) NOT NULL,
    geofence_radius_m numeric(6,2) DEFAULT 25.00 NOT NULL,
    empty_distance_cm numeric(5,2) DEFAULT 100.00 NOT NULL,
    full_distance_cm numeric(5,2) DEFAULT 20.00 NOT NULL,
    max_load_kg numeric(5,2) DEFAULT 20.00 NOT NULL,
    connection_status character varying(10) DEFAULT 'OFFLINE'::character varying NOT NULL,
    last_seen_at timestamp with time zone,
    installed_at timestamp with time zone DEFAULT now() NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    CONSTRAINT barriers_check CHECK (((full_distance_cm >= 20.0) AND (full_distance_cm < empty_distance_cm))),
    CONSTRAINT barriers_connection_status_check CHECK (((connection_status)::text = ANY ((ARRAY['ONLINE'::character varying, 'OFFLINE'::character varying])::text[]))),
    CONSTRAINT barriers_empty_distance_cm_check CHECK (((empty_distance_cm >= 20.0) AND (empty_distance_cm <= 600.0))),
    CONSTRAINT barriers_geofence_radius_m_check CHECK ((geofence_radius_m > (0)::numeric)),
    CONSTRAINT barriers_lat_home_check CHECK (((lat_home >= '-90.0'::numeric) AND (lat_home <= 90.0))),
    CONSTRAINT barriers_lon_home_check CHECK (((lon_home >= '-180.0'::numeric) AND (lon_home <= 180.0))),
    CONSTRAINT barriers_max_load_kg_check CHECK ((max_load_kg > (0)::numeric))
);


ALTER TABLE public.barriers OWNER TO postgres;

--
-- Name: evacuation_reports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.evacuation_reports (
    report_id bigint NOT NULL,
    device_id character varying(32) NOT NULL,
    alert_id character varying(32),
    officer_id uuid NOT NULL,
    collected_weight_kg numeric(6,2) NOT NULL,
    before_capacity_pct numeric(5,2),
    after_capacity_pct numeric(5,2),
    photo_url text NOT NULL,
    notes text,
    evacuated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT evacuation_reports_after_capacity_pct_check CHECK (((after_capacity_pct >= 0.0) AND (after_capacity_pct <= 100.0))),
    CONSTRAINT evacuation_reports_before_capacity_pct_check CHECK (((before_capacity_pct >= 0.0) AND (before_capacity_pct <= 100.0))),
    CONSTRAINT evacuation_reports_collected_weight_kg_check CHECK ((collected_weight_kg > (0)::numeric))
);


ALTER TABLE public.evacuation_reports OWNER TO postgres;

--
-- Name: evacuation_reports_report_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.evacuation_reports_report_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.evacuation_reports_report_id_seq OWNER TO postgres;

--
-- Name: evacuation_reports_report_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.evacuation_reports_report_id_seq OWNED BY public.evacuation_reports.report_id;


--
-- Name: telemetry_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.telemetry_logs (
    device_id character varying(32) NOT NULL,
    recorded_at timestamp with time zone NOT NULL,
    trash_distance_cm numeric(6,2) NOT NULL,
    capacity_percent numeric(5,2) NOT NULL,
    weight_kg numeric(5,2) NOT NULL,
    battery_voltage numeric(4,2) NOT NULL,
    battery_percent smallint NOT NULL,
    latitude numeric(9,6) NOT NULL,
    longitude numeric(9,6) NOT NULL,
    drift_distance_m numeric(8,2) NOT NULL,
    satellites smallint NOT NULL,
    is_gps_fix boolean NOT NULL,
    capacity_status character varying(10) GENERATED ALWAYS AS (
CASE
    WHEN (capacity_percent >= 80.0) THEN 'CRITICAL'::text
    WHEN (capacity_percent >= 60.0) THEN 'WARNING'::text
    ELSE 'NORMAL'::text
END) STORED,
    is_critical boolean DEFAULT false NOT NULL,
    is_geofence_violation boolean DEFAULT false NOT NULL,
    CONSTRAINT telemetry_logs_battery_percent_check CHECK (((battery_percent >= 0) AND (battery_percent <= 100))),
    CONSTRAINT telemetry_logs_battery_voltage_check CHECK (((battery_voltage >= 2.80) AND (battery_voltage <= 4.25))),
    CONSTRAINT telemetry_logs_capacity_percent_check CHECK (((capacity_percent >= 0.0) AND (capacity_percent <= 100.0))),
    CONSTRAINT telemetry_logs_drift_distance_m_check CHECK ((drift_distance_m >= 0.0)),
    CONSTRAINT telemetry_logs_latitude_check CHECK (((latitude >= '-90.0'::numeric) AND (latitude <= 90.0))),
    CONSTRAINT telemetry_logs_longitude_check CHECK (((longitude >= '-180.0'::numeric) AND (longitude <= 180.0))),
    CONSTRAINT telemetry_logs_satellites_check CHECK ((satellites >= 0)),
    CONSTRAINT telemetry_logs_trash_distance_cm_check CHECK (((trash_distance_cm >= 20.0) AND (trash_distance_cm <= 600.0))),
    CONSTRAINT telemetry_logs_weight_kg_check CHECK (((weight_kg >= 0.0) AND (weight_kg <= 50.0)))
);


ALTER TABLE public.telemetry_logs OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    user_id uuid DEFAULT gen_random_uuid() NOT NULL,
    full_name character varying(100) NOT NULL,
    email character varying(120) NOT NULL,
    password_hash character varying(255) NOT NULL,
    role character varying(20) NOT NULL,
    phone_number character varying(20),
    fcm_token text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['ADMIN_DLH'::character varying, 'FIELD_OFFICER'::character varying])::text[])))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: v_barrier_latest_status; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_barrier_latest_status AS
 SELECT b.device_id,
    b.location_name,
    b.river_segment,
    b.lat_home,
    b.lon_home,
    b.geofence_radius_m,
    b.connection_status,
    b.last_seen_at,
    t.recorded_at AS last_telemetry_at,
    t.trash_distance_cm,
    t.capacity_percent,
    t.capacity_status,
    t.weight_kg,
    t.battery_voltage,
    t.battery_percent,
    t.latitude AS current_latitude,
    t.longitude AS current_longitude,
    t.drift_distance_m,
    t.is_critical,
    t.is_geofence_violation,
    ( SELECT count(*) AS count
           FROM public.alerts a
          WHERE (((a.device_id)::text = (b.device_id)::text) AND ((a.status)::text = ANY ((ARRAY['OPEN'::character varying, 'ACKNOWLEDGED'::character varying])::text[])))) AS open_alert_count
   FROM (public.barriers b
     LEFT JOIN LATERAL ( SELECT tl.device_id,
            tl.recorded_at,
            tl.trash_distance_cm,
            tl.capacity_percent,
            tl.weight_kg,
            tl.battery_voltage,
            tl.battery_percent,
            tl.latitude,
            tl.longitude,
            tl.drift_distance_m,
            tl.satellites,
            tl.is_gps_fix,
            tl.capacity_status,
            tl.is_critical,
            tl.is_geofence_violation
           FROM public.telemetry_logs tl
          WHERE ((tl.device_id)::text = (b.device_id)::text)
          ORDER BY tl.recorded_at DESC
         LIMIT 1) t ON (true))
  WHERE (b.is_active = true);


ALTER TABLE public.v_barrier_latest_status OWNER TO postgres;

--
-- Name: evacuation_reports report_id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evacuation_reports ALTER COLUMN report_id SET DEFAULT nextval('public.evacuation_reports_report_id_seq'::regclass);


--
-- Name: alerts alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_pkey PRIMARY KEY (alert_id);


--
-- Name: barriers barriers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.barriers
    ADD CONSTRAINT barriers_pkey PRIMARY KEY (device_id);


--
-- Name: evacuation_reports evacuation_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evacuation_reports
    ADD CONSTRAINT evacuation_reports_pkey PRIMARY KEY (report_id);


--
-- Name: telemetry_logs telemetry_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_logs
    ADD CONSTRAINT telemetry_logs_pkey PRIMARY KEY (device_id, recorded_at);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: idx_alerts_device_open; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_alerts_device_open ON public.alerts USING btree (device_id, triggered_at DESC) WHERE ((status)::text = ANY ((ARRAY['OPEN'::character varying, 'ACKNOWLEDGED'::character varying])::text[]));


--
-- Name: idx_evac_device_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_evac_device_time ON public.evacuation_reports USING btree (device_id, evacuated_at DESC);


--
-- Name: idx_evac_officer_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_evac_officer_time ON public.evacuation_reports USING btree (officer_id, evacuated_at DESC);


--
-- Name: idx_telemetry_critical_flags; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_telemetry_critical_flags ON public.telemetry_logs USING btree (device_id, recorded_at DESC) WHERE ((is_critical = true) OR (is_geofence_violation = true));


--
-- Name: idx_telemetry_recorded_desc; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_telemetry_recorded_desc ON public.telemetry_logs USING btree (recorded_at DESC);


--
-- Name: alerts alerts_acknowledged_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_acknowledged_by_fkey FOREIGN KEY (acknowledged_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: alerts alerts_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.barriers(device_id) ON DELETE RESTRICT;


--
-- Name: evacuation_reports evacuation_reports_alert_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evacuation_reports
    ADD CONSTRAINT evacuation_reports_alert_id_fkey FOREIGN KEY (alert_id) REFERENCES public.alerts(alert_id) ON DELETE SET NULL;


--
-- Name: evacuation_reports evacuation_reports_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evacuation_reports
    ADD CONSTRAINT evacuation_reports_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.barriers(device_id) ON DELETE RESTRICT;


--
-- Name: evacuation_reports evacuation_reports_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.evacuation_reports
    ADD CONSTRAINT evacuation_reports_officer_id_fkey FOREIGN KEY (officer_id) REFERENCES public.users(user_id) ON DELETE RESTRICT;


--
-- Name: telemetry_logs telemetry_logs_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.telemetry_logs
    ADD CONSTRAINT telemetry_logs_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.barriers(device_id) ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict g9kZSS92mraL1rWs9i2K8rhVRHhyvYLtgfbWfmv3EOpHiUzH79X4yD4LuEodgKA

