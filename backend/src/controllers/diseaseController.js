import * as diseaseService from '../services/diseaseService.js';
import { getDiseaseModelInfoFromML } from '../services/mlClientService.js';

export async function predictDisease(req, res, next) {
  try {
    const result = await diseaseService.predictDiseaseForFarm(req.user._id, {
      farmId: req.body.farmId,
      file: req.file,
    });
    res.status(201).json({
      success: true,
      message: 'Leaf image analyzed successfully.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAllDiseaseHistory(req, res, next) {
  try {
    const predictions = await diseaseService.getDiseaseHistory(req.user._id);
    res.status(200).json({
      success: true,
      predictions,
    });
  } catch (error) {
    next(error);
  }
}

export async function getFarmDiseaseHistory(req, res, next) {
  try {
    const predictions = await diseaseService.getDiseaseHistory(
      req.user._id,
      req.params.farmId
    );
    res.status(200).json({
      success: true,
      predictions,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDiseaseModelInfo(_req, res, next) {
  try {
    const info = await getDiseaseModelInfoFromML();
    res.status(200).json(info);
  } catch (error) {
    next(error);
  }
}

export async function getDiseaseImage(req, res, next) {
  try {
    const { filePath, mimeType } = await diseaseService.getProtectedDiseaseImage(
      req.params.id,
      req.user._id
    );
    res.type(mimeType);
    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
}
