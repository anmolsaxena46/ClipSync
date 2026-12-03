# ClipSync: Project State File (Single Source of Truth)

> **Purpose:** One consistent file that carries the whole project between AI chats (and for rebuilding from scratch later). Attach it at the start of every ClipSync chat. Update it at the end of every chat.
> **Last updated:** 2026-12-02 | **Version:** v0.3 | **Updated in chat:** #2 (Server foundation, then full React client + admin API)

---

## 0. How to use this file (READ FIRST, human or AI)

**For the AI assistant:**
1. Read Section 1 (Snapshot) and Section 8 (Roadmap) first. Read other sections only if the task needs them.
2. Do not re-derive decisions already in Section 10 (Decision Log). If you disagree, say so and propose a change; don't silently deviate.
3. At the end of the chat, output **only the changed sections** (or a full updated file if asked), bump the version, and add a row to Section 12 (Chat Log).

**For the student:**
- One chat per milestone or feature (see Section 8). Start with: *"Here is CLIPSYNC_PROJECT_STATE.md. Today's task: [Phase X.Y]. Only the files I attach are relevant."*
- Attach only the code files that the task touches, not the whole repo.
- End with: *"Update CLIPSYNC_PROJECT_STATE.md for what we did: status, decisions, next steps."* Save the new version and replace the old one.
- Keep this file under about 400 lines. Move old detail into Section 12 one-liners; don't let it grow bulky.

---

## 1. Snapshot (keep this section short and current)

| Item | Status |
|---|---|
| Overall | Full MERN codebase exists: Express/Mongoose API (auth, clips, admin) + React/Vite/Tailwind client (login, dashboard, admin panel, settings). **Server: 17 DB-less tests pass; client: production build passes. Nothing has been run end to end against a real MongoDB or in a browser yet.** |
| Current phase | Phases 0-3 and 6 written; Phase 4 (Socket.io) and 5 (scraper) not started |
| Last completed | Client (`/client`): routing and guards, auth pages, dashboard (create, search, filter, pin, delete, copy, load more), admin panel (real metrics, user suspend/reset), settings (auto-purge, change password), toasts and confirm modals (no alert/confirm), light/dark theme |
| In progress | Nothing |
| Next action | **Chat #3:** run server + client together against MongoDB Atlas, follow the test script in `client/README.md`, fix every bug found |
| Blockers | Student must supply a MongoDB Atlas URI and run the stack once |
| Assumed defaults (confirm or change) | JS not TS (D1); JWT as Bearer token in localStorage (D3) |

---|---|
| Overall | Backend Phases 1-2 built and unit-tested (16 tests pass, no DB needed); **not yet smoke-tested against a real MongoDB**; frontend still the mock prototype |
| Current phase | Phase 2 complete -> next is Phase 0.3 + 3 (client split + API integration) |
| Last completed | `/server`: env validation, User/Clip models, JWT auth, clips CRUD, server-side type/language detection, quota, auto-purge expiry, error handling, rate limiting, seed-admin script |
| In progress | Nothing |
| Next action | **Chat #3:** run server against Atlas (smoke test in `server/README.md`), then scaffold `/client` (Vite) and split the prototype into components |
| Blockers | Student must supply a MongoDB Atlas URI and run the smoke test; any bugs found go to the top of chat #3 |
| Assumed defaults (confirm or change) | JS not TS (D1); JWT as Bearer token in localStorage (D3) |

---|---|
| Overall | Planning done; UI prototype exists (mock data only); backend not started |
| Current phase | Phase 0, Setup (not yet started) |
| Last completed | Prototype UI (single file) and documentation draft; audit of both completed in chat #1 |
| In progress | Nothing |
| Next action | Phase 0: create monorepo, split prototype into components, decide JS vs TS |
| Blockers | None known |
| Open decisions | JS vs TS; JWT storage (cookie vs localStorage); hosting targets (see Section 11) |

---

## 2. Objective

