import mongoose from 'mongoose';
import SoilRecord from '../models/SoilRecord.js';
import AppError from '../utils/AppError.js';
import { getOwnedFarm } from './farmService.js';

export function buildSoilAnalysisSummary(record) {
  const ph = Number(record.ph);
  let phStatus = 'Neutral (Ideal for most crops)';
  let phTone = 'optimal';

  if (ph < 5.5) {
    phStatus = 'Strongly Acidic (Consider soil lab check for lime requirement)';
    phTone = 'warning';
  } else if (ph < 6.5) {
    phStatus = 'Slightly Acidic (Suitable for acid-tolerant and many field crops)';
    phTone = 'good';
  } else if (ph <= 7.5) {
    phStatus = 'Neutral (Favorable nutrient availability for most crops)';
    phTone = 'optimal';
  } else if (ph <= 8.5) {
    phStatus = 'Moderately Alkaline (Monitor micronutrient availability)';
    phTone = 'warning';
  } else {
    phStatus = 'Strongly Alkaline (Consult an agronomist for soil amendment)';
    phTone = 'alert';
  }

  return {
    phClassification: phStatus,
    phTone,
    recordedParameters: {
      nitrogen: record.nitrogen,
      phosphorus: record.phosphorus,
      potassium: record.potassium,
      temperature: record.temperature,
      humidity: record.humidity,
      ph: record.ph,
      rainfall: record.rainfall,
    },
    advisoryNote:
      'These values are stored for your farm record and used as inputs for ML crop suitability analysis. Confirm exact nutrient levels with an accredited Soil Health Card laboratory before applying fertilizers.',
  };
}

export async function createSoilRecord(userId, payload) {
  const farm = await getOwnedFarm(payload.farmId, userId);

  const soilRecord = await SoilRecord.create({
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

  return {
    soilRecord,
    farm,
    analysis: buildSoilAnalysisSummary(soilRecord),
  };
}

export async function listFarmSoilRecords(farmId, userId) {
  const farm = await getOwnedFarm(farmId, userId);
  const records = await SoilRecord.find({ userId, farmId: farm._id }).sort({
    createdAt: -1,
  });

  return {
    farm,
    records,
  };
}

export async function listUserSoilRecords(userId) {
  const records = await SoilRecord.find({ userId })
    .populate('farmId', 'farmName village district state')
    .sort({ createdAt: -1 })
    .limit(25);
  return records;
}

export async function getSoilRecordById(recordId, userId) {
  if (!mongoose.isValidObjectId(recordId)) {
    throw new AppError('Invalid soil record ID format.', 400);
  }

  const soilRecord = await SoilRecord.findById(recordId).populate(
    'farmId',
    'farmName village district state'
  );
  if (!soilRecord) {
    throw new AppError('Soil record not found.', 404);
  }

  if (!soilRecord.userId.equals(userId)) {
    throw new AppError('Access denied: you do not own this soil record.', 403);
  }

  return {
    soilRecord,
    analysis: buildSoilAnalysisSummary(soilRecord),
  };
}
