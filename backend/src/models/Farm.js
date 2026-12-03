import mongoose from 'mongoose';

export const SOIL_TYPES = [
  'Alluvial',
  'Black (Regur)',
  'Red',
  'Laterite',
  'Sandy',
  'Clay',
  'Loamy',
  'Other',
];

export const IRRIGATION_OPTIONS = ['Available', 'Partial', 'Not Available'];

const farmSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farm owner is required'],
      index: true,
    },
    farmName: {
      type: String,
      required: [true, 'Farm name is required'],
      trim: true,
      minlength: [2, 'Farm name must be at least 2 characters'],
      maxlength: [120, 'Farm name cannot exceed 120 characters'],
    },
    location: {
      type: String,
      required: [true, 'Farm location is required'],
      trim: true,
      maxlength: [200, 'Location cannot exceed 200 characters'],
    },
    village: {
      type: String,
      required: [true, 'Village is required'],
      trim: true,
      maxlength: [100, 'Village cannot exceed 100 characters'],
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
      maxlength: [100, 'District cannot exceed 100 characters'],
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      maxlength: [100, 'State cannot exceed 100 characters'],
    },
    pinCode: {
      type: String,
      required: [true, 'PIN code is required'],
      trim: true,
      match: [/^\d{6}$/, 'Please provide a valid 6-digit PIN code'],
    },
    area: {
      type: Number,
      required: [true, 'Farm area is required'],
      min: [0.01, 'Farm area must be greater than 0'],
      max: [100000, 'Farm area appears too large'],
    },
    areaUnit: {
      type: String,
      required: true,
      enum: {
        values: ['acre', 'hectare'],
        message: 'Area unit must be acre or hectare',
      },
      default: 'acre',
    },
    soilType: {
      type: String,
      required: [true, 'Soil type is required'],
      enum: {
        values: SOIL_TYPES,
        message: 'Please select a valid soil type',
      },
    },
    previousCrop: {
      type: String,
      trim: true,
      maxlength: [80, 'Previous crop cannot exceed 80 characters'],
      default: '',
    },
    currentCrop: {
      type: String,
      trim: true,
      maxlength: [80, 'Current crop cannot exceed 80 characters'],
      default: '',
    },
    irrigationAvailable: {
      type: String,
      required: [true, 'Irrigation availability is required'],
      enum: {
        values: IRRIGATION_OPTIONS,
        message: 'Irrigation availability must be Available, Partial, or Not Available',
      },
      default: 'Available',
    },
    latitude: {
      type: Number,
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90'],
      default: null,
    },
    longitude: {
      type: Number,
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180'],
      default: null,
    },
    resolvedLocationName: {
      type: String,
      trim: true,
      maxlength: [200, 'Resolved location name cannot exceed 200 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

farmSchema.index({ userId: 1, createdAt: -1 });

farmSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Farm = mongoose.model('Farm', farmSchema);

export default Farm;
