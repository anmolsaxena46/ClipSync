const jwt = require('jsonwebtoken');
const env = require('../config/env');
const HttpError = require('./httpError');

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

// Reused by the REST auth middleware now and by the Socket.io handshake in Phase 4.
function verifyToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
}

module.exports = { signToken, verifyToken };
