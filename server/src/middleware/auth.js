const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

async function verifyToken(req, res, next) {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Sign in to continue.' });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(503).json({ success: false, error: 'Authentication is not configured. Set JWT_SECRET.' });
  }

  try {
    const decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('name email role clubId');
    if (!user) return res.status(401).json({ success: false, error: 'This account is no longer available. Sign in again.' });
    req.user = { id: String(user._id), name: user.name, email: user.email, role: user.role, clubId: user.clubId };
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, error: 'Your session has expired. Sign in again.' });
    }
    next(error);
  }
}

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: 'Admin access is required to change events.' });
  }
  next();
};

module.exports = { verifyToken, requireRole };
