import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export function getApiFieldErrors(error) {
  return error?.response?.data?.errors || {};
}

export async function fetchHealthStatus() {
  const response = await api.get('/health');
  return response.data;
}

// Authentication APIs
export async function registerUser(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await api.post('/auth/login', payload);
  return response.data;
}

export async function logoutUser() {
  const response = await api.post('/auth/logout');
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}

// Farmer Profile APIs
export async function fetchUserProfile() {
  const response = await api.get('/users/profile');
  return response.data;
}

export async function updateUserProfile(payload) {
  const response = await api.put('/users/profile', payload);
  return response.data;
}

// Farm Management APIs
export async function fetchFarms() {
  const response = await api.get('/farms');
  return response.data;
}

export async function createFarm(payload) {
  const response = await api.post('/farms', payload);
  return response.data;
}

export async function fetchFarmById(farmId) {
  const response = await api.get(`/farms/${farmId}`);
  return response.data;
}

export async function updateFarm(farmId, payload) {
  const response = await api.put(`/farms/${farmId}`, payload);
  return response.data;
}

export async function deleteFarm(farmId) {
  const response = await api.delete(`/farms/${farmId}`);
  return response.data;
}

// Soil Analysis APIs (Phase 3)
export async function createSoilRecord(payload) {
  const response = await api.post('/soil', payload);
  return response.data;
}

export async function fetchMySoilRecords() {
  const response = await api.get('/soil');
  return response.data;
}

export async function fetchFarmSoilRecords(farmId) {
  const response = await api.get(`/soil/${farmId}`);
  return response.data;
}

export async function fetchSoilRecordById(recordId) {
  const response = await api.get(`/soil/record/${recordId}`);
  return response.data;
}

// ML Crop Recommendation APIs (Phase 3)
export async function recommendCrop(payload) {
  const response = await api.post('/crop/recommend', payload, { timeout: 15000 });
  return response.data;
}

export async function fetchCropHistory() {
  const response = await api.get('/crop/history');
  return response.data;
}

export async function fetchFarmCropHistory(farmId) {
  const response = await api.get(`/crop/history/${farmId}`);
  return response.data;
}

export async function fetchCropModelInfo() {
  const response = await api.get('/crop/model-info');
  return response.data;
}

// Weather APIs (Phase 4)
export async function geocodeWeatherLocation(query) {
  const response = await api.get('/weather/geocode', { params: { query } });
  return response.data;
}

export async function saveFarmCoordinates(payload) {
  const response = await api.post('/weather/coordinates', payload);
  return response.data;
}

export async function fetchCurrentWeather(farmId, refresh = false) {
  const response = await api.get('/weather/current', {
    params: { farmId, ...(refresh ? { refresh: 'true' } : {}) },
  });
  return response.data;
}

export async function fetchWeatherForecast(farmId, refresh = false) {
  const response = await api.get('/weather/forecast', {
    params: { farmId, ...(refresh ? { refresh: 'true' } : {}) },
  });
  return response.data;
}

export async function fetchWeatherAdvisory(farmId, refresh = false) {
  const response = await api.get('/weather/advisory', {
    params: { farmId, ...(refresh ? { refresh: 'true' } : {}) },
  });
  return response.data;
}

// Fertilizer Advisory APIs (Phase 4)
export async function generateFertilizerAdvisory(payload) {
  const response = await api.post('/fertilizer/advisory', payload);
  return response.data;
}

export async function fetchFertilizerHistory(farmId = null) {
  const response = await api.get('/fertilizer/history', {
    params: farmId ? { farmId } : {},
  });
  return response.data;
}

// Irrigation Advisory APIs (Phase 4)
export async function generateIrrigationAdvisory(payload) {
  const response = await api.post('/irrigation/advisory', payload);
  return response.data;
}

export async function fetchIrrigationHistory(farmId = null) {
  const response = await api.get('/irrigation/history', {
    params: farmId ? { farmId } : {},
  });
  return response.data;
}

// Crop Disease Detection APIs (Phase 5)
export async function predictLeafDisease({ farmId, file }) {
  const formData = new FormData();
  formData.append('farmId', farmId);
  formData.append('image', file);
  const response = await api.post('/disease/predict', formData, {
    timeout: 25000,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function fetchDiseaseHistory(farmId = null) {
  const url = farmId ? `/disease/history/${farmId}` : '/disease/history';
  const response = await api.get(url);
  return response.data;
}

export async function fetchDiseaseModelInfo() {
  const response = await api.get('/disease/model-info');
  return response.data;
}

export async function predictCropYield(payload) {
  const response = await api.post('/yield/predict', payload);
  return response.data;
}

export async function fetchYieldHistory(farmId = null) {
  const url = farmId ? `/yield/history/${farmId}` : '/yield/history';
  const response = await api.get(url);
  return response.data;
}

export async function fetchYieldModelInfo() {
  const response = await api.get('/yield/model-info');
  return response.data;
}

export default api;
