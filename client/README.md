# ClipSync client

React 19 + Vite 6 + Tailwind v4. In dev, Vite proxies `/api` to the server on port 5000 (see `vite.config.js`).

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build in dist/
```
For production set `VITE_API_URL` (see `.env.example`) and the server's `CLIENT_ORIGIN`.

## Manual test script (run once the server is connected to MongoDB)
1. Register a new account at `/register`. You land on the dashboard. Refresh the page: you stay signed in.
2. Paste `https://react.dev` and save: a link card appears with a "Preview unavailable" placeholder (scraping is Phase 5).
3. Paste `SELECT * FROM users WHERE id = 1;` and save: toast says "Saved as SQL snippet", badge shows SQL.
4. Paste a Python `def` function: badge PY. Paste a normal sentence: it becomes a Note.
5. Click Copy on each card and paste elsewhere to confirm the text.
6. Pin a card: it moves to the top. Unpin: it returns to date order.
7. Search for a word from a clip, then switch the type tabs: counts and results update.
8. Delete a clip: a custom confirm modal appears (no browser popups); counts update.
9. Settings: set notes to "After 7 days" and confirm the dialog. Both existing and newly added notes show "expires in 7d" (same for code with 30 days). Set back to "Keep forever": the label disappears from all notes. Change password and sign in again.
10. Toggle light/dark theme; reload and confirm it persists.
11. Make that account an Admin (see root README), sign in: an "Admin Panel" pill appears. Check metrics, register a second user, then Suspend that user: their next request logs them out with a message. Reactivate. Reset their password: copy the temp password, sign in as them, and confirm the forced "Choose a new password" modal.
12. As a normal user, open `/admin` directly: you are redirected to `/`. With the browser dev tools, call `/api/admin/users` using the user's token: expect 403.
13. Edit: click the pencil on a note, change title and content, save: the card updates in place, keeps its position and its "expires in" label. Edit a link card to `not a url`: error toast, nothing changes; edit it to another valid URL: the domain updates. Copy the edited clip and confirm the new text.
Report any failure with the step number, what you expected, and the console/network error.
