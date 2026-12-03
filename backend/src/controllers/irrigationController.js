import * as irrigationService from '../services/irrigationService.js';
import AppError from '../utils/AppError.js';

export async function getIrrigationAdvisory(req, res, next) {
  try {
    const { farmId, crop } = req.body;
    if (!farmId) {
      return next(new AppError('farmId is required.', 400));
    }
    const result = await irrigationService.generateIrrigationAdvisory(req.user._id, {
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

export async function getIrrigationHistory(req, res, next) {
  try {
    const history = await irrigationService.getIrrigationHistory(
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