Build **ClipSync**, a real-time, cross-device clipboard and snippet manager. Users paste code, links, or notes; the system auto-categorizes them, enriches links with Open Graph metadata, highlights code, and syncs instantly to all of the user's open sessions. A privacy-first admin panel shows aggregate stats without exposing user content.

**Academic goals:** demonstrate full-stack MERN, real-time communication (WebSockets), authentication and role-based access, aggregation pipelines, TTL indexes, and secure-design thinking (privacy, SSRF, socket auth).

**Why it's different from an OS clipboard:** persistent history, categorization, link previews, multi-device sync, search.

---

## 3. Scope

### In scope (MVP)
- Register/login (JWT, bcrypt), roles: Student, Admin
- Clip CRUD: code, link, note; auto-detection; copy button; pin
- Link metadata scraping (og:title, og:description, og:image) with image fallback
- Real-time sync per user via Socket.io rooms
- Search and filter by type
- Dark/light theme; responsive 3-column grid
- Settings modal: connected devices, auto-purge preference (TTL)
- Admin panel: aggregate metrics, content-type breakdown, user management (suspend, reset password), **no raw content access**
- Per-user quota (prototype assumes 50 clips)

### Out of scope (explicitly)
- Silent background OS clipboard listening (browsers forbid it; user must paste or click)
- Native mobile or desktop apps, browser extension (future work)
- End-to-end encryption (see Decision D4)
- Team/shared clips, billing

### Stretch goals
- Browser extension or PWA for quicker capture
- Client-side encryption option
- Tags/folders, snippet sharing by expiring link
- Export (JSON/Markdown)

---

## 4. Tech stack

| Layer | Choice |
|---|---|
| Frontend | React (Vite), Tailwind CSS, lucide-react, socket.io-client, axios |
| Backend | Node 18+, Express, Mongoose |
| Database | MongoDB Atlas (free tier) |
| Realtime | Socket.io (rooms per userId) |
| Auth | JWT + bcryptjs |
| Scraping | axios + cheerio (server-side only) |
| Suggested additions | helmet, express-rate-limit, zod (or joi) validation, morgan, highlight.js or Prism for syntax highlighting, vitest/jest + supertest |

Architecture: React client <-> (REST + WebSocket) <-> Express/Socket.io server <-> Mongoose <-> MongoDB Atlas.

---

## 5. Data model (current design + required changes)

**User:** name, email (unique), password (hash), role (`Student` | `Admin`), status (`Active` | `Suspended`), joinedDate, timestamps.
- **To add:** `lastActiveAt` (needed for DAU metric), `passwordResetRequired` (bool), `autoPurgePrefs` (for TTL settings).
- **To reconsider:** `activeDevicesCount` as a stored number goes stale. Prefer a `Device` / `Session` collection (deviceId, userAgent, lastSeenAt) or compute live from sockets.

**Clip:** userId (ref), title, contentType (`code` | `link` | `note`), language, content, url, domain, description, image, isPinned, expiresAt (TTL index, `expireAfterSeconds: 0`), timestamps.
- **To add:** compound index `{ userId: 1, createdAt: -1 }`; text index on title/content for search; `contentSize` (for storage metrics); server-enforced max content length (e.g. 100 KB).

---

## 6. API and socket spec

| Method | Endpoint | Auth | Status |
|---|---|---|---|
| POST | /api/auth/register | No | Planned |
| POST | /api/auth/login | No | Planned |
| GET | /api/clips | JWT | Planned (add pagination and search params) |
| POST | /api/clips | JWT | Planned (server-side type detection and scrape) |
| PATCH | /api/clips/:id | JWT | **Missing from original doc** (pin, edit title) |
| DELETE | /api/clips/:id | JWT | Planned |
| POST | /api/clips/scrape | JWT | Planned (must be SSRF-safe) |
| GET | /api/admin/metrics | Admin | Planned |
| GET | /api/admin/users | Admin | **Missing from original doc** (counts only, no content) |
| PATCH | /api/admin/users/:id/suspend | Admin | **Missing from original doc** |
| POST | /api/admin/users/:id/reset-password | Admin | **Missing from original doc** |

