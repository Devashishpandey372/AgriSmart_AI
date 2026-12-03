import mongoose from 'mongoose';

const alternativeDiseaseSchema = new mongoose.Schema(
  {
    crop: { type: String, required: true, trim: true },
    disease: { type: String, required: true, trim: true },
    rawLabel: { type: String, trim: true, default: '' },
    confidence: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false }
);

const diseasePredictionSchema = new mongoose.Schema(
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
    imageFileName: {
      type: String,
      required: [true, 'Stored image reference is required'],
      trim: true,
    },
    imageMimeType: {
      type: String,
      required: true,
      trim: true,
    },
    imageSizeBytes: {
      type: Number,
      required: true,
    },
    predictedCrop: {
      type: String,
      required: true,
      trim: true,
    },
    predictedDisease: {
      type: String,
      required: true,
      trim: true,
    },
    rawLabel: {
      type: String,
      trim: true,
      default: '',
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    alternatives: {
      type: [alternativeDiseaseSchema],
      default: [],
    },
    isUncertain: {
      type: Boolean,
      required: true,
      default: false,
    },
    confidenceThreshold: {
      type: Number,
      default: 0.6,
    },
    modelVersion: {
      type: String,
      required: true,
      trim: true,
    },
    advisory: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

diseasePredictionSchema.index({ userId: 1, farmId: 1, createdAt: -1 });
diseasePredictionSchema.index({ userId: 1, createdAt: -1 });

diseasePredictionSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    delete ret.imageFileName;
    ret.imageUrl = `/api/disease/image/${ret._id}`;
    return ret;
  },
});

const DiseasePrediction = mongoose.model('DiseasePrediction', diseasePredictionSchema);

export default DiseasePrediction;
