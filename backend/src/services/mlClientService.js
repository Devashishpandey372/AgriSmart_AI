import axios from 'axios';
import env from '../config/env.js';
import AppError from '../utils/AppError.js';

const mlHttp = axios.create({
  baseURL: env.mlServiceUrl,
  timeout: 10000,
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
    if (error instanceof AppError) {
      throw error;
    }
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
