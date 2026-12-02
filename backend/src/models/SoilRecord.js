import mongoose from 'mongoose';

const soilRecordSchema = new mongoose.Schema(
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
    nitrogen: {
      type: Number,
      required: [true, 'Nitrogen (N) is required'],
      min: [0, 'Nitrogen cannot be negative'],
      max: [500, 'Nitrogen cannot exceed 500 kg/ha'],
    },
    phosphorus: {
      type: Number,
      required: [true, 'Phosphorus (P) is required'],
      min: [0, 'Phosphorus cannot be negative'],
      max: [500, 'Phosphorus cannot exceed 500 kg/ha'],
    },
    potassium: {
      type: Number,
      required: [true, 'Potassium (K) is required'],
      min: [0, 'Potassium cannot be negative'],
      max: [500, 'Potassium cannot exceed 500 kg/ha'],
    },
    temperature: {
      type: Number,
      required: [true, 'Temperature is required'],
      min: [-10, 'Temperature must be at least -10 °C'],
      max: [60, 'Temperature cannot exceed 60 °C'],
    },
    humidity: {
      type: Number,
      required: [true, 'Humidity is required'],
      min: [0, 'Humidity must be between 0 and 100%'],
      max: [100, 'Humidity must be between 0 and 100%'],
    },
    ph: {
      type: Number,
      required: [true, 'Soil pH is required'],
      min: [0, 'Soil pH must be between 0 and 14'],
      max: [14, 'Soil pH must be between 0 and 14'],
    },
    rainfall: {
      type: Number,
      required: [true, 'Rainfall is required'],
      min: [0, 'Rainfall cannot be negative'],
      max: [5000, 'Rainfall cannot exceed 5000 mm'],
    },
  },
  {
    timestamps: true,
  }
);

soilRecordSchema.index({ userId: 1, farmId: 1, createdAt: -1 });

soilRecordSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const SoilRecord = mongoose.model('SoilRecord', soilRecordSchema);

export default SoilRecord;
