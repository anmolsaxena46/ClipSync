// Real-time layer (Phase 4, decisions D21-D23).
// - The Socket.io server attaches to the existing http.Server.
// - The handshake verifies the JWT and loads the user; the user's room name is built from the
//   VERIFIED id only. Nothing the client sends (ids, room names) is ever trusted for routing.
// - Each user's sockets live in the room "user:<id>"; events and the device list go to that room only.
const { Server } = require('socket.io');
const env = require('../config/env');
const User = require('../models/User');
const { verifyToken } = require('../utils/token');

const roomFor = (userId) => `user:${userId}`;

function handshakeError(message, code) {
  const err = new Error(message);
  err.data = { code };
  return err;
}

const DEVICE_ID_RX = /^[A-Za-z0-9_-]{8,64}$/;
// eslint-disable-next-line no-control-regex
const cleanLabel = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 60) : '') || 'Unknown device';

function createSocketServer(httpServer, { loadUser = (id) => User.findById(id) } = {}) {
  const io = new Server(httpServer, {
    cors: { origin: env.CLIENT_ORIGIN },
    serveClient: false,
    maxHttpBufferSize: 1e4, // the client never needs to send anything large
  });

  // userId -> Map(socketId -> { deviceId, label, connectedAt })
  const devicesByUser = new Map();

  const deviceList = (userId) => {
    const byDevice = new Map();
    for (const d of devicesByUser.get(userId)?.values() || []) {
      const row = byDevice.get(d.deviceId);
      if (!row) byDevice.set(d.deviceId, { deviceId: d.deviceId, label: d.label, connectedAt: d.connectedAt, tabs: 1 });
      else {
        row.tabs += 1; // several tabs of one browser share a deviceId
        if (d.connectedAt < row.connectedAt) row.connectedAt = d.connectedAt;
      }
    }
    return [...byDevice.values()].sort((a, b) => (a.connectedAt < b.connectedAt ? -1 : 1));
  };
  const pushDevices = (userId) => io.to(roomFor(userId)).emit('devices', { devices: deviceList(userId) });

  // Handshake: reject missing/invalid tokens, unknown accounts and Suspended users.
  io.use(async (socket, next) => {
    try {
      const auth = socket.handshake.auth || {};
      if (typeof auth.token !== 'string' || !auth.token) return next(handshakeError('Authentication required', 'UNAUTHORIZED'));

      let payload;
      try {
        payload = verifyToken(auth.token);
      } catch {
        return next(handshakeError('Invalid or expired token', 'UNAUTHORIZED'));
      }

      const user = await loadUser(payload.sub);
      if (!user) return next(handshakeError('Account no longer exists', 'UNAUTHORIZED'));
      if (user.status === 'Suspended') return next(handshakeError('Account suspended', 'SUSPENDED'));

      socket.data.userId = String(user._id); // the ONLY source of the room name
      socket.data.tokenExp = payload.exp;
      socket.data.deviceId = DEVICE_ID_RX.test(auth.deviceId) ? auth.deviceId : socket.id;
      socket.data.label = cleanLabel(auth.label);
      next();
    } catch {
      next(handshakeError('Authentication failed', 'UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, deviceId, label, tokenExp } = socket.data;
    socket.join(roomFor(userId));

    if (!devicesByUser.has(userId)) devicesByUser.set(userId, new Map());
    devicesByUser.get(userId).set(socket.id, { deviceId, label, connectedAt: new Date().toISOString() });
    pushDevices(userId);

    // An open connection must not outlive its token.
    let expiryTimer;
    if (tokenExp) {
      const ms = Math.min(tokenExp * 1000 - Date.now(), 2 ** 31 - 1);
      expiryTimer = setTimeout(() => socket.disconnect(true), Math.max(ms, 0));
      expiryTimer.unref?.();
    }

    socket.on('disconnect', () => {
      clearTimeout(expiryTimer);
      const mine = devicesByUser.get(userId);
      mine?.delete(socket.id);
      if (mine && mine.size === 0) devicesByUser.delete(userId);
      pushDevices(userId);
    });
    // Deliberately no other handlers: clients cannot join rooms or emit to anyone.
  });

  return io;
}

// Send an event to one user's devices. No-op when sockets are not attached (tests, scripts).
function emitToUser(io, userId, event, payload) {
  if (!io) return;
  io.to(roomFor(String(userId))).emit(event, payload);
}

// Drops every open connection of a user (used when an admin suspends the account).
function disconnectUser(io, userId) {
  if (!io) return;
  io.in(roomFor(String(userId))).disconnectSockets(true);
}

// Authenticated connections only (handshakes that were rejected are never counted).
const socketCount = (io) => (io ? io.of('/').sockets.size : 0);

// Same JSON the REST API returns (applies the model's toJSON transform), safe to put on the wire.
const plain = (doc) => JSON.parse(JSON.stringify(doc));

module.exports = { createSocketServer, emitToUser, disconnectUser, socketCount, plain, roomFor };
