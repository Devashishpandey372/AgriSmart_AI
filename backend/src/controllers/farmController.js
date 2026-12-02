import * as farmService from '../services/farmService.js';

export async function getFarms(req, res, next) {
  try {
    const result = await farmService.listUserFarms(req.user._id);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function createFarm(req, res, next) {
  try {
    const farm = await farmService.createFarm(req.user._id, req.body);
    res.status(201).json({
      success: true,
      message: 'Farm added successfully.',
      farm,
    });
  } catch (error) {
    next(error);
  }
}

export async function getFarmById(req, res, next) {
  try {
    const farm = await farmService.getOwnedFarm(req.params.id, req.user._id);
    res.status(200).json({
      success: true,
      farm,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateFarm(req, res, next) {
  try {
    const farm = await farmService.updateOwnedFarm(
      req.params.id,
      req.user._id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: 'Farm updated successfully.',
      farm,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteFarm(req, res, next) {
  try {
    const result = await farmService.deleteOwnedFarm(req.params.id, req.user._id);
    res.status(200).json({
      success: true,
      message: 'Farm deleted successfully.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}
