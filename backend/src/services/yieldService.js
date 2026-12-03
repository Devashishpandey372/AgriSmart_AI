import YieldPrediction from '../models/YieldPrediction.js';
import AppError from '../utils/AppError.js';
import { getOwnedFarm } from './farmService.js';
import { predictYieldFromML } from './mlClientService.js';

const ACRE_TO_HECTARE = 0.404686;

export async function predictYieldForFarm(userId, payload) {
  const farm = await getOwnedFarm(payload.farmId, userId);

  let areaHectares = payload.areaHectares !== undefined && payload.areaHectares !== ''
    ? Number(payload.areaHectares)
    : farm.areaUnit === 'hectare'
    ? Number(farm.area)
    : Number(farm.area) * ACRE_TO_HECTARE;

  areaHectares = Number(areaHectares.toFixed(4));
  if (!Number.isFinite(areaHectares) || areaHectares <= 0) {
    throw new AppError('Farm area in hectares must be greater than 0.', 400);
  }

  const stateToUse = String(payload.state || farm.state || '').trim();
  if (!stateToUse) {
    throw new AppError('State is required for yield prediction.', 400);
  }

  const mlResult = await predictYieldFromML({
    crop: payload.crop,
    season: payload.season,
    state: stateToUse,
    areaHectares,
    annualRainfall: payload.annualRainfall,
    fertilizerKgPerHectare: payload.fertilizerKgPerHectare,
    pesticideKgPerHectare: payload.pesticideKgPerHectare,
  });

  const prediction = await YieldPrediction.create({
    userId,
    farmId: farm._id,
    crop: mlResult.inputSummary?.crop || String(payload.crop).trim(),
    season: mlResult.inputSummary?.season || String(payload.season).trim(),
    state: mlResult.inputSummary?.state || stateToUse,
    areaHectares,
    annualRainfall: Number(payload.annualRainfall),
    fertilizerKgPerHectare: mlResult.inputSummary?.fertilizerKgPerHectare ?? null,
    pesticideKgPerHectare: mlResult.inputSummary?.pesticideKgPerHectare ?? null,
    predictedYieldPerHectare: mlResult.predictedYieldPerHectare,
    estimatedTotalProduction: mlResult.estimatedTotalProduction,
    yieldUnit: mlResult.yieldUnit || 'tonnes/hectare',
    productionUnit: mlResult.productionUnit || 'tonnes',
    modelVersion: mlResult.modelVersion || 'unknown',
    inputSummary: mlResult.inputSummary || {},
    limitations: Array.isArray(mlResult.limitations) ? mlResult.limitations : [],
  });

  const populated = await YieldPrediction.findById(prediction._id).populate(
    'farmId',
    'farmName village district state area areaUnit'
  );

  return {
    prediction: populated,
    farm,
  };
}

export async function getYieldHistory(userId, farmId = null) {
  const filter = { userId };
  if (farmId) {
    const farm = await getOwnedFarm(farmId, userId);
    filter.farmId = farm._id;
  }

  return YieldPrediction.find(filter)
    .populate('farmId', 'farmName village district state area areaUnit')
    .sort({ createdAt: -1 })
    .limit(50);
}
