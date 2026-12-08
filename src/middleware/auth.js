const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Tenant = require('../models/Tenant');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'rent_bill_super_secret_change_in_production_2026';
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function authenticateCustomer(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication token is required' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Authentication token is missing' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub);

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Account not found or inactive' });
    }

    if (user.role !== 'customer') {
      return res.status(403).json({ message: 'Customer access only' });
    }

    const tenant = await Tenant.findOne({ userId: user._id }).lean();
    if (!tenant) {
      return res.status(404).json({ message: 'Tenant profile not found for this account' });
    }

    if (tenant.status !== 'active') {
      return res.status(403).json({
        message: 'Your tenant account is inactive. Please contact your landlord.',
      });
    }

    req.user = user;
    req.tenant = tenant;
    next();
  } catch (_err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token' });
  }
}

module.exports = {
  signToken,
  authenticateCustomer,
};
