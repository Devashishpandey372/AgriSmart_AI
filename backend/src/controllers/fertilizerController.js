import * as fertilizerService from '../services/fertilizerService.js';
import AppError from '../utils/AppError.js';

export async function getFertilizerAdvisory(req, res, next) {
  try {
    const { farmId, crop } = req.body;
    if (!farmId) {
      return next(new AppError('farmId is required.', 400));
    }
    const result = await fertilizerService.generateFertilizerAdvisory(req.user._id, {
      farmId,
      crop,
    });
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getFertilizerHistory(req, res, next) {
  try {
    const history = await fertilizerService.getFertilizerHistory(
      req.user._id,
      req.query.farmId || null
    );
    return res.status(200).json({
      success: true,
      history,
    });
  } catch (error) {
    return next(error);
  }
}