**Socket events:** `connection`, `join-room`, `clip-added`, `clip-deleted`.
- **Change required:** do not trust a client-sent `userId` in `join-room`. Verify the JWT in the socket handshake (`io.use(...)`) and join the room from the verified token. Otherwise any user can subscribe to another user's clips.
- **To add:** `clip-updated` (pin/edit), device presence events.

---

## 7. Feature matrix

Status key: **Built** = code written and compiles/unit-tested; **Verified** = proven end to end against a real DB/browser (none yet); n/a = client-only.

| # | Feature | Server | Client |
|---|---|---|---|
| F1 | Paste input (title, type, language) | Built (POST /api/clips) | Built (`ClipInput`) |
| F2 | Auto-detect code/link/note | Built + unit-tested (`services/detector.js`) | Built (default "Auto-detect", manual hint optional) |
| F3 | Clip cards (code, link, note) with language badge | n/a | Built (`ClipCard`) |
| F4 | Copy button with clipboard fallback | n/a | Built (`utils/clipboard.js`) |
| F5 | Link image onError fallback | n/a | Built (gradient placeholder) |
| F6 | Link metadata scraping (og tags) | **Not started** (Phase 5); `image`/`description` stay empty so link cards show the placeholder | n/a |
| F7 | Search, type filter, pagination | Built | Built (search in header via `?q=`, "Load more") |
| F8 | Delete clip | Built | Built (custom confirm modal) |
| F9 | Pin clip | Built (PATCH) | Built (pin icon, pinned sort first) |
| F10 | Real-time sync | **Not started** (Phase 4) | Interim: refetch when tab regains focus |
| F11 | Auth (register/login/logout/session restore) | Built | Built (`AuthContext`, guards, 401/suspended auto-logout) |
| F12 | Dark/light theme | n/a | Built (class-based, saved) |
| F13 | Settings modal | Built (preferences, change-password) | Built; device list shows only "this device" until Phase 4 |
| F14 | Admin view switcher | Built (`requireAdmin` on every /api/admin route) | Built (Admin nav pill only for Admin role) |
| F15 | Admin metrics (DAU, sockets, MB, pastes) | Built (`/api/admin/metrics`; sockets = 0 until Phase 4; MB = sum of clip content) | Built |
| F16 | Content-type distribution | Built (`$group`) | Built |
| F17 | User management (suspend, reset pass) | Built (self/admin protected; temp password shown once; forced change) | Built |
| F18 | TTL auto-purge | Built (TTL index; `expiresAt` set from prefs for new notes/code) | Built (settings selects, "expires in" label) |
| F19 | Syntax highlighting | n/a | **Not started** (Phase 7; see D17) |
| F20 | Per-user quota | Built (`CLIP_QUOTA`, 403 `QUOTA_EXCEEDED`) | Built (quota bar in profile menu) |

---

## 8. Roadmap (one chat per line item is a good unit)

**Phase 0: Setup**: 0.1 monorepo `/server` + `/client` [DONE]; 0.2 JS chosen (D1, assumed) [DONE]; 0.3 prototype split into components [DONE]
**Phase 1: Backend foundation** [DONE, unit-tested only]: Express, env validation, helmet/CORS/rate limit, models, auth, validation
**Phase 2: Clips API** [DONE, unit-tested only]: CRUD, pagination, search, quota, detection, pin
**Phase 3: Frontend integration** [DONE, build-tested only]: API layer, auth screens, protected routes, real data, modals/toasts instead of alert/confirm
**Phase 4: Real-time** [NOT STARTED]: 4.1 Socket.io with JWT handshake and a room per verified userId (attach as `app.set('io', io)` so admin metrics light up); 4.2 emit `clip-added/updated/deleted` from the controllers (comment markers exist); client socket context replaces the focus-refetch; 4.3 device presence list for Settings
**Phase 5: Link scraping** [NOT STARTED]: `/api/clips/scrape` or scrape-on-create; timeout, size cap, content-type check; **SSRF protection** (block private/loopback/link-local IPs after DNS resolution, limit redirects, http/https only); fills `image`, `description`
**Phase 6: Admin** [DONE, build/unit-tested only]: metrics, users, suspend, reset password. Remaining: a test proving admin routes never return clip content (needs test DB)
**Phase 7: Polish** [PARTIAL]: settings persistence done; **remaining:** syntax highlighting (D17), empty/error states review, accessibility pass, mobile search (header search is hidden below `sm`)
**Phase 8: Quality and delivery** [NOT STARTED]: DB-backed integration tests (e.g. supertest + a test database), seed script for demo data, deployment (Atlas + Render/Railway + Vercel/Netlify, set `VITE_API_URL` and `CLIENT_ORIGIN`), final README, architecture diagram, demo script, report

