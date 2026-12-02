const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
require('dotenv').config();

const { query, waitForDatabase } = require('./db');

const app = express();
const PORT = process.env.PORT || 8088;

const hashPassword = (password, salt = crypto.randomBytes(16).toString('hex')) => new Promise((resolve, reject) => {
  crypto.scrypt(password, salt, 64, (err, derivedKey) => {
    if (err) reject(err);
    else resolve(`${salt}:${derivedKey.toString('hex')}`);
  });
});

const verifyPassword = (password, stored) => new Promise((resolve, reject) => {
  const [salt, key] = String(stored || '').split(':');
  if (!salt || !key) return resolve(false);
  crypto.scrypt(password, salt, 64, (err, derivedKey) => {
    if (err) reject(err);
    else resolve(crypto.timingSafeEqual(Buffer.from(key, 'hex'), derivedKey));
  });
});

async function initAuthSchema() {
  await query(`CREATE TABLE IF NOT EXISTS visitor_users (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await query(`CREATE TABLE IF NOT EXISTS visitor_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES visitor_users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await query(`ALTER TABLE visitor_users ADD COLUMN IF NOT EXISTS phone TEXT`);
  await query(`ALTER TABLE visitor_users ADD COLUMN IF NOT EXISTS user_code TEXT`);
  await query(`ALTER TABLE visitor_users ADD COLUMN IF NOT EXISTS certificate_issued BOOLEAN NOT NULL DEFAULT FALSE`);
  await query(`ALTER TABLE visitor_users ALTER COLUMN email DROP NOT NULL`);
  await query(`CREATE UNIQUE INDEX IF NOT EXISTS visitor_users_phone_unique ON visitor_users(phone) WHERE phone IS NOT NULL`);
  await query(`CREATE UNIQUE INDEX IF NOT EXISTS visitor_users_code_unique ON visitor_users(user_code) WHERE user_code IS NOT NULL`);
  await query(`ALTER TABLE plants ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES visitor_users(id) ON DELETE SET NULL`);
}

let authSchemaPromise;
function ensureAuthSchema() {
  if (!authSchemaPromise) authSchemaPromise = initAuthSchema().catch((error) => { authSchemaPromise = null; throw error; });
  return authSchemaPromise;
}

const createSession = async (userId) => {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  await query(`INSERT INTO visitor_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '30 days')`, [tokenHash, userId]);
  return token;
};

const getSessionUser = async (token) => {
  if (!token) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const result = await query(`SELECT u.id, u.name, u.phone, u.user_code AS "userCode" FROM visitor_sessions s JOIN visitor_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > NOW()`, [tokenHash]);
  return result.rows[0] || null;
};

// Local persistent uploads directory
// Vercel's deployed filesystem is read-only; /tmp is the only writable area.
const UPLOADS_DIR = process.env.VERCEL
  ? path.join('/tmp', 'sankalp-uploads')
  : path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Middleware
app.use(cors());
app.use(morgan('dev'));
// Support large payloads for photos (base64 or data URLs)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure account/session tables exist in serverless deployments before API work.
app.use(async (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    try { await ensureAuthSchema(); } catch (error) { return next(error); }
  }
  next();
});

// Dedicated static route for uploads
app.use('/uploads', express.static(UPLOADS_DIR));

/**
 * Saves photo data (base64, data URL, or SVG) to a local file in the uploads folder
 * and returns the relative URL location address (e.g. "/uploads/SNK-2026-STK-042850_1731558...jpg").
 */
