# Sankalp 100K — Dual Mobile Apps Architecture
### संकल्प 1 लाख वृक्षारोपण महाअभियान — समर्पित मोबाइल ऍप्स

---

## 🌟 Overview & Separation of Concerns

The project now features **two completely separate, dedicated native Android mobile applications** that operate on the same unified PostgreSQL database, Express REST API, and local photo storage:

```mermaid
graph TD
    subgraph StorageLayer ["Unified Storage & Backend Layer"]
        PG["PostgreSQL Database (:5435)"]
        UploadsFS["Sapling Photos Directory (./uploads/)"]
        API["Node.js Express REST API (:8088)"]
        API --> PG
        API --> UploadsFS
    end

    subgraph VolunteerEcosystem ["1. Volunteer Ecosystem"]
        VolunteerAPK["sankalp-100k-volunteer.apk<br/>(org.sankalp100k.volunteer)"]
        VolunteerUI["Volunteer Field Interface<br/>(Camera + GPS + Offline Sync + Passports)"]
        VolunteerAPK --> VolunteerUI
        VolunteerUI -->|"Planting Submissions & Sync"| API
    end

    subgraph AdminEcosystem ["2. Admin Operations Ecosystem"]
        AdminAPK["sankalp-100k-admin.apk<br/>(org.sankalp100k.admin)"]
        AdminUI["Admin Operations Center<br/>(Photo Audit + Geofence Scanner + GIS Map + Leaderboard)"]
        AdminAPK --> AdminUI
        AdminUI -->|"Audit & Config APIs"| API
    end
```

---

## 📱 Side-by-Side Application Matrix

| Property | 🌿 Sankalp Volunteer App | 🛡️ Sankalp Admin App |
| :--- | :--- | :--- |
| **Target User** | Field Volunteers, Planters, Activists | Forest Supervisors, Mission Directors, Audit Officers |
| **Application Name** | `Sankalp Volunteer` | `Sankalp Admin` |
| **Android Package ID** | `org.sankalp100k.volunteer` | `org.sankalp100k.admin` |
| **Compiled APK File** | [`sankalp-100k-volunteer.apk`](file:///run/media/aman-/ARC%20AGI/sankalp_vriksharopan_tracker/sankalp-100k-volunteer.apk) (8.71 MB) | [`sankalp-100k-admin.apk`](file:///run/media/aman-/ARC%20AGI/sankalp_vriksharopan_tracker/sankalp-100k-admin.apk) (8.72 MB) |
| **Native Project Folder** | [`android-volunteer/`](file:///run/media/aman-/ARC%20AGI/sankalp_vriksharopan_tracker/android-volunteer) | [`android-admin/`](file:///run/media/aman-/ARC%20AGI/sankalp_vriksharopan_tracker/android-admin) |
| **App Launcher Icon** | Circular forest green badge with emerald sprout | Circular dark obsidian badge with golden shield |
| **Status Bar Color** | `#14532d` (Forest Green) | `#090d16` (Obsidian Black) |
| **Core Functions** | Sapling photo capture, hardware GPS lock, species selection, tree guard toggle, offline queue, green certificate generator | Photo audit queue, inline approve/flag, Haversine geofence scan, GIS corridor map, planter leaderboard, broadcasts, CSV export |
| **Secret Gestures / Hidden Menus** | **None** (100% clean volunteer UI) | **None** (Launches directly into Admin Console) |

---

## 📸 Real Device / Emulator Evidence

````carousel
![Android Launcher App Drawer](/home/aman-/.gemini/antigravity/brain/84695a1b-0f45-4213-90a1-1afe72cb8e78/app_drawer_new_icons.png)
<!-- slide -->
![Volunteer Field App](/home/aman-/.gemini/antigravity/brain/84695a1b-0f45-4213-90a1-1afe72cb8e78/separate_volunteer_app.png)
<!-- slide -->
![Admin Operations App Live Connected](/home/aman-/.gemini/antigravity/brain/84695a1b-0f45-4213-90a1-1afe72cb8e78/admin_live_connected.png)
````

## ☁️ Expo Cloud & EAS Build Integration

Both applications have been officially registered and linked to your Expo account (`sachinmaurya6590`):

| Property | 🌿 Sankalp Volunteer (Expo) | 🛡️ Sankalp Admin (Expo) |
| :--- | :--- | :--- |
| **Expo Cloud Dashboard** | [expo.dev/@sachinmaurya6590/sankalp-volunteer](https://expo.dev/accounts/sachinmaurya6590/projects/sankalp-volunteer) | [expo.dev/@sachinmaurya6590/sankalp-admin](https://expo.dev/accounts/sachinmaurya6590/projects/sankalp-admin) |
| **EAS Project ID** | `ae4ab46c-634d-45ee-a26f-65bb8a4a2815` | `45c5e12d-8269-4486-9c7a-4787e46dcd4c` |
| **Active EAS Cloud Build URL** | [Volunteer Build #1 Logs](https://expo.dev/accounts/sachinmaurya6590/projects/sankalp-volunteer/builds/80ab741a-b58b-4583-9466-970bdf4c3a65) | [Admin Build #1 Logs](https://expo.dev/accounts/sachinmaurya6590/projects/sankalp-admin/builds/cf0c241b-8856-46da-8169-5c33c5805e62) |
| **Production Build Target** | Direct installable `.apk` file (`buildType: apk`) | Direct installable `.apk` file (`buildType: apk`) |
| **EAS Build Command** | `EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive` | `EAS_NO_VCS=1 eas build --platform android --profile production --non-interactive` |

---

## 🚀 Installation & Command Guide

### Install Both Apps via ADB
```bash
cd "/run/media/aman-/ARC AGI/sankalp_vriksharopan_tracker"

# Install Volunteer Mobile App
adb install -r sankalp-100k-volunteer.apk

# Install Admin Mobile App
adb install -r sankalp-100k-admin.apk
```

### Launch Direct Intents via ADB
```bash
# Launch Volunteer Field App
adb shell am start -n org.sankalp100k.volunteer/.MainActivity

# Launch Admin Command Center
adb shell am start -n org.sankalp100k.admin/.MainActivity
```
