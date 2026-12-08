const mongoose = require('mongoose');

const rentBillSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
    },
    billingMonth: { type: Number, required: true, min: 1, max: 12 },
    billingYear: { type: Number, required: true, min: 2000, max: 2100 },
    previousMeterReading: { type: Number, required: true, min: 0 },
    currentMeterReading: { type: Number, required: true, min: 0 },
    unitsConsumed: { type: Number, required: true, min: 0 },
    electricityRate: { type: Number, required: true, min: 0 },
    electricityCharges: { type: Number, required: true, min: 0 },
    fixedRent: { type: Number, required: true, min: 0 },
    waterCharges: { type: Number, required: true, min: 0, default: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    tenantCodeSnapshot: { type: String, required: true, trim: true },
    tenantNameSnapshot: { type: String, required: true, trim: true },
    propertyNumberSnapshot: { type: String, required: true, trim: true },
    mobileNumberSnapshot: { type: String, required: true, trim: true },
    paymentStatus: { type: String, enum: ['paid', 'unpaid'], default: 'unpaid' },
    paymentDate: { type: Date, default: null },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'UPI', 'Bank Transfer', 'Other', null],
      default: null,
    },
    generatedAt: { type: Date, default: Date.now },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    collection: 'rent_bills',
    timestamps: false,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

rentBillSchema.index({ tenantId: 1, billingMonth: 1, billingYear: 1 }, { unique: true });
rentBillSchema.index({ tenantId: 1, billingYear: -1, billingMonth: -1 });

module.exports = mongoose.model('RentBill', rentBillSchema);