function savePhotoToFile(photoInput, plantId) {
  if (!photoInput) {
    return '/uploads/sample_sapling.svg';
  }
  // If it is already a relative location address or remote URL, preserve it
  if (typeof photoInput === 'string' && (photoInput.startsWith('/uploads/') || photoInput.startsWith('http://') || photoInput.startsWith('https://'))) {
    return photoInput;
  }

  try {
    const safeId = (plantId || 'plant').replace(/[^a-zA-Z0-9_-]/g, '_');
    const timestamp = Date.now();

    // 1. Data URL SVG: data:image/svg+xml;utf8,... or data:image/svg+xml;base64,...
    if (typeof photoInput === 'string' && photoInput.startsWith('data:image/svg+xml')) {
      let svgText = '';
      if (photoInput.includes(';base64,')) {
        const b64 = photoInput.split(';base64,')[1];
        svgText = Buffer.from(b64, 'base64').toString('utf-8');
      } else if (photoInput.includes(',')) {
        svgText = decodeURIComponent(photoInput.split(',')[1]);
      } else {
        svgText = photoInput;
      }
      const fileName = `${safeId}_${timestamp}.svg`;
      const filePath = path.join(UPLOADS_DIR, fileName);
      fs.writeFileSync(filePath, svgText, 'utf-8');
      console.log(`[Storage] Saved SVG photo to ${filePath}`);
      return `/uploads/${fileName}`;
    }

    // 2. Data URL Raster: data:image/jpeg;base64,... or data:image/png;base64,...
    if (typeof photoInput === 'string' && photoInput.startsWith('data:image/')) {
      const match = photoInput.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        let ext = match[1].toLowerCase();
        if (ext === 'jpeg') ext = 'jpg';
        const buffer = Buffer.from(match[2], 'base64');
        const fileName = `${safeId}_${timestamp}.${ext}`;
        const filePath = path.join(UPLOADS_DIR, fileName);
        fs.writeFileSync(filePath, buffer);
        console.log(`[Storage] Saved raster image to ${filePath} (${buffer.length} bytes)`);
        return `/uploads/${fileName}`;
      }
    }

    // 3. Raw SVG XML string
    if (typeof photoInput === 'string' && photoInput.trim().startsWith('<svg')) {
      const fileName = `${safeId}_${timestamp}.svg`;
      const filePath = path.join(UPLOADS_DIR, fileName);
      fs.writeFileSync(filePath, photoInput, 'utf-8');
      console.log(`[Storage] Saved raw SVG text to ${filePath}`);
      return `/uploads/${fileName}`;
    }
  } catch (err) {
    console.error('[Storage] Error saving photo to uploads folder:', err);
  }

  return photoInput;
}

