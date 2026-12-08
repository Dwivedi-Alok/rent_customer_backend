const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
  {
    tenantCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    tenantName: { type: String, required: true, trim: true },
    mobileNumber: { type: String, required: true, trim: true },
    propertyNumber: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    monthlyRent: { type: Number, required: true, min: 0 },
    electricityRate: { type: Number, required: true, min: 0 },
    initialMeterReading: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
  },
  {
    collection: 'rent_tenants',
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('Tenant', tenantSchema);
