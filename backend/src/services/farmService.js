import mongoose from 'mongoose';
import Farm from '../models/Farm.js';
import AppError from '../utils/AppError.js';

const HECTARE_TO_ACRE = 2.47105;
const ACRE_TO_HECTARE = 0.404686;

const ALLOWED_FARM_FIELDS = [
  'farmName',
  'location',
  'village',
  'district',
  'state',
  'pinCode',
  'area',
  'areaUnit',
  'soilType',
  'previousCrop',
  'currentCrop',
  'irrigationAvailable',
];

function computeFarmSummary(farms) {
  let totalAreaAcres = 0;
  const locationSet = new Set();

  for (const farm of farms) {
    const areaVal = Number(farm.area) || 0;
    totalAreaAcres += farm.areaUnit === 'hectare' ? areaVal * HECTARE_TO_ACRE : areaVal;
    if (farm.village && farm.district) {
      locationSet.add(`${farm.village}, ${farm.district}`);
    }
  }

  const roundedAcres = Number(totalAreaAcres.toFixed(2));
  const roundedHectares = Number((totalAreaAcres * ACRE_TO_HECTARE).toFixed(2));

  return {
    totalFarms: farms.length,
    totalAreaAcres: roundedAcres,
    totalAreaHectares: roundedHectares,
    locations: Array.from(locationSet),
  };
}

export async function listUserFarms(userId) {
  const farms = await Farm.find({ userId }).sort({ createdAt: -1 });
  return {
    farms,
    summary: computeFarmSummary(farms),
  };
}

export async function createFarm(userId, payload) {
  const farmData = { userId };
  for (const field of ALLOWED_FARM_FIELDS) {
    if (payload[field] !== undefined) {
      farmData[field] =
        typeof payload[field] === 'string' ? payload[field].trim() : payload[field];
    }
  }
  farmData.area = Number(farmData.area);

  const farm = await Farm.create(farmData);
  return farm;
}

export async function getOwnedFarm(farmId, userId) {
  if (!mongoose.isValidObjectId(farmId)) {
    throw new AppError('Invalid farm ID format.', 400);
  }

  const farm = await Farm.findById(farmId);
  if (!farm) {
    throw new AppError('Farm not found.', 404);
  }

  if (!farm.userId.equals(userId)) {
    throw new AppError('Access denied: you do not own this farm record.', 403);
  }

  return farm;
}

export async function updateOwnedFarm(farmId, userId, updates) {
  const farm = await getOwnedFarm(farmId, userId);

  for (const field of ALLOWED_FARM_FIELDS) {
    if (updates[field] !== undefined) {
      farm[field] =
        field === 'area'
          ? Number(updates[field])
          : typeof updates[field] === 'string'
          ? updates[field].trim()
          : updates[field];
    }
  }

  await farm.save();
  return farm;
}

export async function deleteOwnedFarm(farmId, userId) {
  const farm = await getOwnedFarm(farmId, userId);
  await farm.deleteOne();
  return { deletedId: farm._id };
}
