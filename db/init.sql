-- Sankalp 100K Vriksharopan Drive Database Schema & Initial Seed
CREATE TABLE IF NOT EXISTS campaign_config (
    key VARCHAR(50) PRIMARY KEY,
    val_int BIGINT,
    val_str VARCHAR(255)
);

INSERT INTO campaign_config (key, val_int, val_str) VALUES
    ('base_planted_offset', 42844, '42844'),
    ('target_goal', 100000, '100000'),
    ('broadcast_msg', NULL, ''),
    ('admin_pin', NULL, '1008'),
    ('geofence_lat', NULL, '29.9835'),
    ('geofence_lng', NULL, '78.1872'),
    ('geofence_radius_km', 65, '65'),
    ('geofence_strict', 1, 'true'),
    ('flag_manual_uploads', 1, 'true')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS plants (
    id VARCHAR(50) PRIMARY KEY,
    species_key VARCHAR(50) NOT NULL,
    custom_species VARCHAR(100) DEFAULT '',
    region_en VARCHAR(150) NOT NULL,
    region_hi VARCHAR(150) NOT NULL,
    zone VARCHAR(150) NOT NULL,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    planter VARCHAR(150) NOT NULL,
    guard_key VARCHAR(50) NOT NULL,
    capture_mode VARCHAR(50) NOT NULL,
    date_str VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Healthy',
    synced BOOLEAN NOT NULL DEFAULT TRUE,
    note TEXT DEFAULT '',
    photo TEXT NOT NULL,
    audit_state VARCHAR(50) NOT NULL DEFAULT 'Verified',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_plants_status ON plants(status);
CREATE INDEX IF NOT EXISTS idx_plants_audit_state ON plants(audit_state);
CREATE INDEX IF NOT EXISTS idx_plants_species ON plants(species_key);
CREATE INDEX IF NOT EXISTS idx_plants_created_at ON plants(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_plants_coords ON plants(lat, lng);

CREATE TABLE IF NOT EXISTS health_logs (
    id SERIAL PRIMARY KEY,
    plant_id VARCHAR(50) NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
    previous_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    note TEXT,
    logged_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_health_logs_plant_id ON health_logs(plant_id);
CREATE INDEX IF NOT EXISTS idx_health_logs_logged_at ON health_logs(logged_at DESC);

-- Seed Initial Verified Plants
INSERT INTO plants (id, species_key, custom_species, region_en, region_hi, zone, lat, lng, planter, guard_key, capture_mode, date_str, status, synced, note, photo)
VALUES (
    'SNK-2026-STK-042850',
    'Peepal',
    '',
    'Shantikunj Campus, Haridwar',
    'शांतिकुंज परिसर, हरिद्वार',
    'Gayatri Vatika & Smriti Upvan',
    29.9835,
    78.1872,
    'Raghavendra Joshi',
    'Tree Guard',
    'Auto GPS',
    '14 Nov 2026',
    'Healthy',
    TRUE,
    'Thriving near Gayatri Vatika promenade.',
    '/uploads/SNK-2026-STK-042850.svg'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO plants (id, species_key, custom_species, region_en, region_hi, zone, lat, lng, planter, guard_key, capture_mode, date_str, status, synced, note, photo)
VALUES (
    'SNK-2026-DSV-042849',
    'Banyan',
    '',
    'DSVV Campus, Haridwar',
    'देव संस्कृति विश्वविद्यालय परिसर',
    'Pragyeshwar Herbal Garden',
    29.9921,
    78.1945,
    'Ananya Sharma',
    'Bamboo Fence',
    'Auto GPS',
    '13 Nov 2026',
    'Healthy',
    TRUE,
    'New green shoots observed on day 30.',
    '/uploads/SNK-2026-DSV-042849.svg'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO plants (id, species_key, custom_species, region_en, region_hi, zone, lat, lng, planter, guard_key, capture_mode, date_str, status, synced, note, photo)
VALUES (
    'SNK-2026-HRD-042848',
    'Amla',
    '',
    'Haridwar, Uttarakhand',
    'हरिद्वार, उत्तराखंड',
    'Chandi Ghat Ganga Buffer',
    29.9457,
    78.1642,
    'Dr. Meera Rawat',
    'Tree Guard',
    'Auto GPS',
    '12 Nov 2026',
    'Healthy',
    TRUE,
    'Mulching & drip support completed.',
    '/uploads/SNK-2026-HRD-042848.svg'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO plants (id, species_key, custom_species, region_en, region_hi, zone, lat, lng, planter, guard_key, capture_mode, date_str, status, synced, note, photo)
VALUES (
    'SNK-2026-RJJ-042847',
    'Neem',
    '',
    'Rajaji Forest Buffer, Haridwar',
    'राजाजी वन बफर क्षेत्र, हरिद्वार',
    'Motichur Eco-Corridor',
    30.0112,
    78.1795,
    'Vikramaditya Negi',
    'Tree Guard',
    'Manual',
    '11 Nov 2026',
    'Needs Care',
    TRUE,
    'Needs evening watering due to dry foothill slope.',
    '/uploads/SNK-2026-RJJ-042847.svg'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO plants (id, species_key, custom_species, region_en, region_hi, zone, lat, lng, planter, guard_key, capture_mode, date_str, status, synced, note, photo)
VALUES (
    'SNK-2026-RSK-042846',
    'Arjun',
    '',
    'Rishikesh, Uttarakhand',
    'ऋषिकेश, उत्तराखंड',
    'Tapovan Ganga Vatika',
    30.0869,
    78.2676,
    'Siddharth Verma',
    'Bamboo Fence',
    'Auto GPS',
    '10 Nov 2026',
    'Healthy',
    TRUE,
    'Cluster #12 healthy along riverbank.',
    '/uploads/SNK-2026-RSK-042846.svg'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO plants (id, species_key, custom_species, region_en, region_hi, zone, lat, lng, planter, guard_key, capture_mode, date_str, status, synced, note, photo)
VALUES (
    'SNK-2026-DDN-042845',
    'Ashoka',
    '',
    'Dehradun, Uttarakhand',
    'देहरादून, उत्तराखंड',
    'Rajpur Biodiversity Park',
    30.3165,
    78.0322,
    'Devansh Rathore',
    'Tree Guard',
    'Manual',
    '09 Nov 2026',
    'Healthy',
    FALSE,
    'Newly logged sapling awaiting sync.',
    '/uploads/SNK-2026-DDN-042845.svg'
) ON CONFLICT (id) DO NOTHING;
