import mongoose from 'mongoose';

const advisoryHistorySchema = new mongoose.Schema(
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
    type: {
      type: String,
      required: true,
      enum: ['fertilizer', 'irrigation'],
    },
    selectedCrop: {
      type: String,
      trim: true,
      default: null,
    },
    cropSource: {
      type: String,
      enum: ['manual', 'prediction', 'farm_current', 'none'],
      default: 'none',
    },
    soilRecordId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SoilRecord',
      default: null,
    },
    statusLabel: {
      type: String,
      trim: true,
      default: '',
    },
    summary: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

advisoryHistorySchema.index({ userId: 1, farmId: 1, type: 1, createdAt: -1 });
advisoryHistorySchema.index({ userId: 1, createdAt: -1 });

advisoryHistorySchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const AdvisoryHistory = mongoose.model('AdvisoryHistory', advisoryHistorySchema);

export default AdvisoryHistory;
