import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import DiseasePrediction from '../models/DiseasePrediction.js';
import AppError from '../utils/AppError.js';
import { getOwnedFarm } from './farmService.js';
import { predictDiseaseFromML } from './mlClientService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DISEASE_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/disease');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export async function predictDiseaseForFarm(userId, { farmId, file }) {
  if (!farmId) {
    throw new AppError('Please select a farm before analyzing a leaf image.', 400);
  }
  if (!file || !file.buffer) {
    throw new AppError('Please upload a leaf image file.', 400);
  }

  const farm = await getOwnedFarm(farmId, userId);

  const mlResult = await predictDiseaseFromML(
    file.buffer,
    file.originalname,
    file.mimetype
  );

  await fs.mkdir(DISEASE_UPLOAD_DIR, { recursive: true });
  const ext = MIME_TO_EXT[String(file.mimetype).toLowerCase()] || '.jpg';
  const storedFileName = `${crypto.randomUUID()}${ext}`;
  const storedPath = path.join(DISEASE_UPLOAD_DIR, storedFileName);
  await fs.writeFile(storedPath, file.buffer);

  let prediction;
  try {
    prediction = await DiseasePrediction.create({
      userId,
      farmId: farm._id,
      imageFileName: storedFileName,
      imageMimeType: file.mimetype,
      imageSizeBytes: file.size || file.buffer.length,
      predictedCrop: mlResult.predictedCrop,
      predictedDisease: mlResult.predictedDisease,
      rawLabel: mlResult.rawLabel || '',
      confidence: mlResult.confidence,
      alternatives: Array.isArray(mlResult.alternatives) ? mlResult.alternatives : [],
      isUncertain: Boolean(mlResult.isUncertain),
      confidenceThreshold: mlResult.confidenceThreshold ?? 0.6,
      modelVersion: mlResult.modelVersion || 'unknown',
      advisory: mlResult.advisory,
    });
  } catch (err) {
    await fs.unlink(storedPath).catch(() => {});
    throw err;
  }

  const populated = await DiseasePrediction.findById(prediction._id).populate(
    'farmId',
    'farmName village district state'
  );

  return {
    prediction: populated,
    farm,
  };
}

export async function getDiseaseHistory(userId, farmId = null) {
  const filter = { userId };
  if (farmId) {
    const farm = await getOwnedFarm(farmId, userId);
    filter.farmId = farm._id;
  }

  return DiseasePrediction.find(filter)
    .populate('farmId', 'farmName village district state')
    .sort({ createdAt: -1 })
    .limit(50);
}

export async function getProtectedDiseaseImage(predictionId, userId) {
  if (!mongoose.isValidObjectId(predictionId)) {
    throw new AppError('Invalid prediction ID format.', 400);
  }

  const record = await DiseasePrediction.findById(predictionId);
  if (!record) {
    throw new AppError('Disease prediction record not found.', 404);
  }

  if (!record.userId.equals(userId)) {
    throw new AppError('Access denied: you do not own this leaf image.', 403);
  }

  const safeName = path.basename(record.imageFileName);
  const fullPath = path.join(DISEASE_UPLOAD_DIR, safeName);
  try {
    await fs.access(fullPath);
  } catch {
    throw new AppError('Stored leaf image is no longer available.', 404);
  }

  return {
    filePath: fullPath,
    mimeType: record.imageMimeType,
  };
}