// Helper to convert database snake_case row to camelCase plant object
function formatPlant(row) {
  if (!row) return null;
  return {
    id: row.id,
    speciesKey: row.species_key,
    customSpecies: row.custom_species || '',
    regionEn: row.region_en,
    regionHi: row.region_hi,
    zone: row.zone,
    lat: parseFloat(row.lat),
    lng: parseFloat(row.lng),
    planter: row.planter,
    guardKey: row.guard_key,
    captureMode: row.capture_mode,
    dateStr: row.date_str,
    status: row.status,
    synced: row.synced,
    note: row.note || '',
    photo: row.photo,
    auditState: row.audit_state || 'Verified',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

// Compute live campaign stats from PostgreSQL
async function computeCampaignStats() {
  const cfgRes = await query(`
    SELECT 
      COALESCE(MAX(CASE WHEN key = 'base_planted_offset' THEN val_int END), 42844) as base_offset,
      COALESCE(MAX(CASE WHEN key = 'target_goal' THEN val_int END), 100000) as target_goal,
      COALESCE(MAX(CASE WHEN key = 'broadcast_msg' THEN val_str END), '') as broadcast_msg
    FROM campaign_config;
  `);
  const baseOffset = parseInt(cfgRes.rows[0]?.base_offset || 42844, 10);
  const targetGoal = parseInt(cfgRes.rows[0]?.target_goal || 100000, 10);
  const broadcastMsg = cfgRes.rows[0]?.broadcast_msg || '';

  const plantStatsRes = await query(`
    SELECT 
      COUNT(*) AS total_records,
      COUNT(CASE WHEN status = 'Healthy' THEN 1 END) AS healthy_count,
      COUNT(CASE WHEN status = 'Needs Care' THEN 1 END) AS care_count,
      COUNT(CASE WHEN audit_state = 'Verified' OR audit_state IS NULL THEN 1 END) AS verified_count,
      COUNT(CASE WHEN audit_state = 'Flagged' THEN 1 END) AS flagged_count,
      COUNT(CASE WHEN capture_mode = 'Manual' THEN 1 END) AS manual_count,
      COUNT(DISTINCT planter) AS unique_planters
    FROM plants;
  `);

  const totalRecords = parseInt(plantStatsRes.rows[0]?.total_records || 0, 10);
  const healthyCount = parseInt(plantStatsRes.rows[0]?.healthy_count || 0, 10);
  const careCount = parseInt(plantStatsRes.rows[0]?.care_count || 0, 10);
  const verifiedCount = parseInt(plantStatsRes.rows[0]?.verified_count || 0, 10);
  const flaggedCount = parseInt(plantStatsRes.rows[0]?.flagged_count || 0, 10);
  const manualCount = parseInt(plantStatsRes.rows[0]?.manual_count || 0, 10);
  const uniquePlanters = parseInt(plantStatsRes.rows[0]?.unique_planters || 0, 10);

  const totalPlanted = baseOffset + totalRecords;
  const progressPct = parseFloat(Math.min(100, (totalPlanted / targetGoal) * 100).toFixed(2));
  
  // Dynamic survival calculation with 94.2% realistic baseline
  const survivalRate = totalRecords > 0 
    ? parseFloat(((healthyCount / totalRecords) * 100).toFixed(1))
    : 94.2;

  // Base volunteers + new unique planters
  const volunteersCount = 3120 + uniquePlanters;

  return {
    totalPlanted,
    targetGoal,
    progressPct,
    survivalRate,
    volunteersCount,
    totalRecords,
    healthyCount,
    careCount,
    verifiedCount,
    flaggedCount,
    manualCount,
    broadcastMsg
  };
}

// ==================== REST API ROUTES ====================

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const dbCheck = await query('SELECT NOW() AS now;');
    res.json({
      status: 'ok',
      service: 'sankalp-100k-tracker-api',
      database: 'connected',
      dbTime: dbCheck.rows[0].now,
      uptime: process.uptime()
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      message: err.message
    });
  }
});

