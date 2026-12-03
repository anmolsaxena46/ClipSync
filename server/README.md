# ClipSync server

## Run
```bash
cd server
npm install
cp .env.example .env          # then fill MONGO_URI and a 32+ char JWT_SECRET
npm run dev                   # http://localhost:5000
npm test                      # 17 tests, no database needed
```
Create an admin: `ADMIN_EMAIL=you@uni.edu ADMIN_PASSWORD='long-password' npm run seed:admin`

## Smoke test (needs a real MongoDB)
```bash
# register (always creates a Student)
curl -s -X POST localhost:5000/api/auth/register -H 'Content-Type: application/json' \
  -d '{"name":"Alex","email":"alex@uni.edu","password":"password123"}'
# copy the token, then:
T=<token>
curl -s -X POST localhost:5000/api/clips -H "Authorization: Bearer $T" -H 'Content-Type: application/json' \
  -d '{"content":"https://react.dev"}'                       # auto-detected link
curl -s -X POST localhost:5000/api/clips -H "Authorization: Bearer $T" -H 'Content-Type: application/json' \
  -d '{"content":"SELECT * FROM users WHERE id = 1;"}'        # auto-detected SQL
curl -s "localhost:5000/api/clips?type=code&q=select" -H "Authorization: Bearer $T"
curl -s localhost:5000/api/clips/stats -H "Authorization: Bearer $T"
```

## Endpoints implemented
| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | rate-limited, zod-validated |
| GET | /api/auth/me | |
| GET | /api/clips?type=&q=&page=&limit= | pinned first, then newest |
| GET | /api/clips/stats | counts per type + quota |
| POST | /api/clips | auto-detect, quota, size cap, auto-purge expiry |
| PATCH | /api/clips/:id | title, isPinned |
| DELETE | /api/clips/:id | |
| POST | /api/auth/change-password | current + new password |
| PATCH | /api/auth/me/preferences | `notesDays` / `codeDays` auto-purge (null = never) |
| GET | /api/admin/metrics | Admin only; counts only, never clip content |
| GET | /api/admin/users | Admin only; account metadata + clip counts |
| PATCH | /api/admin/users/:id/status | Admin only; `Active` / `Suspended` |
| POST | /api/admin/users/:id/reset-password | Admin only; returns a temp password once |
