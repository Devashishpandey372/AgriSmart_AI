import mongoose from 'mongoose';

const yieldPredictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farm',
      required: [true, 'Farm reference is required'],
      index: true,
    },
    crop: {
      type: String,
      required: [true, 'Crop is required'],
      trim: true,
    },
    season: {
      type: String,
      required: [true, 'Season is required'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    areaHectares: {
      type: Number,
      required: [true, 'Area in hectares is required'],
      min: [0.001, 'Area must be greater than 0'],
    },
    annualRainfall: {
      type: Number,
      required: [true, 'Annual rainfall is required'],
      min: [0, 'Annual rainfall cannot be negative'],
    },
    fertilizerKgPerHectare: {
      type: Number,
      default: null,
    },
    pesticideKgPerHectare: {
      type: Number,
      default: null,
    },
    predictedYieldPerHectare: {
      type: Number,
      required: true,
      min: 0,
    },
    estimatedTotalProduction: {
      type: Number,
      required: true,
      min: 0,
    },
    yieldUnit: {
      type: String,
      default: 'tonnes/hectare',
    },
    productionUnit: {
      type: String,
      default: 'tonnes',
    },
    modelVersion: {
      type: String,
      required: true,
      trim: true,
    },
    inputSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    limitations: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

yieldPredictionSchema.index({ userId: 1, farmId: 1, createdAt: -1 });
yieldPredictionSchema.index({ userId: 1, createdAt: -1 });

yieldPredictionSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const YieldPrediction = mongoose.model('YieldPrediction', yieldPredictionSchema);

export default YieldPrediction;
