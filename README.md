# ClipSync

Real-time, cross-device clipboard and snippet manager (MERN + Socket.io).
Project tracking lives in `CLIPSYNC_PROJECT_STATE.md` (read it first).

```
clipsync/
  server/   Express + Mongoose API  (auth, clips, admin; Socket.io is Phase 4)
  client/   React + Vite + Tailwind (login, dashboard, admin panel, settings)
  CLIPSYNC_PROJECT_STATE.md
```

## Quick start (two terminals)
```bash
# 1) API
cd server && npm install && cp .env.example .env   # fill MONGO_URI and JWT_SECRET (32+ chars)
npm run dev                                        # http://localhost:5000

# 2) Web app
cd client && npm install && npm run dev            # http://localhost:5173 (proxies /api to :5000)
```
Make yourself an admin after registering:
`cd server && ADMIN_EMAIL=you@uni.edu ADMIN_PASSWORD='long-password' npm run seed:admin`