---

## 8b. Recommended chat split (start a NEW chat at each line; Claude should keep this list current)

| Chat | Scope | Attach | Why a separate chat |
|---|---|---|---|
| #3 | **Run everything for real**: server + client on Atlas, execute the test script in `client/README.md`, fix all bugs | State file + the error output / screenshots, and only the files implicated | Debugging needs short, focused context |
| #4 | Socket.io real-time (Phase 4) | State file, `server/src/{app,server}.js`, `utils/token.js`, `controllers/clips.controller.js`, client `context/`, `pages/Dashboard.jsx` | Real-time bugs are hard; keep isolated |
| #5 | Link scraper + SSRF protection (Phase 5) | State file, `services/detector.js`, clips controller, `ClipCard.jsx` | Security-critical; needs focused tests |
| #6 | Syntax highlighting + UI polish + accessibility (Phase 7) | State file, `components/ClipCard.jsx`, `index.css` | Many small UI changes |
| #7 | Integration tests, seed data, deployment, final docs/report (Phase 8) | State file, repo tree | Delivery work |

Rule of thumb: start a new chat when (a) a phase finishes, (b) the chat gets long or starts repeating itself, or (c) the topic switches between server and client.

---

## 9. Audit findings (from chat #1: issues to resolve)

**Resolved in chat #2:** #3 (UI now says "Admin-Blind"; report wording still to do), #4, #5, #6, #7 (temp password + forced change), #9, #10, #11, #12, #13 (client is JSX, D1), #14 (components split), #15, #16 (real data). **Still open:** #1 (socket auth, Phase 4), #2 (SSRF, Phase 5), #8 (accepted via D3), #17-#18 (doc cleanup), and new **#19: an admin password reset does not revoke JWTs already issued to that user** (add a `tokenVersion` claim checked in `authenticate`).

**Security / correctness (high priority)**
1. **Socket room spoofing:** `join-room(userId)` with a client-supplied ID lets anyone read others' clips. Authenticate via JWT in handshake.
2. **SSRF in scraper:** a user-supplied URL fetched by the server can hit internal services/cloud metadata. Needs allow/deny logic (Phase 5.2).
3. **"Zero-knowledge" is overstated:** clips are stored as plaintext in MongoDB; admins are only *blocked at the API level*. True zero-knowledge would require client-side encryption (which breaks server scraping and search). Call it **"admin-blind / privacy-preserving by design"** in the report, or implement optional E2EE as a stretch.
4. **Admin role is hard-coded** in the prototype (`role: 'Admin'`). Real role must come from the JWT/DB, and admin routes must be enforced server-side, not just by hiding UI.
5. **Suspended users** must be rejected in auth middleware and socket handshake, not only labeled in UI.
6. **Quota (50)** is client-side only; enforce on the server.
7. **Password reset** has no defined flow (random temp password plus forced change, or email token). Pick one.
8. **JWT in localStorage** is XSS-exposed; HTTP-only cookie is safer but needs CSRF consideration (Decision D3).
9. Weak sample `JWT_SECRET` in docs; real secret must be long, random, and never committed.

