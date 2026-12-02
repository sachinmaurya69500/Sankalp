# 🌿 Sankalp 100K: Vriksharopan Drive & Geo-Tracking System
### संकल्प 1 लाख वृक्षारोपण महाअभियान (हरिद्वार • शांतिकुंज • देव संस्कृति विश्वविद्यालय)

Complete end-to-end production repository containing the backend API, interactive GIS Leaflet web applications, PostgreSQL persistence, and Expo/React Native mobile applications for Android.

---

## 📁 Repository Structure

```
sankalp_vriksharopan_tracker/
├── docker-compose.yml            # Multi-container deployment (Postgres 16 + Python API)
├── .env                          # Environment variables & server configuration
├── README.md                     # This master guide
├── app/                          # Legacy web assets and former Express implementation
│   ├── Dockerfile                # Production container build
│   ├── server.js                 # Express REST API, GIS endpoints, photo upload handler
│   ├── db.js                     # PostgreSQL connection pool with auto-reconnect
│   ├── package.json              # Backend dependencies (express, pg, cors, multer, etc.)
│   └── public/                   # Client-side web applications & static assets
│       ├── index.html            # Sankalp Volunteer App (GPS, cascading taxonomy, certificate generator)
│       ├── admin.html            # Sankalp Admin Command Center (GIS live map, analytics, audits)
│       ├── icons/                # Sankalp official logo, certificate template, pledge poster
│       └── uploads/              # Offline SVG saplings & uploaded photo storage
├── db/
│   └── init.sql                  # PostgreSQL database schema, indexes & initial seed data
├── uploads/                      # Dedicated persistent volume for sapling photographs
├── mobile-expo/                  # Standalone Expo React Native Android Applications
│   ├── sankalp-volunteer/        # Volunteer Mobile App (Tailscale connectivity, camera, GPS)
│   │   ├── App.js                # WebView with dynamic Tailscale/Server config modal
│   │   ├── app.json              # Expo configuration (com.sankalp.volunteer, app logo)
│   │   ├── eas.json              # EAS cloud build profile
│   │   ├── package.json
│   │   └── assets/               # App icons, splash screens, certificate template
│   └── sankalp-admin/            # Admin Mobile App (Strict separation, coordinator tools)
│       ├── App.js                # Dedicated admin WebView pointing to /admin
│       ├── app.json              # Expo configuration (com.sankalp.admin, app logo)
│       ├── eas.json              # EAS cloud build profile
│       ├── package.json
│       └── assets/               # App icons, splash screens
└── documentation/                # Complete architecture & design documentation
    ├── hierarchical_plant_taxonomy_documentation.md
    ├── prashasti_patra_certificate_documentation.md
    ├── tree_pledge_popup_documentation.md
    └── *.png                     # Visual verification screenshots
```

---

## 🚀 Running the Full-Stack Server via Docker

From this folder, run:

```bash
docker compose up -d --build
```

### Checking Status & Logs:
```bash
docker compose ps
docker compose logs -f app
```

### Access Endpoints:
- **Volunteer Field App**: `http://localhost:8088/` or `http://100.72.163.58:8088/`
- **Admin Command Center**: `http://localhost:8088/admin` or `http://100.72.163.58:8088/admin`
- **PostgreSQL Database**: Port `5435` (`postgres://sankalp_user:sankalp_secure_password@localhost:5435/sankalp_db`)

---

## 📱 Building Android APKs with Expo EAS

Both mobile applications are configured for EAS cloud builds and production APK output.

### 1. Build Volunteer APK:
```bash
cd mobile-expo/sankalp-volunteer
npm install
EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive
```

### 2. Build Admin APK:
```bash
cd ../sankalp-admin
npm install
EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive
```

The output `.apk` links will be generated in your Expo dashboard and saved to Expo cloud storage for direct download and distribution.

## 🐍 Python Backend

The production API now runs from `python_backend/` using FastAPI and psycopg, with the same PostgreSQL schema and REST endpoints as the former Express server. Docker uses this Python service automatically:

```bash
docker compose up -d --build
curl http://localhost:8088/api/health
```

The backend provides plant registration, offline batch sync, health and audit updates, campaign statistics, admin configuration, PIN verification, geofence scanning, CSV export, and image uploads. The Android applications must use these `/api/*` endpoints; the current APK wrappers were originally WebViews and therefore require their bundled client screens to be replaced with native API screens if no web client is to be served.

---

## 🛡️ Security & Complete Separation Policy

- **Volunteer App**: Strictly restricted to registration, GPS confirmation, GIS map tracking, and Prashasti Patra generation. Logo clicks trigger the inspirational Tree Pledge ("एक वृक्ष के अनुपम अनुदान"). There is **NO 3-tap or hidden backdoor** to the admin console.
- **Admin App**: Completely isolated app for coordinators, requiring the `sankalp-admin` APK or direct authenticated `/admin` URL access.

---

## 🌿 Hierarchical Plant Taxonomy

1. **Two Primary Categories**:
   - `🌱 मौसमी पौधे (Seasonal Plants)`
   - `🌳 वार्षिक एवं बहुवर्षीय वृक्ष (Annual & Perennial Trees)`
2. **Dynamic Cascading Subcategories**:
   - Seasonal: *मौसमी फूल, औषधीय जड़ी-बूटी, सब्जियां एवं लताएं*
   - Annual: *पवित्र एवं विशाल छायादार वृक्ष, फलदार वृक्ष, आयुर्वेदिक एवं औषधीय वृक्ष, इमारती एवं शोभाकारी वृक्ष*
3. **Multi-Name Dropdown Format**:
   - `[हिंदी नाम] — [English Common Name] ([Botanical Latin Name])`
   - e.g., `पीपल (अश्वत्थ) — Peepal / Sacred Fig (Ficus religiosa)`
   - e.g., `तुलसी (श्याम/राम) — Holy Basil / Tulsi (Ocimum tenuiflorum)`
