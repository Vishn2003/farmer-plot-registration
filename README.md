# AgriPlot — Farmer Plot Registration (Web + Mobile + API)

Full-stack **Farmer Land Plot Registration** platform built with **React + Vite** (Web), **Flutter** (Android/iOS Mobile), **Node.js + Express** (REST API), and **PostgreSQL**.

## Live Links & Downloads

| Component | Link |
| :--- | :--- |
| **Web Application (Vercel)** | https://farmer-plot-registration.vercel.app |
| **Backend API (Render)** | https://agriplot-api.onrender.com/api/health/db |
| **Android Mobile APK (GitHub Releases)** | https://github.com/Vishn2003/farmer-plot-registration/releases/latest |

> **Demo Logins (change in production):**
> - **Field Officer:** `officer@farmerplot.local` / `Officer@123`
> - **Admin:** `admin@farmerplot.local` / `Admin@123`

## Key Features

- **Role-Based Authentication:** Separate portals for **Admin** and **Field Officer** (JWT + `bcryptjs`).
- **Field Officer Portal (Web & Mobile):**
  - Register farmers with **Name**, **10-digit Phone**, **12-digit Aadhaar** (AES-256-GCM encrypted at rest, SHA-256 hashed for duplicate checks, and masked as `XXXX-XXXX-1234`), and **Digital Signature** capture.
  - **Multi-Plot Support (Zero Re-Entry):** Register a **New Farmer**, or switch to **Existing Farmer** (or tap **+ Add Plot** / **Save & Add Another Plot**) to attach additional land parcels without re-entering Aadhaar or re-signing.
  - **Polygon Land Boundary + GPS:** Draw land boundaries on the map by tapping corners, dragging vertices, or tapping **Add GPS Corner** while walking the field perimeter; automatically computes land centroid and area in **acres** & **m²**.
  - **Plot Photos:** Upload from disk (Web) or capture directly with Camera / Gallery (Mobile).
  - Full CRUD (View Land on map, Edit, Delete) scoped to the logged-in Field Officer.
- **Admin Portal (Web & Mobile):**
  - Full CRUD on **Field Officers** (create, edit, activate/deactivate, delete).
  - Inspect each officer's assigned farmers, digital signatures, and registered plots.
  - **Reassign farmers** (and their plots) between active Field Officers.
  - System-wide plot search, filter by officer, view, edit, and delete.
- **Zero-Blocker Maps:**
  - Uses **OpenStreetMap / Esri Satellite** (`Leaflet` on Web, `flutter_map` on Mobile) out of the box with no API key required.
  - Web automatically switches to **Google Maps** when `VITE_GOOGLE_MAPS_API_KEY` is added in `client/.env`.

---

## Project Structure

```text
farmer-plot-registration/
├── server/     # Node.js + Express + PostgreSQL REST API
├── client/     # React + Vite Web Application
├── mobile/     # Flutter Android/iOS Mobile Application
├── README.md
└── PROJECT_DOCUMENTATION.md
```

---

## Prerequisites

- **Node.js** v20+ (`npm`)
- **PostgreSQL** 15+
- **Flutter SDK** 3.x + **Android Studio / Android SDK** *(only needed to build/run the mobile app)*

---

## 1. Backend Setup (`server/`)

1. **Create the PostgreSQL database** (via pgAdmin or `psql`):
   ```sql
   CREATE DATABASE farmer_plot_db;
   ```
2. **Create `server/.env`** from `server/.env.example`:
   ```env
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/farmer_plot_db
   JWT_SECRET=replace-with-a-long-random-secret
   AADHAAR_ENCRYPTION_KEY=replace-with-64-hex-characters
   ```
3. **Install dependencies, initialize schema & seed demo users:**
   ```bash
   cd server
   npm install
   npm run db:init
   ```
   Default seeded demo credentials:
   - **Admin:** `admin@farmerplot.local` / `Admin@123`
   - **Field Officer:** `officer@farmerplot.local` / `Officer@123`
4. **Start the backend server:**
   ```bash
   npm run dev
   ```
   API runs at `http://0.0.0.0:5000` (health check: `GET /api/health`).

---

## 2. Run the Web Application (`client/`)

1. **Create `client/.env`** from `client/.env.example` *(optional: leave `VITE_GOOGLE_MAPS_API_KEY=` blank to use OpenStreetMap/Satellite)*:
   ```env
   VITE_GOOGLE_MAPS_API_KEY=
   ```
2. **Install dependencies & start Vite:**
   ```bash
   cd client
   npm install
   npm run dev
   ```
3. Open **`http://localhost:5173`** in your browser.

---

## 3. Run the Mobile App (`mobile/`)

Make sure the **`server/`** backend is running first (`npm run dev`).

1. **Install Flutter packages:**
   ```bash
   cd mobile
   flutter pub get
   ```
2. **Run on Android Emulator or USB-connected Android Phone:**
   ```bash
   flutter run
   ```
3. **Build a standalone Android APK:**
   ```bash
   flutter build apk --release
   ```
   Output APK path: `mobile/build/app/outputs/flutter-apk/app-release.apk`.

### Connecting the Mobile App to Your Backend
On the **AgriPlot Mobile** login screen, tap **Backend Server URL** at the bottom and use the URL matching your setup:
- **Android Emulator:** `http://10.0.2.2:5000`
- **Phone on Same Wi-Fi:** `http://<YOUR-PC-LAN-IP>:5000` *(allow TCP port `5000` in Windows Firewall)*
- **Phone on Mobile Data + USB Cable:** Run `adb reverse tcp:5000 tcp:5000` on your PC, then enter `http://localhost:5000`
- **Remote Phone on Mobile Data (No Cable):** Expose port `5000` with Cloudflare Tunnel (`cloudflared tunnel --url http://localhost:5000`) and paste the generated `https://...trycloudflare.com` URL.

---

## Running Tests & Verification

```bash
# Backend unit & API tests
cd server
npm test

# Web production build check
cd client
npm run build

# Flutter static analysis & widget tests
cd mobile
flutter analyze
flutter test
```

---

## 4. Deploy Online 24/7 (Neon + Render + Vercel)

1. **PostgreSQL ([Neon](https://neon.tech)):** Create a free PostgreSQL database and copy its `DATABASE_URL` (`?sslmode=require`).
2. **Backend API ([Render](https://render.com)):**
   - Connect your GitHub repo using [render.yaml](render.yaml) (or create a Web Service with Root Directory `server`, Build `npm install`, Start `npm start`).
   - Set environment variables: `DATABASE_URL`, `JWT_SECRET` (random 32+ chars), `AADHAAR_ENCRYPTION_KEY` (64 hex chars), and `CLIENT_ORIGIN` (your Vercel URL, e.g. `https://agriplot.vercel.app`).
   - Copy your Render URL (e.g. `https://agriplot-api.onrender.com`).
3. **React Web App ([Vercel](https://vercel.com)):**
   - Import the repo with **Root Directory** `client` (`client/vercel.json` handles SPA routing).
   - Set Environment Variable `VITE_API_BASE_URL=https://agriplot-api.onrender.com` and deploy.
4. **Mobile APK:** Open **AgriPlot** on any phone → tap **Backend Server URL** → enter `https://agriplot-api.onrender.com` and sign in!

> **Note on Free Tier Storage:** Render's free Web Service resets local disk (`server/uploads/`) when sleeping or redeploying; for permanent production image storage, pair `server/` with S3/R2/Cloudinary or Render Persistent Disk.
