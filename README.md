# Chatter - Real-Time Chat (Web + Android)

Full-stack real-time chat application built with **Node.js, Express, Socket.io, MongoDB, React (Create React App)** and an optional **React Native CLI (Android)** app.

Users can register/login or continue as a guest, create/join chat rooms, start 1-to-1 direct messages, send messages in real time, see online users per room, see typing indicators, and load persisted chat history from MongoDB.

## Live Deployment

| Component | URL |
| --- | --- |
| Web app (Vercel) | https://chatter-web-three.vercel.app |
| Backend API + Socket.io (Render) | https://chatter-api-v4vr.onrender.com |
| Health check | https://chatter-api-v4vr.onrender.com/api/health |
| Android APK | [`apk/ChatMobile-release.apk`](apk/ChatMobile-release.apk) (pre-configured to use the Render backend) |

Render free instances spin down after inactivity, so the first request may take ~30-50 seconds to wake up. The deployed backend uses the same MongoDB Atlas cluster (`chat_app` database) and allows the Vercel origin plus `http://localhost:3000` via `CLIENT_URL`.

## Repository Layout

```
3wtask2/
  backend/                  Express + Socket.io + MongoDB API
    src/
      models/               User, Room, Message (Mongoose)
      routes/               auth, rooms, users
      sockets/              Socket.io event handlers + presence tracking
      middleware/           JWT auth
      app.js, server.js
    tests/smoke.test.js     End-to-end API + socket tests
  frontend/                 React (Create React App) web client
    src/components/         AuthPage, ChatApp, ChatRoom, MessageList,
                            MessageInput, OnlineUsersList, TypingIndicator, Sidebar
  mobile/                   React Native CLI Android app (TypeScript)
    src/screens/            AuthScreen, RoomsScreen, ChatScreen
  apk/                      Prebuilt Android release APK
  README.md
```

## Features

- **Authentication**: username/password register & login (bcrypt + JWT), plus guest mode.
- **Guest expiry**: guest accounts inactive for 10 minutes are automatically deleted, removed from rooms, and disconnected from live sessions.
- **Real-time chat**: instant messaging via Socket.io scoped to rooms.
- **Chat rooms**: create and join multiple independent group rooms.
- **Direct messages**: 1-to-1 rooms, deduplicated per user pair.
- **Online users**: per-room presence list with multi-tab/duplicate-socket handling; the People tab lists only currently connected users.
- **Typing indicator**: "User is typing..." with automatic timeout.
- **Chat history**: messages persisted in MongoDB and loaded on room join.
- **Validation**: empty/whitespace messages rejected on client and server.
- **Responsive web UI**: WhatsApp-style dark theme using plain CSS (no Tailwind, no Next.js).
- **Android app**: React Native CLI (not Expo) with auth, rooms, DMs, realtime chat, online users, typing and history.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js, Express 4, Socket.io 4, Mongoose 8, JWT, bcryptjs |
| Database | MongoDB Atlas |
| Web | React 19 (Create React App 5), socket.io-client, plain CSS |
| Mobile | React Native CLI 0.89.1 (Android), TypeScript, socket.io-client, AsyncStorage |

## Setup

### 1. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
# Edit .env with your MongoDB Atlas URI and a strong JWT_SECRET
npm run dev        # or: npm start
```

The API and Socket.io server run on `http://localhost:5000` by default.

`.env` variables:

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port (default `5000`) |
| `MONGODB_URI` | MongoDB Atlas connection string (includes database name, e.g. `/chat_app`) |
| `JWT_SECRET` | Secret used to sign JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `CLIENT_URL` | Comma-separated allowed CORS origins (default `http://localhost:3000`) |
| `GUEST_INACTIVITY_MINUTES` | Minutes of inactivity before a guest is deleted (default `10`) |
| `GUEST_CLEANUP_INTERVAL_SECONDS` | How often the guest cleanup job runs (default `60`) |

> **SRV DNS note**: If Node fails with `querySrv ECONNREFUSED`, use the standard `mongodb://host1,host2,host3/...` connection string from Atlas (Connect > Drivers) instead of `mongodb+srv://`.

### 2. Web Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env
# REACT_APP_API_URL=http://localhost:5000
npm start          # http://localhost:3000
```

Production build and tests:

```powershell
npm run build
npm test -- --watchAll=false
```

### 3. Android App (React Native CLI)

Prerequisites: JDK 17 and Android SDK (`platform-tools`, `platforms;android-37.0`, `build-tools;37.0.0`, `ndk;28.2.13676358`, `cmake;3.22.1`).

```powershell
cd mobile
npm install
# Start Metro + install on a running emulator/device:
npm run android
```

Backend URL configuration:

- Default in the app: `https://chatter-api-v4vr.onrender.com` (deployed Render backend).
- Local development: open **Server settings** on the login screen and enter `http://10.0.2.2:5000` (Android emulator) or `http://<your-computer-LAN-IP>:5000` (physical device).

