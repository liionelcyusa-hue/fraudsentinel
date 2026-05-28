const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../config/auth');

module.exports = function authMiddleware(req, res, next) {
  try {
    let token = req.cookies?.token;
    if (!token) {
      const auth = req.headers.authorization;
      if (auth && auth.startsWith('Bearer ')) token = auth.slice(7);
    }
    if (!token) return res.status(401).json({ success: false, message: 'Authentication required', code: 'NO_TOKEN' });
    const decoded = jwt.verify(token, getJwtSecret());
    req.admin = decoded;
    next();
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    const msg  = err.name === 'TokenExpiredError' ? 'Session expired' : 'Invalid token';
    return res.status(401).json({ success: false, message: msg, code });
  }
};
