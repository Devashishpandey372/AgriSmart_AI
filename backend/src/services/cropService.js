import mongoose from 'mongoose';
import CropPrediction from '../models/CropPrediction.js';
import SoilRecord from '../models/SoilRecord.js';
import AppError from '../utils/AppError.js';
import { getOwnedFarm } from './farmService.js';
import { predictCropFromML } from './mlClientService.js';

export async function recommendCropForFarm(userId, payload) {
  const farm = await getOwnedFarm(payload.farmId, userId);

  let soilRecord;
  if (payload.soilRecordId) {
    if (!mongoose.isValidObjectId(payload.soilRecordId)) {
      throw new AppError('Invalid soilRecordId format.', 400);
    }
    soilRecord = await SoilRecord.findById(payload.soilRecordId);
    if (!soilRecord) {
      throw new AppError('Referenced soil record not found.', 404);
    }
    if (!soilRecord.userId.equals(userId) || !soilRecord.farmId.equals(farm._id)) {
      throw new AppError('Access denied for the selected soil record.', 403);
    }
  } else {
    soilRecord = await SoilRecord.create({
      userId,
      farmId: farm._id,
      nitrogen: Number(payload.nitrogen),
      phosphorus: Number(payload.phosphorus),
      potassium: Number(payload.potassium),
      temperature: Number(payload.temperature),
      humidity: Number(payload.humidity),
      ph: Number(payload.ph),
      rainfall: Number(payload.rainfall),
    });
  }

  const mlResult = await predictCropFromML({
    nitrogen: soilRecord.nitrogen,
    phosphorus: soilRecord.phosphorus,
    potassium: soilRecord.potassium,
    temperature: soilRecord.temperature,
    humidity: soilRecord.humidity,
    ph: soilRecord.ph,
    rainfall: soilRecord.rainfall,
  });

  const prediction = await CropPrediction.create({
    userId,
    farmId: farm._id,
    soilRecordId: soilRecord._id,
    recommendedCrop: mlResult.recommendedCrop,
    confidence: mlResult.confidence,
    alternatives: mlResult.alternatives,
    modelVersion: mlResult.modelVersion,
  });

  const populatedPrediction = await CropPrediction.findById(prediction._id)
    .populate('farmId', 'farmName village district state')
    .populate(
      'soilRecordId',
      'nitrogen phosphorus potassium temperature humidity ph rainfall createdAt'
    );

  return {
    prediction: populatedPrediction,
    soilRecord,
    farm,
  };
}

export async function getCropPredictionHistory(userId, farmId = null) {
  const filter = { userId };

  if (farmId) {
    const farm = await getOwnedFarm(farmId, userId);
    filter.farmId = farm._id;
  }

  const predictions = await CropPrediction.find(filter)
    .populate('farmId', 'farmName village district state')
    .populate(
      'soilRecordId',
      'nitrogen phosphorus potassium temperature humidity ph rainfall createdAt'
    )
    .sort({ createdAt: -1 });

  return predictions;
}