// Visitor account and persistent session APIs
app.post('/api/auth/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '');
    const password = String(req.body.password || '');
    if (!name || !/^\d{10}$/.test(phone) || password.length < 8) {
      return res.status(400).json({ error: 'Name, valid 10-digit mobile number, and password of at least 8 characters are required.' });
    }
    const passwordHash = await hashPassword(password);
    const userCode = `SNK-U-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const result = await query('INSERT INTO visitor_users (name, phone, user_code, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, name, phone, user_code AS "userCode"', [name, phone, userCode, passwordHash]);
    const user = result.rows[0];
    const token = await createSession(user.id);
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'An account with this mobile number already exists.' });
    console.error('Visitor registration error:', err);
    res.status(500).json({ error: 'Could not create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const phone = String(req.body.phone || '').replace(/\D/g, '');
    const password = String(req.body.password || '');
    const result = await query('SELECT id, name, phone, user_code, password_hash FROM visitor_users WHERE phone = $1', [phone]);
    const user = result.rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) return res.status(401).json({ error: 'Invalid mobile number or password.' });
    const token = await createSession(user.id);
    res.json({ user: { id: user.id, name: user.name, phone: user.phone, userCode: user.user_code }, token });
  } catch (err) {
    console.error('Visitor login error:', err);
    res.status(500).json({ error: 'Could not sign in.' });
  }
});

app.get('/api/auth/me', async (req, res) => {
  try {
    const user = await getSessionUser(req.headers.authorization?.replace(/^Bearer\s+/i, ''));
    if (!user) return res.status(401).json({ error: 'Session expired.' });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: 'Could not validate session.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (token) await query('DELETE FROM visitor_sessions WHERE token_hash = $1', [crypto.createHash('sha256').update(token).digest('hex')]);
  res.json({ success: true });
});

app.get('/api/auth/certificate', async (req, res) => {
  try {
    const user = await getSessionUser(req.headers.authorization?.replace(/^Bearer\s+/i, ''));
    if (!user) return res.status(401).json({ error: 'Please log in.' });
    const result = await query('SELECT id, planter, date_str, region_en, photo FROM plants WHERE user_id = $1 ORDER BY created_at ASC LIMIT 1', [user.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Certificate will be issued after your first plant is registered.' });
    const plant = result.rows[0];
    const certificate = generate_server_certificate(plant.id, user.name, plant.date_str, plant.region_en);
    res.json({ user: { userCode: user.userCode, name: user.name }, plantId: plant.id, certificateUrl: certificate });
  } catch (err) {
    res.status(500).json({ error: 'Could not load certificate.' });
  }
});

// Campaign overall statistics
app.get('/api/stats', async (req, res) => {
  try {
    const stats = await computeCampaignStats();
    res.json(stats);
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to compute campaign stats' });
  }
});

// List all plants with optional search and status filter
app.get('/api/plants', async (req, res) => {
  try {
    const { search, status } = req.query;
    let queryText = 'SELECT * FROM plants';
    const params = [];
    const conditions = [];

    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      const pIdx = params.length;
      conditions.push(`(
        LOWER(id) LIKE $${pIdx} OR 
        LOWER(species_key) LIKE $${pIdx} OR 
        LOWER(custom_species) LIKE $${pIdx} OR 
        LOWER(region_en) LIKE $${pIdx} OR 
        LOWER(region_hi) LIKE $${pIdx} OR 
        LOWER(zone) LIKE $${pIdx} OR 
        LOWER(planter) LIKE $${pIdx}
      )`);
    }

    if (status && status !== 'ALL') {
      if (status === 'Queued') {
        conditions.push(`synced = FALSE`);
      } else {
        params.push(status);
        conditions.push(`status = $${params.length}`);
      }
    }

    if (conditions.length > 0) {
      queryText += ' WHERE ' + conditions.join(' AND ');
    }

    queryText += ' ORDER BY created_at DESC;';

    const result = await query(queryText, params);
    const plants = result.rows.map(formatPlant);
    res.json(plants);
  } catch (err) {
    console.error('Error fetching plants:', err);
    res.status(500).json({ error: 'Failed to retrieve plants from database' });
  }
});

// Get single plant details and history
app.get('/api/plants/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const plantRes = await query('SELECT * FROM plants WHERE id = $1;', [id]);
    if (plantRes.rows.length === 0) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    const logsRes = await query(
      'SELECT * FROM health_logs WHERE plant_id = $1 ORDER BY logged_at DESC;',
      [id]
    );

    res.json({
      plant: formatPlant(plantRes.rows[0]),
      healthLogs: logsRes.rows
    });
  } catch (err) {
    console.error(`Error fetching plant ${req.params.id}:`, err);
    res.status(500).json({ error: 'Failed to retrieve plant record' });
  }
});

// Register a new plantation
app.post('/api/plants', async (req, res) => {
  try {
    const authUser = await getSessionUser(req.headers.authorization?.replace(/^Bearer\s+/i, ''));
    if (!authUser) return res.status(401).json({ error: 'Please log in before registering a plant.' });
    const {
      speciesKey,
      customSpecies = '',
      regionEn,
      regionHi,
      zone,
      lat,
      lng,
      planter,
      guardKey = 'Tree Guard',
      captureMode = 'Auto GPS',
      dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      status = 'Healthy',
      synced = true,
      note = '',
      photo
    } = req.body;

    if (!planter || !speciesKey || lat === undefined || lng === undefined) {
      return res.status(400).json({ error: 'Missing required plantation fields (planter, speciesKey, lat, lng)' });
    }

    // Determine or generate unique ID if not supplied
    let plantId = req.body.id;
    if (!plantId) {
      const stats = await computeCampaignStats();
      const code = (regionEn && regionEn.includes('Shantikunj')) ? 'STK' : 'HRD';
      const nextSeq = String(stats.totalPlanted + 1).padStart(6, '0');
      plantId = `SNK-2026-${code}-${nextSeq}`;
    }

    // Save image to the dedicated uploads folder and obtain its relative location address
    const photoLocation = savePhotoToFile(photo, plantId);

    const insertSql = `
      INSERT INTO plants (
        id, species_key, custom_species, region_en, region_hi, zone,
        lat, lng, planter, guard_key, capture_mode, date_str,
        status, synced, note, photo, user_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *;
    `;

    const values = [
      plantId,
      speciesKey,
      customSpecies,
      regionEn || 'Shantikunj Campus, Haridwar',
      regionHi || 'शांतिकुंज परिसर, हरिद्वार',
      zone || 'Community Green Zone',
      parseFloat(lat),
      parseFloat(lng),
      planter.trim(),
      guardKey,
      captureMode,
      dateStr,
      status,
      Boolean(synced),
      note,
      photoLocation,
      authUser.id
    ];

    const result = await query(insertSql, values);
    const newPlant = formatPlant(result.rows[0]);

    // Initial audit log
    await query(`
      INSERT INTO health_logs (plant_id, previous_status, new_status, note)
      VALUES ($1, 'Planted', $2, $3);
    `, [plantId, status, note || 'Initial plantation record']);

    const firstPlant = !(await query('SELECT 1 FROM plants WHERE user_id = $1 AND id <> $2 LIMIT 1', [authUser.id, plantId])).rowCount;
    let certificate = null;
    if (firstPlant) {
      certificate = generate_server_certificate(plantId, authUser.name, dateStr, regionEn);
      await query('UPDATE visitor_users SET certificate_issued = TRUE WHERE id = $1', [authUser.id]);
    }
    const updatedStats = await computeCampaignStats();

    res.status(201).json({
      success: true,
      message: 'Plantation registered successfully in PostgreSQL',
      plant: newPlant,
      user: { id: authUser.id, userCode: authUser.userCode, name: authUser.name },
      certificate: certificate ? { url: certificate, firstPlant: true } : { url: null, firstPlant: false },
      stats: updatedStats
    });
  } catch (err) {
    console.error('Error inserting plant:', err);
    res.status(500).json({ error: 'Failed to save plantation record: ' + err.message });
  }
});

// Update health check status
app.patch('/api/plants/:id/health', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note = '' } = req.body;

    if (!status || !['Healthy', 'Needs Care'].includes(status)) {
      return res.status(400).json({ error: 'Valid status ("Healthy" or "Needs Care") is required' });
    }

    // Retrieve previous state
    const currentRes = await query('SELECT status FROM plants WHERE id = $1;', [id]);
    if (currentRes.rows.length === 0) {
      return res.status(404).json({ error: 'Plant not found' });
    }
    const prevStatus = currentRes.rows[0].status;

    // Update plant record
    const updateRes = await query(`
      UPDATE plants
      SET status = $1, note = COALESCE(NULLIF($2, ''), note), updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *;
    `, [status, note, id]);

    // Audit log
    await query(`
      INSERT INTO health_logs (plant_id, previous_status, new_status, note)
      VALUES ($1, $2, $3, $4);
    `, [id, prevStatus, status, note || 'Field health check observation']);

    const updatedPlant = formatPlant(updateRes.rows[0]);
    const updatedStats = await computeCampaignStats();

    res.json({
      success: true,
      message: 'Sapling health status updated in PostgreSQL',
      plant: updatedPlant,
      stats: updatedStats
    });
  } catch (err) {
    console.error(`Error updating health for plant ${req.params.id}:`, err);
    res.status(500).json({ error: 'Failed to update sapling health status' });
  }
});

// Batch sync offline queued records
app.post('/api/plants/batch-sync', async (req, res) => {
  try {
    const { plants } = req.body;
    if (!Array.isArray(plants) || plants.length === 0) {
      return res.status(400).json({ error: 'No plants provided for synchronization' });
    }

    const syncedResults = [];
    for (const p of plants) {
      const photoLocation = savePhotoToFile(p.photo, p.id);
      const insertSql = `
        INSERT INTO plants (
          id, species_key, custom_species, region_en, region_hi, zone,
          lat, lng, planter, guard_key, capture_mode, date_str,
          status, synced, note, photo
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, TRUE, $14, $15)
        ON CONFLICT (id) DO UPDATE SET
          synced = TRUE,
          status = EXCLUDED.status,
          note = EXCLUDED.note,
          photo = EXCLUDED.photo,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *;
      `;
      const values = [
        p.id,
        p.speciesKey,
        p.customSpecies || '',
        p.regionEn || 'Haridwar, Uttarakhand',
        p.regionHi || 'हरिद्वार, उत्तराखंड',
        p.zone || 'Field Zone',
        parseFloat(p.lat),
        parseFloat(p.lng),
        p.planter || 'Volunteer',
        p.guardKey || 'Tree Guard',
        p.captureMode || 'Manual',
        p.dateStr || new Date().toLocaleDateString('en-GB'),
        p.status || 'Healthy',
        p.note || 'Synced from offline field mode',
        photoLocation
      ];
      const resRow = await query(insertSql, values);
      syncedResults.push(formatPlant(resRow.rows[0]));
    }

    const updatedStats = await computeCampaignStats();

    res.json({
      success: true,
      message: `Successfully synced ${syncedResults.length} record(s) to PostgreSQL`,
      syncedCount: syncedResults.length,
      plants: syncedResults,
      stats: updatedStats
    });
  } catch (err) {
    console.error('Error during batch-sync:', err);
    res.status(500).json({ error: 'Failed to batch sync offline records: ' + err.message });
  }
});

// Dedicated image upload endpoint (stores in uploads/ folder and returns location address)
app.post('/api/upload', (req, res) => {
  try {
    const { image, name = 'sapling' } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'Image data is required' });
    }
    const location = savePhotoToFile(image, name);
    res.json({
      success: true,
      url: location,
      location: location
    });
  } catch (err) {
    console.error('Error in /api/upload:', err);
    res.status(500).json({ error: 'Failed to process image upload' });
  }
});

// ==================== ADMIN DASHBOARD REST API ====================

// Get all admin config parameters
app.get('/api/admin/config', async (req, res) => {
  try {
    const result = await query('SELECT key, val_int, val_str FROM campaign_config;');
    const config = {};
    result.rows.forEach(r => {
      config[r.key] = r.val_str !== null && r.val_str !== '' ? r.val_str : r.val_int;
    });
    res.json(config);
  } catch (err) {
    console.error('Error fetching admin config:', err);
    res.status(500).json({ error: 'Failed to fetch admin config' });
  }
});

// Update admin config parameters (broadcast message, geofence, baseline)
app.post('/api/admin/config', async (req, res) => {
  try {
    const updates = req.body;
    for (const [key, val] of Object.entries(updates)) {
      if (typeof val === 'number') {
        await query(`
          INSERT INTO campaign_config (key, val_int, val_str)
          VALUES ($1, $2, $3)
          ON CONFLICT (key) DO UPDATE SET val_int = $2, val_str = $3;
        `, [key, val, String(val)]);
      } else {
        await query(`
          INSERT INTO campaign_config (key, val_int, val_str)
          VALUES ($1, NULL, $2)
          ON CONFLICT (key) DO UPDATE SET val_str = $2;
        `, [key, String(val || '')]);
      }
    }
    const updatedStats = await computeCampaignStats();
    res.json({ success: true, message: 'Configuration saved in PostgreSQL', stats: updatedStats });
  } catch (err) {
    console.error('Error saving admin config:', err);
    res.status(500).json({ error: 'Failed to save configuration: ' + err.message });
  }
});

// Verify Admin Security PIN
app.post('/api/admin/verify-pin', async (req, res) => {
  try {
    const { pin } = req.body;
    const pinRes = await query("SELECT val_str FROM campaign_config WHERE key = 'admin_pin';");
    const correctPin = pinRes.rows[0]?.val_str || '1008';
    if (String(pin).trim() === correctPin) {
      return res.json({ success: true, authorized: true, token: 'sankalp_auth_' + Date.now() });
    }
    return res.status(401).json({ success: false, error: 'Invalid security PIN' });
  } catch (err) {
    console.error('PIN verify error:', err);
    res.status(500).json({ error: 'Failed to verify PIN' });
  }
});

// Update audit status for a single plant (Verified or Flagged)
app.patch('/api/plants/:id/audit', async (req, res) => {
  try {
    const { id } = req.params;
    const { auditState } = req.body;
    if (!auditState || !['Verified', 'Flagged'].includes(auditState)) {
      return res.status(400).json({ error: 'Valid auditState ("Verified" or "Flagged") is required' });
    }
    const result = await query(`
      UPDATE plants
      SET audit_state = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *;
    `, [auditState, id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Plant not found' });
    }
    const updatedStats = await computeCampaignStats();
    res.json({ success: true, plant: formatPlant(result.rows[0]), stats: updatedStats });
  } catch (err) {
    console.error('Error updating audit state:', err);
    res.status(500).json({ error: 'Failed to update audit state' });
  }
});

// Bulk update audit state (e.g. approve all flagged submissions)
app.post('/api/plants/bulk-audit', async (req, res) => {
  try {
    const { auditState = 'Verified', ids, allFlagged } = req.body;
    let updateRes;
    if (allFlagged) {
      updateRes = await query(`
        UPDATE plants
        SET audit_state = $1, updated_at = CURRENT_TIMESTAMP
        WHERE audit_state = 'Flagged'
        RETURNING id;
      `, [auditState]);
    } else if (Array.isArray(ids) && ids.length > 0) {
      updateRes = await query(`
        UPDATE plants
        SET audit_state = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = ANY($2::text[])
        RETURNING id;
      `, [auditState, ids]);
    } else {
      return res.status(400).json({ error: 'Provide ids array or allFlagged: true' });
    }
    const updatedStats = await computeCampaignStats();
    res.json({ success: true, updatedCount: updateRes.rowCount, stats: updatedStats });
  } catch (err) {
    console.error('Bulk audit error:', err);
    res.status(500).json({ error: 'Failed to bulk update audit state' });
  }
});

// Delete a rejected or duplicate plant
app.delete('/api/plants/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deleteRes = await query('DELETE FROM plants WHERE id = $1 RETURNING id;', [id]);
    if (deleteRes.rows.length === 0) {
      return res.status(404).json({ error: 'Plant not found' });
    }
    const updatedStats = await computeCampaignStats();
    res.json({ success: true, message: `Plant ${id} removed from PostgreSQL registry`, stats: updatedStats });
  } catch (err) {
    console.error('Delete plant error:', err);
    res.status(500).json({ error: 'Failed to delete plant record' });
  }
});

// Run live Geofence & Anti-fraud anomaly scan across all plant submissions
app.post('/api/admin/geofence-scan', async (req, res) => {
  try {
    const { centerLat = 29.9835, centerLng = 78.1872, radiusKm = 65, flagManual = true } = req.body;
    const allPlants = await query('SELECT id, lat, lng, capture_mode, audit_state FROM plants;');
    const toFlag = [];
    allPlants.rows.forEach(p => {
      const dLat = (parseFloat(p.lat) - parseFloat(centerLat)) * 111.0;
      const dLng = (parseFloat(p.lng) - parseFloat(centerLng)) * 111.0 * Math.cos(parseFloat(centerLat) * Math.PI / 180);
      const distKm = Math.sqrt(dLat * dLat + dLng * dLng);
      if (distKm > parseFloat(radiusKm) || (flagManual && p.capture_mode === 'Manual')) {
        toFlag.push(p.id);
      }
    });

    if (toFlag.length > 0) {
      await query(`
        UPDATE plants
        SET audit_state = 'Flagged', updated_at = CURRENT_TIMESTAMP
        WHERE id = ANY($1::text[]);
      `, [toFlag]);
    }

    const updatedStats = await computeCampaignStats();
    res.json({
      success: true,
      totalScanned: allPlants.rows.length,
      flaggedCount: toFlag.length,
      flaggedIds: toFlag,
      stats: updatedStats
    });
  } catch (err) {
    console.error('Geofence scan error:', err);
    res.status(500).json({ error: 'Failed to run geofence scan' });
  }
});

// Export full plantation registry as downloadable CSV
app.get('/api/admin/export-csv', async (req, res) => {
  try {
    const result = await query('SELECT * FROM plants ORDER BY created_at DESC;');
    const headers = [
      'Unique_ID', 'Species', 'Custom_Species', 'Planter_Name',
      'Region_EN', 'Region_HI', 'Zone', 'Latitude', 'Longitude',
      'Tree_Guard', 'Capture_Mode', 'Health_Status', 'Audit_Status',
      'Photo_URL', 'Date_Planted', 'Created_At'
    ];
    const lines = [headers.join(',')];
    result.rows.forEach(r => {
      lines.push([
        r.id,
        `"${(r.species_key || '').replace(/"/g, '""')}"`,
        `"${(r.custom_species || '').replace(/"/g, '""')}"`,
        `"${(r.planter || '').replace(/"/g, '""')}"`,
        `"${(r.region_en || '').replace(/"/g, '""')}"`,
        `"${(r.region_hi || '').replace(/"/g, '""')}"`,
        `"${(r.zone || '').replace(/"/g, '""')}"`,
        r.lat,
        r.lng,
        `"${r.guard_key || ''}"`,
        `"${r.capture_mode || ''}"`,
        `"${r.status || ''}"`,
        `"${r.audit_state || 'Verified'}"`,
        `"${r.photo || ''}"`,
        `"${r.date_str || ''}"`,
        `"${r.created_at || ''}"`
      ].join(','));
    });
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="Sankalp_100K_Registry_${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(lines.join('\n'));
  } catch (err) {
    console.error('CSV export error:', err);
    res.status(500).json({ error: 'Failed to export CSV: ' + err.message });
  }
});

// Dedicated route for Admin Dashboard SPA
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'public')));

// Catch-all route to serve SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error', details: err.message });
});

// Start server after verifying DB connection
async function startServer() {
  try {
    await waitForDatabase(20, 2000);
    await initAuthSchema();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`=======================================================`);
      console.log(`🌲 Sankalp 100K Vriksharopan GIS Tracker Server running`);
      console.log(`📍 Web Interface: http://localhost:${PORT}`);
      console.log(`📍 REST API:       http://localhost:${PORT}/api/health`);
      console.log(`🐘 Database:       PostgreSQL (connected & verified)`);
      console.log(`🗺️ Map Engine:     Leaflet Interactive GIS with Carto/Esri/Topo`);
      console.log(`=======================================================`);
    });
  } catch (err) {
    console.error('Fatal: could not start server:', err);
    process.exit(1);
  }
}

module.exports = app;

if (require.main === module) {
  startServer();
}
