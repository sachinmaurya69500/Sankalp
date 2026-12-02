# Sankalp 100K — Admin Operations Center & Mission Control
### संकल्प 1 लाख वृक्षारोपण महाअभियान — प्रशासनिक नियंत्रण कक्ष

---

## 🌟 Executive Summary

In response to the mission command requirements, the secret modal interface from `sankalp_100k_vriksharopan_drive_tracker(1).html` has been transformed into a **standalone, high-density Admin Operations Center (`/admin`)**. Engineered with a modern **Dark Obsidian & Glassmorphic visual language** (`#090d16`, `#0f172a`), the dashboard provides mission directors, forest rangers, and audit supervisors with real-time governance, Haversine anti-fraud geofencing, photo audit queues, botanical analytics, and live broadcast dispatching.

---

## 🖥️ Visual Preview & UI/UX Design

![Admin Operations Center](/home/aman-/.gemini/antigravity/brain/84695a1b-0f45-4213-90a1-1afe72cb8e78/admin_dashboard_preview.png)

### 🎨 Key Aesthetic & UX Advancements
* **Obsidian Glassmorphism Theme**: Depth-layered surface hierarchy (`#090d16` canvas with `#0f172a` glass panels and `rgba(255,255,255,0.06)` borders), eliminating visual clutter while highlighting critical metrics.
* **Typographic Hierarchy**: Distinct pairing of **Plus Jakarta Sans** for crisp, commanding UI labels and **JetBrains Mono** for numerical tallies, unique submission IDs, and GPS coordinates.
* **Glowing Accent Signals**:
  - `Emerald (#10b981)` for verified submissions, healthy saplings, and safe geofence coordinates.
  - `Amber (#f59e0b)` for items requiring care, flagged submissions, and pending audits.
  - `Rose (#f43f5e)` for dead saplings, geofence violations, and permanent purge actions.
  - `Cyan (#06b6d4)` for live Haversine calculations and geofence boundary radii.

---

## 🏗️ Architecture & Component Hierarchy

```mermaid
graph TD
    subgraph ClientLayer ["Clients & Frontends"]
        MobileApp["Android Mobile App (Capacitor Native APK)"]
        PublicWeb["Public GIS Tracker (/ (Port 8088))"]
        AdminWeb["Admin Operations Center (/admin)"]
    end

    subgraph Security ["Security & Gatekeeper"]
        PINAuth["PIN Verification Gatekeeper (Default: 1008)"]
        SessionStore["Bearer Token Session Storage"]
    end

    subgraph AdminModules ["Admin Operations Modules"]
        HUD["Live KPI Metric HUD (6 Realtime Indicators)"]
        AuditQueue["Submission & Photo Audit Queue (Inline Status/Delete)"]
        GISMap["Interactive GIS Corridor Map (Leaflet.js + Boundaries)"]
        GeofenceEngine["Haversine Geofence & Anti-Fraud Scanner (Radius Slider)"]
        SpeciesAnalytics["Botanical Breakdown & Planter Leaderboard"]
        BroadcastCalibration["Live Field Broadcast & Baseline Calibrator"]
    end

    subgraph BackendREST ["Node.js Express REST API (:8088)"]
        APIAdminConfig["GET/POST /api/admin/config"]
        APIVerifyPIN["POST /api/admin/verify-pin"]
        APIAudit["PATCH /api/plants/:id/audit & POST /api/plants/bulk-audit"]
        APIDelete["DELETE /api/plants/:id"]
        APIGeofenceScan["POST /api/admin/geofence-scan"]
        APIExportCSV["GET /api/admin/export-csv"]
    end

    subgraph Storage ["PostgreSQL 16 & Filesystem"]
        PG["PostgreSQL Database (:5435)"]
        UploadsFS["Physical Photos Directory (./uploads/)"]
    end

    AdminWeb --> PINAuth --> SessionStore --> AdminModules
    AdminModules --> BackendREST
    BackendREST --> PG
    BackendREST --> UploadsFS
    PublicWeb -.->|"Live Broadcast Sync"| PG
    MobileApp -.->|"Offline & Native Sync"| BackendREST
```

---

## 📋 Comprehensive Feature Matrix

### 1. 🔐 Stealth Access & Security Gatekeeper
* **Completely Hidden from Public View**: The volunteer mobile application has no visible "Admin" button or link in the UI.
* **Rapid 3-Tap Logo Gesture**: Tapping or clicking the Sankalp sprout logo in the top-left header 3 times rapidly (within 900ms) triggers subtle haptic feedback and navigates to the Admin Center.
* **Keyboard Shortcut (Desktop)**: Pressing `Ctrl + Shift + A` on any page instantly triggers navigation to `/admin`.
* **Direct URL Navigation**: Coordinators can directly visit or bookmark `http://localhost:8088/admin`.
* **PIN Authentication**: Access protected by a configurable 4-digit PIN (default: `1008`).
* **Session Persistence**: Validates against the PostgreSQL database and issues an authenticated session token stored in browser session memory.
* **Live PIN Rotation**: Supervisors can update the security PIN anytime from the "Broadcast & Config" tab.

### 2. 📊 Live Mission KPI HUD
* **Total Plantings**: Dynamic aggregation of baseline log count + live PostgreSQL submissions with progress percentage toward the 100,000 tree goal.
* **Verified vs. Flagged**: Instant split between officially validated registrations and anomaly records awaiting review.
* **Survival Rate**: Automated calculation of `Healthy / Total Active` saplings.
* **Active Planters**: Unique volunteer count across all registered entries.
* **Manual Upload Counter**: Immediate visibility into submissions captured from device galleries rather than live hardware GPS cameras.

