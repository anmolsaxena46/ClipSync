# ClipSync
 
**A real-time, cross-device clipboard and snippet manager built with the MERN stack.**
 
Paste code, links or notes once. ClipSync sorts them automatically, keeps them in your account, and lets you copy them back from any browser. An admin panel shows how the system is doing **without ever reading anyone's clips**.
 
> Academic project. Stack: MongoDB, Express.js, React, Node.js, Tailwind CSS and Socket.io (real-time sync).
 
---
 
## Table of contents
1. [What is ClipSync?](#1-what-is-clipsync)
2. [Features and current status](#2-features-and-current-status)
3. [Tech stack](#3-tech-stack)
4. [How it works](#4-how-it-works)
5. [Project structure](#5-project-structure)
6. [Before you start (prerequisites)](#6-before-you-start-prerequisites)
7. [Step-by-step setup](#7-step-by-step-setup)
8. [How to get `MONGO_URI` (MongoDB Atlas)](#8-how-to-get-mongo_uri-mongodb-atlas)
9. [How to get `JWT_SECRET`](#9-how-to-get-jwt_secret)
10. [Environment variables reference](#10-environment-variables-reference)
11. [Create an admin account](#11-create-an-admin-account)
12. [Using the app](#12-using-the-app)
13. [API reference](#13-api-reference)
14. [Database models](#14-database-models)
15. [Security and privacy design](#15-security-and-privacy-design)
16. [Testing](#16-testing)
17. [Troubleshooting](#17-troubleshooting)
18. [Roadmap](#18-roadmap)
19. [Known limitations](#19-known-limitations)
20. [Deployment overview](#20-deployment-overview)
 
---
 
## 1. What is ClipSync?
 
Your computer's clipboard remembers one thing at a time and forgets it when you restart. ClipSync fixes that:
 
- **Save** anything you paste: code, web links, plain text.
- **Sorted for you.** ClipSync decides if it is code (and which language), a link, or a note.
- **Find it later** with search, type tabs and pinning.
- **Fix it later.** Edit the title or content of a saved clip.
- **Use it anywhere.** Sign in from another browser and your clips are there. New, edited and deleted clips appear on your other open devices within a moment, without refreshing.
- **Private by design.** Admins can see counts and charts, but the admin screens never fetch clip text.
 
**Important limit:** web pages are not allowed to read your clipboard in the background. You always paste (Ctrl+V) into ClipSync yourself, and press Copy to put a clip back on your clipboard.
 
---
 
## 2. Features and current status
 
Legend: ✅ available, ⏳ planned.
 
| Area | Feature | Status |
|---|---|---|
| Accounts | Register, sign in, stay signed in after refresh, sign out | ✅ |
| Accounts | Change password; forced change after an admin reset | ✅ |
| Clips | Paste text, code or a URL and save | ✅ |
| Clips | Auto-detect type: link, code (JavaScript, Python, SQL, HTML) or note | ✅ |
| Clips | Manual type and language override | ✅ |
| Clips | Cards for code, links and notes, with language badges | ✅ |
| Clips | One-click Copy (with a fallback for older or non-HTTPS contexts) | ✅ |
| Clips | Search, type tabs with counts, "Load more" paging | ✅ |
| Clips | Pin to top, delete (custom confirmation window) | ✅ |
| Clips | Edit the title and content of a saved clip (its type and expiry stay the same) | ✅ |
| Clips | Limit of 50 clips per user and 100 KB per clip, enforced by the server | ✅ |
| Clips | Auto-purge: notes and code expire after a time you choose, for new and existing clips (MongoDB TTL) | ✅ |
| Clips | Broken preview images fall back to a styled placeholder | ✅ |
| Links | Fetch title, description and image for pasted links | ⏳ Planned |
| Sync | Instant push of new, edited, pinned and deleted clips to your other open devices (Socket.io) | ✅ |
| Sync | If the live connection drops it reconnects by itself and refetches what you missed; the page also refreshes on tab focus while offline | ✅ |
| Sync | Connected devices list in Settings (browser name, connected time, this device marked), updated live | ✅ |
| Code | Syntax highlighting inside code cards | ⏳ Planned |
| Admin | Metrics: daily active users, total pastes, storage used, type breakdown | ✅ |
| Admin | Account table, suspend or reactivate, reset password | ✅ |
| Admin | Live WebSocket count in the metrics (open connections) | ✅ |
| UI | Dark and light theme, responsive grid, toast messages, no browser pop-ups | ✅ |
 
---
 
## 3. Tech stack
 
| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 6, React Router 6, Tailwind CSS 4, Axios, lucide-react icons |
| Backend | Node.js, Express 4, Mongoose |
| Database | MongoDB (MongoDB Atlas free tier recommended) |
| Auth | JSON Web Tokens (JWT) and bcrypt password hashing |
| Validation / safety | Zod, Helmet, CORS, express-rate-limit |
| Real-time | Socket.io (server) and socket.io-client (browser) |
| Link previews (planned) | Axios and Cheerio |
 
---
 
## 4. How it works
 
```
   Browser (React app)
   - login/register, dashboard, admin panel
            |
            |  HTTPS requests to /api/...   (JWT in the Authorization header)
            |  WebSocket to /socket.io      (JWT in the connection handshake)
            v
   Express server (Node.js)
   - checks your token on every request
   - detects clip type, enforces limits
   - never exposes clip text to admin routes
   - pushes clip events to the signed-in user's own room only
            |
            |  Mongoose
            v
   MongoDB Atlas
   - users collection
   - clips collection (expired clips removed automatically)
```
 
1. You sign in. The server returns a **token** (a signed pass). The browser stores it and sends it with each request.
2. You paste something. The server checks it is not too big, decides if it is a link, code or a note, and saves it under your account.
3. The dashboard lists only **your** clips. Every query is filtered by your user id.
4. Admin pages call separate `/api/admin/...` routes. The server checks the Admin role on every call, and those routes return numbers and account details only.
5. When you sign in, the browser also opens a WebSocket. The server checks your token and account, then puts the connection in a private room that only you can be in (named from your verified user id, never from anything the browser sends). When a clip is added, edited or deleted, the server sends the event to that room, so your other open devices update immediately.
 
In development, Vite forwards `/api` and `/socket.io` (including WebSocket traffic) from the React app (port 5173) to the server (port 5000), so you do not have to configure CORS yourself.
 
---
 
## 5. Project structure
 
```
clipsync/
├── README.md                      This file
├── server/
│   ├── .env.example               Copy to .env and fill in
│   ├── scripts/createAdmin.js     Makes an admin account
│   ├── src/
│   │   ├── server.js              Starts the HTTP server and connects to MongoDB
│   │   ├── app.js                 Express setup and routes
│   │   ├── config/                env.js (validates settings), db.js
│   │   ├── models/                User.js, Clip.js
│   │   ├── routes/                auth, clips, admin
│   │   ├── controllers/           the logic behind each route
│   │   ├── middleware/            auth (token + role), validation, error handling
│   │   ├── services/detector.js   decides link / code language / note
│   │   ├── services/realtime.js   Socket.io server: handshake auth, rooms, device list
│   │   └── utils/                 token helpers, error class
│   └── tests/                     automated tests (no database needed)
└── client/
    ├── .env.example
    ├── vite.config.js             dev proxy to the server
    └── src/
        ├── main.jsx, App.jsx, index.css
        ├── api/                   Axios setup and API functions
        ├── context/               Auth, Theme, Toast, Confirm, Socket providers
        ├── components/            Header, ClipCard, ClipInput, EditClipModal, FilterBar, modals...
        ├── pages/                 AuthPage, Dashboard, AdminPanel
        └── utils/                 formatting and clipboard helpers
```
 
---
 
## 6. Before you start (prerequisites)
 
| You need | Check it | Get it |
|---|---|---|
| **Node.js 18 or newer** (20 LTS recommended) | `node -v` | https://nodejs.org (choose LTS) |
| **npm** (comes with Node) | `npm -v` | installed with Node |
| **A MongoDB database** | n/a | free cloud database on MongoDB Atlas, see [section 8](#8-how-to-get-mongo_uri-mongodb-atlas) |
| A code editor and a terminal | n/a | VS Code is a good choice |
 
You will use **two terminal windows**: one for the server, one for the web app.
 
---
 
## 7. Step-by-step setup
 
### Step 1: Get the code
Unzip the project (or clone your repository) and open a terminal inside the `clipsync` folder.
 
### Step 2: Install the server
```bash
cd server
npm install
```
 
### Step 3: Create your `.env` file
This file holds your private settings. It is ignored by Git and must never be shared.
 
- macOS / Linux / Git Bash: `cp .env.example .env`
- Windows (Command Prompt): `copy .env.example .env`
- Windows (PowerShell): `Copy-Item .env.example .env`
 
Open `server/.env` in your editor. You will fill in two values:
- `MONGO_URI`: get it from [section 8](#8-how-to-get-mongo_uri-mongodb-atlas)
- `JWT_SECRET`: get it from [section 9](#9-how-to-get-jwt_secret)
 
### Step 4: Start the server
```bash
npm run dev
```
You should see:
```
MongoDB connected: clipsync
ClipSync API listening on :5000
```
Check it in a browser: http://localhost:5000/api/health should show `{"status":"ok", ...}`.
Leave this terminal running.
 
### Step 5: Install and start the web app (second terminal)
```bash
cd client
npm install
npm run dev
```
Open **http://localhost:5173**. Register an account and you are in.
 
### Step 6 (optional): Make yourself an admin
See [section 11](#11-create-an-admin-account).
 
---
 
## 8. How to get `MONGO_URI` (MongoDB Atlas)
 
`MONGO_URI` is the address and login for your database. MongoDB Atlas hosts a free database for you, and no credit card is needed for the free tier. Atlas's screens change occasionally, so if a button has moved, look for the same words.
 
1. **Create an account** at https://www.mongodb.com/cloud/atlas and sign in.
2. **Create a free deployment.** Choose the **Free** option (also called M0), pick a cloud provider and a region close to you, and create it. It takes a minute or two.
3. **Create a database user.** This is a username and password for your *application* (it is different from your Atlas login). Use **Database Access** (or the prompt shown when you click **Connect**), enter a username, enter a password or click *Autogenerate Secure Password*, and create the user. **Write the password down.**
4. **Allow your computer to connect.** Open **Network Access** and add your IP address (there is a button for "Add Current IP Address"). For quick local testing you can allow access from anywhere (`0.0.0.0/0`), but do not leave that on for a real deployment.
5. **Open the connection dialog.** Go to your deployment and click **Connect**.
6. Choose **Drivers**, then select **Node.js**.
7. **Copy the connection string.** It looks like this:
```
mongodb+srv://myUser:<db_password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
```
8. **Fix three things** before pasting it into `server/.env`:
   - Replace `<db_password>` with your real password (no angle brackets).
   - Add the database name `clipsync` after the `.net/` part, so it reads `.../clipsync?retryWrites=...`. If you skip this, MongoDB uses a database called `test`.
   - If your password contains special characters such as `@ : / ? # % &`, convert it first:
```bash
node -e "console.log(encodeURIComponent('your-password-here'))"
```
   and paste the output instead. (The easiest fix is to use a password with only letters and numbers.)
9. Your final line looks like:
```
MONGO_URI=mongodb+srv://myUser:MyPassw0rd@cluster0.abcde.mongodb.net/clipsync?retryWrites=true&w=majority
```
   Put it on **one line, with no spaces and no quotes**.
 
**Using MongoDB installed on your own computer instead?** Install MongoDB Community Server, start it, and use:
```
MONGO_URI=mongodb://127.0.0.1:27017/clipsync
```
 
---
 
## 9. How to get `JWT_SECRET`
 
`JWT_SECRET` is a long random password that only your server knows. The server uses it to sign login tokens, so it can tell real tokens from forged ones. **You make it yourself; nobody gives it to you.**
 
**Generate one (works on Windows, macOS and Linux, since you already have Node):**
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
It prints a 96-character string such as `9f2c...e41a`. Copy it into `server/.env`:
```
JWT_SECRET=9f2c...e41a
```
 
Alternative on macOS/Linux/Git Bash: `openssl rand -hex 48`
 
Rules:
- It must be **at least 32 characters**. The server refuses to start otherwise.
- Never commit it to Git, post it online, or put it in the React app.
- Use a **different** secret for your live deployment than for local testing.
- If you change it, everyone is signed out (old tokens stop working). That is expected.
 
---
 
## 10. Environment variables reference
 
### `server/.env`
| Variable | Required | Default | What it does |
|---|---|---|---|
| `MONGO_URI` | Yes | none | Database connection string ([section 8](#8-how-to-get-mongo_uri-mongodb-atlas)) |
| `JWT_SECRET` | Yes | none | Signing key, 32+ characters ([section 9](#9-how-to-get-jwt_secret)) |
| `PORT` | No | `5000` | Port the API listens on |
| `NODE_ENV` | No | `development` | `development`, `test` or `production` |
| `JWT_EXPIRES_IN` | No | `7d` | How long a login lasts (for example `1d`, `12h`) |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | The website address allowed to call the API (CORS). Set to your real site address when deployed |
| `CLIP_QUOTA` | No | `50` | Maximum clips per user |
| `MAX_CLIP_BYTES` | No | `102400` | Maximum size of one clip (100 KB) |
 
### `client/.env` (optional)
| Variable | Default | What it does |
|---|---|---|
| `VITE_API_URL` | empty (uses the dev proxy to `/api`) | Full API address for production, for example `https://your-api.example.com/api` |
 
---
 
## 11. Create an admin account
 
Nobody can make themselves an admin through the website. Register a normal account first, then promote it with a script. Run this inside `server/`:
 
- macOS / Linux / Git Bash:
```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-password' npm run seed:admin
```
- Windows PowerShell:
```powershell
$env:ADMIN_EMAIL="you@example.com"; $env:ADMIN_PASSWORD="a-long-password"; npm run seed:admin
```
- Windows Command Prompt:
```cmd
set ADMIN_EMAIL=you@example.com
set ADMIN_PASSWORD=a-long-password
npm run seed:admin
```
 
If the email already exists, that account is upgraded to Admin. Otherwise a new admin is created. Sign in again and an **Admin Panel** button appears in the header.
 
### Change the admin email or password later
`seed:admin` does **not** change the password of an account that already exists. To change an existing admin's email and/or password, use `admin:update` (run inside `server/`). Set `ADMIN_EMAIL` to the **current** admin email and provide `NEW_EMAIL` and/or `NEW_PASSWORD` (8+ characters):
 
- Windows PowerShell:
```powershell
$env:ADMIN_EMAIL = 'old@example.com'
$env:NEW_EMAIL = 'new@example.com'
$env:NEW_PASSWORD = 'a-new-long-password'
npm run admin:update
```
- macOS / Linux / Git Bash:
```bash
ADMIN_EMAIL=old@example.com NEW_EMAIL=new@example.com NEW_PASSWORD='a-new-long-password' npm run admin:update
```
 
If you only need a new password and still know the current one, use **Settings > Change password** in the app instead. Sign out and back in after changing credentials.
 
---
 
## 12. Using the app
 
### For users
- **Save a clip:** paste into the big box, optionally add a title, press **Save Snippet**. Leave the type on *Auto-detect*, or choose Code, Web Link or Text Note yourself.
- **Copy:** press **Copy** on any card. For links it copies the address.
- **Find:** use the search box in the header and the tabs (All, Code, Links, Notes). Counts on the tabs are for your whole library.
- **Pin:** click the pin icon to keep a card at the top.
- **Edit:** click the pencil icon, change the title and/or content, and press **Save changes**. The clip keeps its type and its expiry time. A link must remain a valid web address.
- **Delete:** click the trash icon and confirm.
- **Several devices:** sign in on another browser or device and keep both open. A clip you save, edit, pin or delete on one shows up on the other within a moment. If the connection drops you will see "Live sync paused. Reconnecting…"; it recovers on its own and refreshes your list.
- **Settings** (profile circle, top right): choose when notes and code snippets should expire, and change your password. A new choice applies to your existing clips of that type as well as future ones, counted from the moment you save, and you are asked to confirm first. Links never expire. The Settings window also lists your connected devices (browser and system, how long ago each connected, and which one you are using now). Two tabs of the same browser count as one device. The profile menu shows your quota (for example 12 / 50 clips).
- **Theme:** the sun/moon button switches light and dark.
 
### For admins
- **Admin Panel** shows daily active users (last 24 hours), total pastes, storage used by clip content, the code/link/note split, and the number of open live connections (one per open tab).
- **Account Management** lists accounts with paste counts. You can **Suspend** (blocks sign-in and signs them out straight away, including their open live connections), **Reactivate**, or **Reset Pass**.
- **Reset Pass** creates a temporary password shown **once**. Give it to the user privately. They must set a new password the next time they sign in.
- Admin accounts cannot be suspended or reset from this screen, and you cannot act on your own account (this prevents lock-outs).
 
---
 
## 13. API reference
 
Base path `/api`. Send `Authorization: Bearer <token>` on every route except register, login and health. Errors look like `{ "error": "message", "code": "OPTIONAL_CODE", "details": [...] }`.
 
### Auth
| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `name`, `email`, `password` (8+ chars) | Always creates a Student. Returns `{ token, user }` |
| POST | `/auth/login` | `email`, `password` | Returns `{ token, user }`. Rate limited |
| GET | `/auth/me` | none | Returns `{ user }` |
| POST | `/auth/change-password` | `currentPassword`, `newPassword` | Clears a forced-reset flag |
| PATCH | `/auth/me/preferences` | `notesDays`, `codeDays` (number or `null`) | Auto-purge for **new and existing** clips of that type. Changed to N days: existing clips expire N days from now. Changed to `null`: their expiry is removed. Re-saving an unchanged value only gives an expiry to clips that have none. Returns `{ user, updated: { notes, code } }` (number of existing clips changed) |
 
### Clips (your own only)
| Method | Path | Body / query | Notes |
|---|---|---|---|
| GET | `/clips` | `type`, `q`, `page`, `limit` (max 100) | Pinned first, then newest. Returns `{ clips, page, limit, total }` |
| GET | `/clips/stats` | none | `{ total, code, link, note, quota }` |
| POST | `/clips` | `content` (required), `title`, `contentType`, `language` | Auto-detects when `contentType` is omitted. Returns `201 { clip }` |
| PATCH | `/clips/:id` | `title`, `content` and/or `isPinned` (at least one) | Never changes the type or expiry. New `content` is re-checked for the clip's existing type (a link must stay a valid http(s) URL, size is recomputed). Returns `{ clip }` |
| DELETE | `/clips/:id` | none | |
 
Error codes worth knowing: `QUOTA_EXCEEDED` (403), `INVALID_URL` (400), `BAD_CREDENTIALS`, `EMAIL_TAKEN` (409), `SUSPENDED` (403).
 
### Admin (Admin role required)
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/metrics` | `dau`, `totalUsers`, `totalClips`, `types`, `storageBytes`, `openSockets` |
| GET | `/admin/users` | Account details and clip counts. **Never includes clip content** |
| PATCH | `/admin/users/:id/status` | Body `{ "status": "Active" \| "Suspended" }` |
| POST | `/admin/users/:id/reset-password` | Returns `{ temporaryPassword }` once |
 
### Health
`GET /api/health` returns `{ "status": "ok" }`.

### Real-time (Socket.io)
Connect to the server's origin (path `/socket.io`) with `auth: { token, deviceId, label }`. `token` is the same JWT used for the REST API. `deviceId` (8-64 letters, digits, `-` or `_`) and `label` (up to 60 characters) are optional and only used for the device list. The handshake is rejected, with `error.data.code`, when the token is missing or invalid or the account no longer exists (`UNAUTHORIZED`), or the account is suspended (`SUSPENDED`).

The server puts every accepted connection in the room `user:<your verified id>`. Clients cannot join rooms or send events; they only listen. Events go to **all of your own devices** (including the one that made the change; the app ignores clips it already shows):

| Event | Payload | Sent when |
|---|---|---|
| `clip-added` | `{ clip }` | A clip is created |
| `clip-updated` | `{ clip }` | A clip is edited, pinned or unpinned |
| `clip-deleted` | `{ id }` | A clip is deleted |
| `clips-changed` | `{}` | An auto-purge change updated the expiry of existing clips (refetch) |
| `devices` | `{ devices: [{ deviceId, label, connectedAt, tabs }] }` | A device of yours connects or disconnects (also right after you connect) |

`clip` is the same JSON the REST API returns. A connection is closed when you sign out, when an admin suspends the account, and when the token expires.
 
Example:
```bash
curl -X POST http://localhost:5000/api/clips \
  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"content":"SELECT * FROM users WHERE id = 1;"}'
```
 
---
 
## 14. Database models
 
**User**: `name`, `email` (unique), `password` (bcrypt hash, never returned), `role` (`Student` or `Admin`), `status` (`Active` or `Suspended`), `lastActiveAt`, `passwordResetRequired`, `autoPurgePrefs { notesDays, codeDays }`, `createdAt`, `updatedAt`.
 
**Clip**: `userId`, `title`, `contentType` (`code`, `link`, `note`), `language`, `content`, `contentSize` (bytes), `url`, `domain`, `description`, `image`, `isPinned`, `expiresAt`, timestamps.
Indexes: `{ userId, createdAt }` for fast listing and a **TTL index** on `expiresAt` so MongoDB deletes expired clips automatically (it checks about once a minute). `expiresAt` is set when a note or code clip is created (if you chose an expiry), and is updated for your existing clips when you change that choice in Settings. Editing a clip does not change it.
 
---
 
## 15. Security and privacy design
 
What is in place:
- Passwords are hashed with bcrypt; they are never stored or returned in plain text.
- Every clip query is restricted to the signed-in user's id.
- Role and suspension are checked **on the server for every request**, not just hidden in the interface.
- Inputs are validated with Zod; request size is limited; login endpoints are rate limited; Helmet adds safe HTTP headers.
- The server will not start with a weak `JWT_SECRET`.
- Live connections are authenticated in the handshake (token checked, account loaded, suspended users refused). Each user's events go to a room built from the verified id only, so one user can never receive another user's clips. Connections end on logout, suspension and token expiry.
- Admin endpoints select counts and account metadata only.
 
An honest note on "privacy": clips are stored as plain text in the database, and admin screens simply never request them. That is **admin-blind by design**, not end-to-end encryption. Someone with direct database access could still read clips. True zero-knowledge (client-side encryption) is a possible future extension.
 
**Do not paste passwords, API keys or other highly sensitive secrets into any clipboard manager you do not fully control.**
 
---
 
## 16. Testing
 
**Automated (no database needed), run from `server/`:**
```bash
npm test
```
33 tests cover the type detector, validation (including the clip edit rules), the "no token / bad token / not admin" guards, and the real-time layer (connections without a token are rejected, suspended users are refused, a user never receives another user's events, the device list, and the clips controller emitting to the right room). They use a throwaway local server and an in-memory stand-in for the database, so they never touch MongoDB Atlas. Install first with `npm install`; a run takes about 10 seconds and ends with `# fail 0`.
 
**Manual end-to-end:** after the app runs, follow the 19-step checklist in [`client/README.md`](./client/README.md). It exercises registration, clip creation, search, pinning, deleting, settings (including auto-purge on existing clips), admin features, suspension, editing a clip, and live sync between two browser windows.
 
Run the manual checklist after any significant change; it is the quickest way to confirm that the database, API and interface work together.
 
---
 
## 17. Troubleshooting
 
| Symptom | Likely cause and fix |
|---|---|
| `querySrv EBADNAME _mongodb._tcp.<cluster>...` or the server says `MONGO_URI still contains placeholders` | `.env` still has the example text (`<user>`, `<password>`, `<cluster>`). Delete that whole line and paste your real Atlas connection string ([section 8](#8-how-to-get-mongo_uri-mongodb-atlas)). Same for `JWT_SECRET` if it still says `replace_with...` |
| Server prints `Invalid environment configuration` | A required value is missing or `JWT_SECRET` is under 32 characters. Check `server/.env` |
| `Startup failed: bad auth` or `Authentication failed` | Wrong database username or password in `MONGO_URI`. Recreate the user or fix the password; URL-encode special characters |
| `Startup failed: ... ECONNREFUSED` / `querySrv ENOTFOUND` / timeout | Your IP is not on the Atlas **Network Access** list, you are offline, or the host in the URI is mistyped. Add your current IP |
| Data appears in a database called `test` | The URI has no `/clipsync` database name. Add it ([section 8](#8-how-to-get-mongo_uri-mongodb-atlas) step 8) |
| `EADDRINUSE: port 5000` | Another program uses port 5000. Stop it, or set `PORT=5001` and change the proxy target in `client/vite.config.js` |
| Browser shows "Cannot reach the server" | The server is not running, or it crashed. Look at the server terminal |
| CORS error in the browser console | `CLIENT_ORIGIN` does not match the address of the web app exactly (including port). In development use the Vite proxy and the default `http://localhost:5173` |
| Signed out immediately after login | Token invalid: `JWT_SECRET` changed, the system clock is wrong, or the account is suspended |
| "Too many attempts" on login | Login rate limit (30 per 15 minutes). Wait and retry |
| "Clip limit reached (50)" | Quota. Delete a clip, or raise `CLIP_QUOTA` |
| Copy button says "Copy failed" | Browser blocked clipboard access. Use `localhost` or HTTPS, or select the text manually |
| `npm install` fails in `client` with a missing `rollup` package (404) | A registry hiccup. The project pins a working version in `client/package.json` (`overrides`); try `npm cache clean --force` then `npm install` again |
| Admin Panel button missing | Your account is not an Admin ([section 11](#11-create-an-admin-account)). Sign out and in again after promoting |
| Link cards show "Preview unavailable" | Expected for now. Link previews are a planned feature |
| `Cannot find module 'socket.io'` when starting the server, or `Failed to resolve import "socket.io-client"` in the browser | The new packages are not installed yet. Run `npm install` in `server/` and in `client/`, then restart both |
| "Live sync paused. Reconnecting…" never goes away | The server is not running or not reachable. Check the server terminal. In development restart `npm run dev` in `client/` as well, so the `/socket.io` proxy is active |
| A clip saved in one window does not appear in the other | Both windows must be signed in as the same account and show no "Reconnecting" notice. A search text filters the list (clear it). Two tabs of one browser work too; use a private window to simulate a second device |
| Connected devices shows only this browser | The other device is not connected right now, or it signed out. Open ClipSync there and the list updates by itself |
| Notes or code disappeared after changing Settings | Auto-purge now applies to existing clips too. They are deleted once the chosen time has passed, counted from when you saved. Set the type back to "Keep forever" before they expire to stop it |
| Editing a link says the content is not a valid URL | A link clip must stay a valid http(s) address. To turn it into text, save a new note and delete the link |
 
---
 
## 18. Roadmap
 
**Available now:** accounts and sessions, clip creation with auto-detection, editing, search, filters, pinning, auto-purge (new and existing clips), quotas, real-time sync across devices with a live device list, light/dark theme, admin dashboard with account management and a live connection count.
 
**Planned next:**
1. **Link previews** (title, description, image) with protection against server-side request forgery (SSRF).
2. **Syntax highlighting** in code cards, and an accessibility pass.
3. **Automated integration tests** (with a test database), demo seed data and a documented production deployment.
4. **Hardening:** revoke existing login tokens when an admin resets a password.
 
---
 
## 19. Known limitations
 
- Clips removed by auto-purge disappear from other open devices only on their next refresh, because MongoDB deletes them silently (the app refreshes on reconnect and, while offline, when the tab regains focus).
- Real-time connections are tracked in the server's memory, so run a single server instance. Several instances would need a shared adapter (for example Redis), which is not included.
- If you edit the same clip on two devices at once, the last save wins.
- Link previews and syntax highlighting are not built yet.
- Resetting a user's password does not immediately invalidate login tokens they already hold (planned fix: token versioning).
- The device list only shows browsers that are open and connected right now; it is not a history of past sign-ins, and the device id is not a security feature.
- Search is a simple substring match, which is fine at the default limit of 50 clips per user.
- Editing cannot change a clip's type (for example note to code) and does not extend its expiry time.
- Pinned clips are not exempt from auto-purge.
- Tokens are stored in the browser's local storage, which is simple but exposed if the site ever has a cross-site scripting bug. The app avoids rendering raw HTML to reduce that risk.
 
---
 
## 20. Deployment overview
 
*Not yet tested; treat as a guide.*
 
1. **Database:** keep MongoDB Atlas. Create a separate database user for production and restrict Network Access to your host's IPs if possible.
2. **Server:** deploy `server/` to a Node host (for example Render or Railway). Set `NODE_ENV=production`, `MONGO_URI`, a **new** `JWT_SECRET`, and `CLIENT_ORIGIN=https://your-frontend-address`. Start command: `npm start`.
3. **Client:** deploy `client/` to a static host (for example Vercel or Netlify). Build command `npm run build`, output folder `dist`. Set `VITE_API_URL=https://your-api-address/api`.
4. **Admin:** run the `seed:admin` script against the production database once.
5. Real-time sync uses WebSockets, so the server host must support them (Render and Railway do; serverless platforms such as Vercel Functions do not). Run one server instance. The browser connects to the origin of `VITE_API_URL`, and `CLIENT_ORIGIN` must match your site address exactly.
 
---
 
*Built as an academic project. Open source for learning purposes.*
