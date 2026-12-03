import axios from 'axios';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';

const mlHttp = axios.create({
  baseURL: env.mlServiceUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function handleMlError(error, contextMessage) {
  if (error.response) {
    const status = error.response.status;
    const detail = error.response.data?.detail || error.response.data?.message;
    if (status === 422 || status === 400) {
      throw new AppError(
        detail || 'Invalid parameters sent to ML service.',
        400
      );
    }
    throw new AppError(
      detail || `${contextMessage} (ML service responded with ${status})`,
      503
    );
  }

  throw new AppError(
    `${contextMessage}: Python ML service is currently unavailable. Please start ml-service and try again.`,
    503
  );
}

export async function predictCropFromML(params) {
  try {
    const response = await mlHttp.post('/predict-crop', {
      N: Number(params.nitrogen),
      P: Number(params.phosphorus),
      K: Number(params.potassium),
      temperature: Number(params.temperature),
      humidity: Number(params.humidity),
      ph: Number(params.ph),
      rainfall: Number(params.rainfall),
    });

    const data = response.data;
    if (!data?.success || !data?.recommendedCrop || typeof data.confidence !== 'number') {
      throw new AppError('Unexpected response format from ML service.', 503);
    }

    return {
      recommendedCrop: data.recommendedCrop,
      confidence: data.confidence,
      alternatives: Array.isArray(data.alternatives) ? data.alternatives : [],
      modelVersion: data.modelVersion || 'unknown',
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    handleMlError(error, 'Unable to generate crop recommendation');
  }
}

export async function getCropModelInfoFromML() {
  try {
    const response = await mlHttp.get('/model-info');
    return response.data;
  } catch (error) {
    handleMlError(error, 'Unable to fetch ML model information');
  }
}

export async function predictDiseaseFromML(fileBuffer, originalName, mimeType) {
  const formData = new FormData();
  const blob = new Blob([fileBuffer], { type: mimeType || 'image/jpeg' });
  formData.append('image', blob, originalName || 'leaf.jpg');

  let response;
  try {
    response = await fetch(`${env.mlServiceUrl}/predict-disease`, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new AppError(
      'Unable to analyze leaf disease: Python ML service is currently unavailable. Please start ml-service and try again.',
      503
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new AppError('Unexpected response from ML disease service.', 503);
  }

  if (!response.ok) {
    const detail = data?.detail || data?.message || 'ML disease prediction failed.';
    if (response.status === 400 || response.status === 422) {
      throw new AppError(detail, 400);
    }
    throw new AppError(detail, 503);
  }

  if (!data?.success || !data?.predictedDisease || typeof data.confidence !== 'number') {
    throw new AppError('Unexpected prediction format from ML disease service.', 503);
  }

  return data;
}

export async function getDiseaseModelInfoFromML() {
  try {
    const response = await mlHttp.get('/disease-model-info');
    return response.data;
  } catch (error) {
    handleMlError(error, 'Unable to fetch disease detection model info');
  }
}

export async function predictYieldFromML(payload) {
  try {
    const response = await mlHttp.post('/predict-yield', {
      crop: String(payload.crop).trim(),
      season: String(payload.season).trim(),
      state: String(payload.state).trim(),
      areaHectares: Number(payload.areaHectares),
      annualRainfall: Number(payload.annualRainfall),
      ...(payload.fertilizerKgPerHectare !== null &&
      payload.fertilizerKgPerHectare !== undefined &&
      payload.fertilizerKgPerHectare !== ''
        ? { fertilizerKgPerHectare: Number(payload.fertilizerKgPerHectare) }
        : {}),
      ...(payload.pesticideKgPerHectare !== null &&
      payload.pesticideKgPerHectare !== undefined &&
      payload.pesticideKgPerHectare !== ''
        ? { pesticideKgPerHectare: Number(payload.pesticideKgPerHectare) }
        : {}),
    });

    const data = response.data;
    if (
      !data?.success ||
      typeof data.predictedYieldPerHectare !== 'number' ||
      typeof data.estimatedTotalProduction !== 'number'
    ) {
      throw new AppError('Unexpected response format from ML yield service.', 503);
    }

    return data;
  } catch (error) {
    if (error instanceof AppError) throw error;
    handleMlError(error, 'Unable to predict crop yield');
  }
}

export async function getYieldModelInfoFromML() {
  try {
    const response = await mlHttp.get('/yield-model-info');
    return response.data;
  } catch (error) {
    handleMlError(error, 'Unable to fetch yield prediction model info');
  }
}
