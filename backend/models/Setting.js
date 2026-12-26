import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'store',
    },
    freeShippingThreshold: {
      type: Number,
      min: 0,
      default: 1999,
    },
    shippingFee: {
      type: Number,
      min: 0,
      default: 99,
    },
    festivalTheme: {
      type: String,
      enum: ['none', 'christmas', 'diwali', 'ganesh', 'holi'],
      default: 'none',
    },
    festivalTitle: {
      type: String,
      trim: true,
      default: '',
    },
    festivalCoupon: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    festivalDiscountPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
  },
  { timestamps: true }
);

const Setting = mongoose.model('Setting', settingSchema);
export default Setting;
