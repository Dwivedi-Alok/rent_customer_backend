const express = require('express');
const RentBill = require('../models/RentBill');
const { authenticateCustomer } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateCustomer);

// GET /api/customer/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const bills = await RentBill.find({ tenantId: req.tenant._id })
      .sort({ billingYear: -1, billingMonth: -1, generatedAt: -1 })
      .lean();

    const currentBill = bills.length > 0 ? bills[0] : null;
    const previousBills = bills.length > 1 ? bills.slice(1) : [];

    const unpaidBills = bills.filter((b) => b.paymentStatus === 'unpaid');
    const totalUnpaidAmount = unpaidBills.reduce((sum, b) => sum + b.totalAmount, 0);

    return res.json({
      tenant: req.tenant,
      currentBill,
      previousBills,
      summary: {
        totalBills: bills.length,
        unpaidCount: unpaidBills.length,
        totalUnpaidAmount,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/customer/bills
router.get('/bills', async (req, res, next) => {
  try {
    const bills = await RentBill.find({ tenantId: req.tenant._id })
      .sort({ billingYear: -1, billingMonth: -1, generatedAt: -1 })
      .lean();

    return res.json({ bills, tenant: req.tenant });
  } catch (err) {
    next(err);
  }
});

// GET /api/customer/bills/:id
router.get('/bills/:id', async (req, res, next) => {
  try {
    const bill = await RentBill.findOne({
      _id: req.params.id,
      tenantId: req.tenant._id,
    }).lean();

    if (!bill) {
      return res.status(404).json({ message: 'Bill not found' });
    }

    return res.json({ bill, tenant: req.tenant });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
