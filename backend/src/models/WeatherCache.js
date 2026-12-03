import mongoose from 'mongoose';

const weatherCacheSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farm',
      required: true,
      unique: true,
    },
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    locationLabel: {
      type: String,
      default: '',
    },
    timezone: {
      type: String,
      default: 'auto',
    },
    current: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    hourly: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    daily: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    fetchedAt: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const WeatherCache = mongoose.model('WeatherCache', weatherCacheSchema);

export default WeatherCache;