Build APKs:

```powershell
$env:JAVA_HOME = "C:\path\to\jdk-17"
$env:ANDROID_HOME = "C:\path\to\android-sdk"
cd mobile\android
.\gradlew.bat assembleDebug     # debug APK (needs Metro)
.\gradlew.bat assembleRelease   # standalone APK with bundled JS
```

A standalone release APK (signed with the template debug keystore, suitable for evaluation/testing) is committed at:

```
apk/ChatMobile-release.apk
```

Package: `com.chatmobile`, version `1.0`, minSdk `24`, targetSdk `37`.

> For Play Store distribution, generate your own release keystore and update `mobile/android/app/build.gradle`. Also set `CLIENT_URL` on the backend to include your LAN IP if connecting from a device.

## API Reference

Base URL: `http://localhost:5000`. Authenticated routes expect `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint | Body | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | `{ username, password }` | Create account, returns `{ token, user }` |
| POST | `/api/auth/login` | `{ username, password }` | Login, returns `{ token, user }` |
| POST | `/api/auth/guest` | `{ username }` | Create guest account, returns `{ token, user }` |
| GET | `/api/auth/me` | - | Current user |

### Users & Rooms

| Method | Endpoint | Body | Description |
| --- | --- | --- | --- |
| GET | `/api/users` | - | List other users (for starting DMs) |
| GET | `/api/rooms` | - | Group rooms + DMs the user belongs to |
| POST | `/api/rooms` | `{ name }` | Create a group room |
| POST | `/api/rooms/dm` | `{ userId }` | Create or fetch a 1-to-1 room |
| POST | `/api/rooms/:id/join` | - | Join a group room / verify DM access |
| GET | `/api/rooms/:id/messages?limit=50` | - | Last messages (ascending) with sender info |
| GET | `/api/health` | - | Health check |

### Socket.io Events

Connect with `io(API_URL, { auth: { token } })`.

Client -> Server:

| Event | Payload | Ack |
| --- | --- | --- |
| `joinRoom` | `{ roomId }` | `{ ok, room?, error? }` |
| `leaveRoom` | `{ roomId }` | `{ ok, error? }` |
| `chatMessage` | `{ roomId, text }` | `{ ok, message?, error? }` |
| `typing` | `{ roomId, isTyping }` | - |

Server -> Client:

| Event | Payload |
| --- | --- |
| `roomHistory` | `{ roomId, messages }` |
| `chatMessage` | `{ roomId, message }` |
| `onlineUsers` | `{ roomId, users: [{ id, username }] }` |
| `typing` | `{ roomId, user: { id, username }, isTyping }` |

A socket is active in one room at a time; joining a new room automatically leaves the previous room.

## Data Models

- **User**: `username` (unique), `passwordHash` (hidden, registered users), `isGuest`, `lastActiveAt`.
- **Room**: `name`, `type` (`group` | `dm`), `members`, `createdBy`, `dmKey` (unique sparse key for DMs).
- **Message**: `room`, `sender`, `text` (max 2000 chars), timestamps, indexed by `{ room, createdAt }`.

## Tests

```powershell
cd backend
npm test
```

The backend smoke suite runs against a separate `chat_app_test` database on the configured Atlas cluster (dropped after the run) and covers auth validation, rooms/DMs, realtime messaging, typing, online presence, room switching, history persistence, and guest inactivity cleanup.

## Deployment

Current production setup:

- **Backend (Render)**: Web Service `chatter-api` (free plan, Singapore), root directory `backend`, build `npm install`, start `npm start`, health check `/api/health`. Env vars: `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`.
  Dashboard: https://dashboard.render.com/web/srv-dcppsk3tqb8s73bjsa7g
- **Frontend (Vercel)**: project `chatter-web` (Create React App preset), root directory `frontend`, build env `REACT_APP_API_URL=https://chatter-api-v4vr.onrender.com`.
  Dashboard: https://vercel.com/dharshansps-projects/chatter-web
- **MongoDB Atlas**: Network Access allows `0.0.0.0/0` so Render can connect.
- **Android APK**: rebuilt after deployment with `DEFAULT_API_URL` set to the Render URL (`mobile/src/config.ts`) and committed at `apk/ChatMobile-release.apk`.

To redeploy after pushing to `main`: Render auto-deploys backend commits; the Vercel GitHub integration uses root directory `frontend` and auto-deploys the web app. Manual web deploy: `cd frontend && npx vercel --prod`.

## Notes

- No Next.js and no Tailwind CSS are used.
- `backend/.env` and `frontend/.env` are gitignored; secrets are not committed.
- The Atlas URI in local `.env` uses the standard multi-host `mongodb://` format because Node's SRV resolver failed on the dev machine; `mongodb+srv://` works in environments with normal DNS.
