import mongoose from 'mongoose';

const alternativeCropSchema = new mongoose.Schema(
  {
    crop: {
      type: String,
      required: true,
      trim: true,
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
  },
  { _id: false }
);

const cropPredictionSchema = new mongoose.Schema(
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
    soilRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SoilRecord',
      required: [true, 'Soil record reference is required'],
    },
    recommendedCrop: {
      type: String,
      required: [true, 'Recommended crop is required'],
      trim: true,
    },
    confidence: {
      type: Number,
      required: [true, 'Model confidence is required'],
      min: [0, 'Confidence cannot be less than 0'],
      max: [1, 'Confidence cannot exceed 1'],
    },
    alternatives: {
      type: [alternativeCropSchema],
      default: [],
    },
    modelVersion: {
      type: String,
      required: [true, 'Model version is required'],
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

cropPredictionSchema.index({ userId: 1, farmId: 1, createdAt: -1 });

cropPredictionSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const CropPrediction = mongoose.model('CropPrediction', cropPredictionSchema);

export default CropPrediction;
