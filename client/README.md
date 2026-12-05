# ClipSync client

React 19 + Vite 6 + Tailwind v4 + socket.io-client. In dev, Vite proxies `/api` and `/socket.io` (WebSocket) to the server on port 5000 (see `vite.config.js`).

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
14. Live sync: open ClipSync in two windows signed in as the same user: one normal window and one private (incognito) window, so they count as two devices. Save a note in window A: it appears in window B within about a second, without a refresh, and appears exactly once in A.
15. Pin the note in A: B moves it to the top. Edit its title in B: A updates. Delete it in A: it disappears from B, and the tab counts change in both. Type something in B's search box, then save a clip in A: B's results still match the search.
16. Settings (in either window) > Connected devices: both browsers are listed, the current one is marked "Current". Close window B: within about a second A's list shows only one device. Open it again: the list returns to two.
17. Stop the server (Ctrl+C) with both windows open: a "Live sync paused. Reconnecting…" notice appears. Start the server again: the notice goes away by itself and the list refreshes without a page reload.
18. In window A change Settings > notes to a different expiry and confirm: B's cards update their "expires in" labels without a refresh.
19. Sign in as the Admin in a third window: the Admin Panel "Live WebSockets" count equals the number of open ClipSync tabs. Suspend the user whose window is still open: that window signs out immediately with "Your account has been suspended." Reactivate the user and sign in again. Sign out in window A: A disconnects and B's device list drops it.
Report any failure with the step number, what you expected, and the console/network error.