**Functional gaps**
10. Auto-detection is mostly manual in the prototype (user picks type/language). Spec says automatic.
11. Metrics (DAU, MB, sockets) need supporting fields/queries that the schema does not yet have.
12. Pin exists in schema but has no UI or endpoint.
13. File is named `.tsx` but contains untyped JS (implicit `any`); will fail strict TypeScript. Doc says `App.jsx`. Resolve via D1.
14. Single 800-line component; must be split before wiring real data.
15. No pagination or text index; search is client-side only.
16. `INITIAL_USERS` in the admin table is hard-coded and joined dates/timestamps are strings, not real dates.

**Doc inconsistencies**
17. Docs say `activeDevicesCount` on User, but devices are better modeled separately.
18. The master prompt asks for "MongoDB storage used in MB"; define how (Atlas free-tier limits may restrict `dbStats`; fallback: sum of `contentSize`).

---

## 10. Decision log

| ID | Decision | Status | Notes |
|---|---|---|---|
| D1 | JavaScript (not TypeScript) | **Assumed in chat #2** (confirm) | Prototype is untyped; faster for an academic timeline. Server is CommonJS JS |
| D2 | Monorepo with `/client` and `/server` | Proposed | Matches setup guide |
| D3 | JWT sent as `Authorization: Bearer`, stored in localStorage on the client | **Assumed in chat #2** (confirm) | Simpler with Socket.io handshake `auth.token`; XSS-exposed, so React escaping, helmet, and no `dangerouslySetInnerHTML`. Document trade-off in report |
| D4 | E2EE not in MVP | Proposed | Admin-blind by API design instead; E2EE listed as stretch |
| D5 | Server is the authority for type detection and scraping | Proposed | Client may preview, server decides |
| D6 | Per-user quota = 50 clips | From prototype | Confirm with supervisor |
| D7 | UI: Tailwind slate-950/slate-900 with emerald-500 accent; 3-column grid | Decided | From spec and prototype |
| D8 | Always use custom modals and toasts, never `alert()/confirm()` | Decided | Project requirement |
| D9 | Search = per-user case-insensitive regex on title/content/domain (no text index) | Decided (chat #2) | Quota is 50 clips/user so it is cheap and matches prototype substring behavior; revisit if quota grows |
| D10 | Register always creates `Student`; admins only via `npm run seed:admin` | Decided (chat #2) | Prevents role escalation through the API |
| D11 | Client may send an optional `contentType`/`language` hint; otherwise server auto-detects. `link` hint with non-URL returns 400 | Decided (chat #2) | Keeps the prototype's manual type selector working while honoring D5 |
| D12 | Auth middleware reloads the user from DB on every request | Decided (chat #2) | Suspension and role changes apply immediately; small per-request cost accepted |
| D13 | Client stack: Vite 6, React 19, react-router-dom 6, Tailwind v4 (class-based `dark` variant, shared classes in `index.css`), axios, lucide-react | Decided (chat #2) | `npm` pin `overrides.rollup = 4.69.2` was needed because 4.69.3 returned 404 from the registry; remove the override if installs work without it |
| D14 | Until Socket.io exists, the dashboard refetches when the tab regains focus | Interim (chat #2) | Replaced in Phase 4 |
| D15 | Admins cannot suspend/reset themselves or other admins; reset returns a random temp password shown once and sets `passwordResetRequired` | Decided (chat #2) | Prevents lockouts and privilege abuse; no email infrastructure needed |
| D16 | Admin storage metric = sum of `contentSize`, not `db.stats()` | Decided (chat #2) | Works on Atlas free tier; labelled "of clip content" |
| D17 | Syntax highlighting must not use `dangerouslySetInnerHTML` | Decided (chat #2) | Use a React-element-based highlighter in Phase 7 to keep XSS surface small (supports D3) |

---

## 11. Open questions

- Confirm D1 (JS) and D3 (localStorage Bearer), or change them
- Do you want email-based password reset later, or is the admin temp-password flow enough?
- Do you already have a MongoDB Atlas URI? (needed for chat #3 smoke test)
- Hosting targets (Atlas + Render/Railway + Vercel/Netlify?) and any college deployment requirement?
- Password reset method: admin-issued temp password, or email token (needs SMTP)?
- Does the supervisor require specific deliverables (report, UML, test report, demo video)?
- Is there a team, or solo? (affects Git workflow and splitting work)

---

## 12. Chat log (one line per chat; keep it terse)

| # | Date | Topic | Outcome | State file version |
|---|---|---|---|---|
| 1 | 2026-12-02 | Planning, audit of docs and prototype, created this state file | Roadmap, audit findings, decision list | v0.1 |
| 2 | 2026-12-02 | Built `/server` (auth, clips, admin API, detector, quota; 17 DB-less tests pass) and full `/client` (React app, build passes) | Phases 0-3 and 6 written, none run end to end; D1/D3 assumed; D9-D17 added | v0.3 |

---

## 13. Session-end template (paste at end of every chat)

> Update CLIPSYNC_PROJECT_STATE.md: (1) refresh the Snapshot, (2) tick off roadmap items and update the Feature matrix, (3) add new decisions or open questions, (4) add one line to the Chat log, (5) bump the version. Output only the changed sections unless I ask for the full file.

## 14. Session-start template (paste at start of every chat)

> I'm building ClipSync (MERN academic project). Attached: CLIPSYNC_PROJECT_STATE.md plus [only the files relevant]. Today's task: [Phase X.Y]. Follow the Decision Log. Ask before changing any decision.

---

## 15. File and repo structure (target)

```
clipsync/
  server/
    src/
      config/        # env, db
      models/        # User.js, Clip.js, Device.js
      routes/        # auth, clips, admin
      controllers/
      middleware/    # auth, requireAdmin, validate, errorHandler
      services/      # scraper (SSRF-safe), detector, metrics
      sockets/       # io setup, JWT handshake, rooms
      server.js
    tests/
    .env.example
  client/
    src/
      api/           # axios instance, endpoints
      components/
      context/       # Auth, Theme, Socket
      pages/         # Login, Register, Dashboard, Admin
      hooks/
      App.jsx
  CLIPSYNC_PROJECT_STATE.md
  README.md
```

---

## 15b. What exists in the repo now (inventory)

`server/` (CommonJS, Express 4, Mongoose): `src/config/{env,db}.js`, `models/{User,Clip}.js`, `middleware/{auth,validate,errorHandler}.js`, `controllers/{auth,clips,admin}.controller.js`, `routes/{auth,clips,admin}.routes.js`, `services/detector.js`, `utils/{httpError,asyncHandler,token}.js`, `scripts/createAdmin.js`, `tests/{detector,api}.test.js`, `README.md`, `.env.example`.
`client/` (Vite, React, Tailwind v4): `src/main.jsx`, `App.jsx`, `index.css`; `api/{http,index}.js`; `context/{Auth,Theme,Toast,Confirm}Context.jsx`; `components/{Header,AppShell,RouteGuards,Modal,ClipInput,ClipCard,FilterBar,SettingsModal,ChangePasswordForm}.jsx`; `pages/{AuthPage,Dashboard,AdminPanel}.jsx`; `utils/{format,clipboard}.js`; `README.md`, `.env.example`.

**Known untested:** every DB-backed server path (register/login success, clip CRUD, quota, TTL, admin queries) and every client behavior in a real browser. Treat all of it as "written and compiled, not proven" until chat #3 passes the manual test script.
**Not yet built:** Socket.io, scraper, syntax highlighting, token revocation (#19), DB-backed automated tests, deployment config.

---

## 16. Rebuild-from-scratch quick brief

If starting over: read Sections 2, 3, 5, 6, 9, 10. Follow Section 8 in order. The two highest-value habits are (a) authenticate sockets via JWT, and (b) make the server the authority on classification, quotas, and scraping.
