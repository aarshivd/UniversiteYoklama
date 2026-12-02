# University Attendance System (UniversiteYoklama)

A full-stack, security-hardened university attendance tracking platform built around **QR-code verification**, **classroom geolocation**, **WebAuthn/FIDO2 passkeys**, and **RFC 9449 DPoP** sender-constrained tokens. Designed to manage courses, schedules, live attendance sessions, exam sessions, excuses, absence limits, and multi-role reporting across web and mobile clients.

## Architecture & Tech Stack

### Backend (`backend/UniversiteYoklamaAPI`)
- **Framework:** ASP.NET Core (`.NET 10.0`), RESTful API with API versioning and Swagger/OpenAPI
- **Database & Persistence:** Entity Framework Core with SQL Server (`ApplicationDbContext`)
- **Authentication & Hardware-Bound Security:**
  - **FIDO2 / WebAuthn (`Fido2.AspNet`):** Passkey registration and authentication (`WebAuthnController`)
  - **DPoP (RFC 9449):** Sender-constrained token validation middleware (`DPoPValidationMiddleware`) with replay-attack protection backed by Redis (`StackExchangeRedis`) and in-memory fallback
  - **JWT & Device Binding:** JWT Bearer authentication, device fingerprint hashing, backup codes, and HMAC-signed QR payloads
  - **Protection & Observability:** `AspNetCoreRateLimit`, Serilog with PII redaction, OpenTelemetry + Prometheus exporter, Quartz scheduled jobs, and SignalR real-time updates (`AttendanceHub`)
- **Reporting:** Excel (`EPPlus`) and PDF (`QuestPDF`) report exports

### Web Frontend (`frontend/universite-yoklama-app`)
- **Stack:** React 19, TypeScript, Vite, Tailwind CSS
- **State & Forms:** TanStack React Query, React Router, React Hook Form + Zod validation
- **Security & Real-Time:** `@simplewebauthn/browser`, `jose`, `@thumbmarkjs/thumbmarkjs`, `@microsoft/signalr`, Firebase Web Push
- **Visualization & QR:** Recharts, Leaflet maps, QR generation/scanning, Excel/PDF client exports

### Mobile App (`mobile/mtu-yoklama`)
- **Stack:** React Native (`0.83`), Expo (`~55`), TypeScript, NativeWind, Zustand, TanStack React Query
- **Security & Integrity:** Custom hardware-backed DPoP module (`expo-hardware-dpop`), `react-native-passkey`, SSL public-key pinning, FreeRASP device integrity checks, Firebase App Check
- **Capabilities:** Camera QR scanning, GPS location validation, offline-aware queuing, push notifications, and 4-language i18n support

## Project Structure

```text
UniversiteYoklama/
├── backend/UniversiteYoklamaAPI/     # ASP.NET Core .NET 10 Web API
├── frontend/universite-yoklama-app/  # React + TypeScript + Vite web client
├── mobile/mtu-yoklama/               # React Native + Expo mobile app
└── UniversiteYoklama.sln             # .NET solution file
```

## Getting Started

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/) & SQL Server (plus optional Redis for distributed DPoP replay storage)
- [Node.js](https://nodejs.org/) (`>= 18.0.0`) & npm
- Expo / Android Studio / Xcode (for mobile development builds)

### 1. Backend API
```bash
cd backend/UniversiteYoklamaAPI
cp .env.example .env
# Fill in DB_CONNECTION_STRING, JWT_SECRET, DEVICE_HASH_SALT, QR_HMAC_SECRET, etc.
dotnet restore
dotnet ef database update
dotnet run
```

### 2. Web Frontend
```bash
cd frontend/universite-yoklama-app
cp .env.example .env
# Set VITE_API_BASE_URL (and optional Sentry / Firebase keys)
npm install
npm run dev
```

### 3. Mobile App
```bash
cd mobile/mtu-yoklama
cp .env.example .env.local
# Configure EXPO_PUBLIC_API_URL and native security/Firebase settings
npm install
npm start
```

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
