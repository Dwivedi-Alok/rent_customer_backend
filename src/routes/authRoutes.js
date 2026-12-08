const express = require('express');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const { authenticateCustomer, signToken } = require('../middleware/auth');

const router = express.Router();

function normalizeMobile(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return '';
  const str = String(raw).trim();
  const hasPlus = str.startsWith('+');
  const digits = str.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

function buildIdentifierConditions(rawIdentifier) {
  const normalizedMob = normalizeMobile(rawIdentifier);
  const digitsOnly = rawIdentifier.replace(/\D/g, '');
  const lowerUser = rawIdentifier.toLowerCase();

  const orConditions = [{ username: lowerUser }];
  if (normalizedMob) {
    orConditions.push({ mobileNumber: normalizedMob });
  }
  if (digitsOnly) {
    orConditions.push({ mobileNumber: digitsOnly }, { mobileNumber: `+${digitsOnly}` });
  }
  if (digitsOnly.length >= 10) {
    const last10 = digitsOnly.slice(-10);
    orConditions.push({ mobileNumber: `+91${last10}` }, { mobileNumber: last10 });
  }
  return orConditions;
}

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const rawIdentifier = String(
      req.body.identifier || req.body.mobileNumber || req.body.username || ''
    )
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, 100);
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!rawIdentifier || !password) {
      return res.status(400).json({ message: 'Mobile number/username and password are required' });
    }

    const orConditions = buildIdentifierConditions(rawIdentifier);
    let user = await User.findOne({ $or: orConditions }).select('+password');

    // Also allow login via unique Tenant ID (e.g. TEN-1001)
    if (!user) {
      const tenantByCode = await Tenant.findOne({
        tenantCode: rawIdentifier.toUpperCase(),
      }).lean();
      if (tenantByCode) {
        user = await User.findById(tenantByCode.userId).select('+password');
      }
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid mobile number/username or password' });
    }

    let isMatch = await user.comparePassword(password);
    if (!isMatch && password.trim() !== password) {
      isMatch = await user.comparePassword(password.trim());
    }
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid mobile number/username or password' });
    }

    if (user.role !== 'customer') {
      return res.status(403).json({
        message: 'This portal is for tenants only. Admins should use the Admin Panel.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Your account is inactive. Please contact your landlord.',
      });
    }

    const tenant = await Tenant.findOne({ userId: user._id }).lean();
    if (!tenant || tenant.status !== 'active') {
      return res.status(403).json({
        message: 'Your tenant profile is inactive. Please contact your landlord.',
      });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: user.toJSON(),
      tenant,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticateCustomer, (req, res) => {
  return res.json({
    user: req.user.toJSON(),
    tenant: req.tenant,
  });
});

module.exports = router;