### 3. 🔍 Submission & Photo Audit Queue
* **High-Density Data Grid**: Shows sapling photo thumbnail, Unique ID (`SNK-2026-HRD-XXXX`), species, planter, zone, GPS coordinates, capture mode badge, health badge, and audit state.
* **Inline Photo Zoom & Lightbox**: Hovering over thumbnails provides an instant preview; clicking opens a high-resolution lightbox with complete submission metadata.
* **Action Controls**:
  - `Flag / Approve`: Instant toggling between `Verified` and `Flagged` state in PostgreSQL.
  - `Update Health`: Modal logger allowing health transitions (`Healthy`, `Needs Care`, `Dead`) with notes that append to `health_audits`.
  - `Green Passport`: Instant preview of the volunteer's digital certificate.
  - `Delete / Purge`: Cascade removal of fraudulent or duplicate entries.
* **Bulk Clearance**: One-click bulk approval for all filtered or flagged entries.

### 4. 🗺️ Interactive GIS Corridor Map
* **CartoDB Voyager Canvas**: Crisp, high-contrast map rendering centered on the Uttarakhand Shivalik corridor.
* **Dynamic Geofence Boundary**: Glowing cyan SVG perimeter circle visually representing the active geofence radius.
* **Status-Coded Markers**: Verified trees (Emerald), Flagged trees (Amber), Needs Care (Rose) with interactive popups and quick links.

### 5. 🛡️ Configurable Geofence & Anti-Fraud Scanner
* **Custom Epicenter**: Lat/Lng inputs allowing relocation of the corridor epicenter (default: Shantikunj Gayatri Teerth `29.9835°N, 78.1872°E`).
* **Radius Slider**: Adjustable from 10 km to 250 km with live perimeter preview.
* **Anti-Fraud Guardrails**: Toggleable "Flag Manual Uploads" policy to prevent spoofed gallery uploads without GPS hardware tags.
* **One-Click Haversine Scanner**: Calculates great-circle distance for all records using spherical trigonometry:
  $$d = 2R \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)}\right)$$
  Automatically marks records exceeding the corridor boundary or missing valid coordinates as `Flagged`.

### 6. 📈 Species & Volunteer Leaderboard
* **Botanical Species Breakdown**: Visual distribution bars showing tree counts and percentages (Neem, Peepal, Banyan, Amla, Arjun, Bel, Gulmohar, Tulsi, etc.).
* **Volunteer Planter Leaderboard**: Ranked table recognizing top contributors with gold (🥇), silver (🥈), and bronze (🥉) podium badges.
* **Regional Breakdown**: Real-time distribution across Haridwar, Rishikesh, Dehradun, DSVV Campus, and Rajaji National Park.

### 7. 📢 Field Broadcast Dispatcher & Calibration
* **Live Push Banner**: Real-time announcement composer. Messages saved here immediately display on the mobile app's top notification banner.
* **Baseline Calibrator**: Allows forest officials to input verified paper log tallies (e.g. 42,844 trees) to keep the 100K counter synchronized without altering digital GPS records.

### 8. 📥 RFC-4180 CSV Registry Export
* **One-Click Registry Download**: Direct streaming of all tree records with headers:
  `Unique_ID, Species, Custom_Species, Planter_Name, Region_EN, Region_HI, Zone, Latitude, Longitude, Tree_Guard, Capture_Mode, Health_Status, Audit_Status, Photo_URL, Date_Planted, Created_At`
* **Route**: `GET http://localhost:8088/api/admin/export-csv`

---

## 📡 REST API Reference

| Endpoint | Method | Description | Payload / Response |
| :--- | :--- | :--- | :--- |
| `/admin` | `GET` | Serves Admin Dashboard SPA | HTML / CSS / JS |
| `/api/admin/verify-pin` | `POST` | Authenticates Admin PIN | `{"pin": "1008"}` &rarr; `{"authorized": true, "token": "..."}` |
| `/api/admin/config` | `GET` | Fetches active guardrails & geofence settings | `{"geofenceLat": 29.9835, "radiusKm": 65, "broadcastMsg": "..."}` |
| `/api/admin/config` | `POST` | Updates campaign config in PostgreSQL | Updates `campaign_config` table |
| `/api/plants/:id/audit` | `PATCH` | Updates audit status of single tree | `{"audit_state": "Verified" \| "Flagged"}` |
| `/api/plants/bulk-audit` | `POST` | Bulk approves submissions | `{"audit_state": "Verified"}` |
| `/api/plants/:id` | `DELETE` | Cascade deletes tree & health logs | `{"success": true, "message": "Record deleted"}` |
| `/api/admin/geofence-scan` | `POST` | Executes Haversine anomaly scan | `{"flaggedCount": N, "totalScanned": M}` |
| `/api/admin/export-csv` | `GET` | Streams RFC-4180 CSV registry | `text/csv` attachment |

---

## 📱 Mobile App Synchronization

The updated Admin Dashboard (`admin.html`) has been bundled into the native Android application:
* **Assets Mirrored**: `android/app/src/main/assets/public/admin.html`
* **Compiled APK**: [`sankalp-100k-vriksharopan.apk`](file:///run/media/aman-/ARC%20AGI/sankalp_vriksharopan_tracker/sankalp-100k-vriksharopan.apk) (8.74 MB)
* **PWA Direct Access**: Both desktop and mobile browsers can access the admin console directly via `http://localhost:8088/admin`.
