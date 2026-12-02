import * as soilService from '../services/soilService.js';

export async function createSoilRecord(req, res, next) {
  try {
    const result = await soilService.createSoilRecord(req.user._id, req.body);
    res.status(201).json({
      success: true,
      message: 'Soil parameters saved and analyzed.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMySoilRecords(req, res, next) {
  try {
    const records = await soilService.listUserSoilRecords(req.user._id);
    res.status(200).json({
      success: true,
      records,
    });
  } catch (error) {
    next(error);
  }
}

export async function getFarmSoilRecords(req, res, next) {
  try {
    const result = await soilService.listFarmSoilRecords(req.params.farmId, req.user._id);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getSoilRecordById(req, res, next) {
  try {
    const result = await soilService.getSoilRecordById(req.params.id, req.user._id);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
