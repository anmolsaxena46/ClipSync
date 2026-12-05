const http = require('http');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { createSocketServer } = require('./services/realtime');

// An explicit http.Server so Socket.io can attach to it.
const server = http.createServer(app);
const io = createSocketServer(server);
app.set('io', io); // controllers emit events and /api/admin/metrics reads the live count from it

(async () => {
  await connectDB();
  server.listen(env.PORT, () => console.log(`ClipSync API listening on :${env.PORT}`));
})().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});

module.exports = server;
