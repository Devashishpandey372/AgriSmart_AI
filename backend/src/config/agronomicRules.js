/**
 * Documented, configurable agronomic reference profiles for Phase 4 advisories.
 *
 * Crop N, P, K, pH, and seasonal rainfall ranges (25th-75th percentile & mean)
 * are computed directly from ml-service/datasets/Crop_recommendation.csv (2,200 rows).
 * Water demand tiers are categorized from dataset mean seasonal rainfall:
 *   - high: mean rainfall >= 150 mm
 *   - moderate: mean rainfall 80 - 149.9 mm
 *   - low: mean rainfall < 80 mm
 */

export const CROP_PROFILES = {
  apple: {
    displayName: 'Apple',
    waterDemand: 'moderate',
    N: { q25: 10.0, q75: 30.0, mean: 20.8 },
    P: { q25: 126.8, q75: 141.0, mean: 134.2 },
    K: { q25: 197.0, q75: 203.0, mean: 199.9 },
    ph: { q25: 5.7, q75: 6.1, mean: 5.9 },
    rainfallMean: 112.7,
  },
  banana: {
    displayName: 'Banana',
    waterDemand: 'moderate',
    N: { q25: 92.0, q75: 108.2, mean: 100.2 },
    P: { q25: 75.0, q75: 88.0, mean: 82.0 },
    K: { q25: 47.0, q75: 53.0, mean: 50.0 },
    ph: { q25: 5.7, q75: 6.2, mean: 6.0 },
    rainfallMean: 104.6,
  },
  blackgram: {
    displayName: 'Black Gram',
    waterDemand: 'low',
    N: { q25: 28.8, q75: 52.0, mean: 40.0 },
    P: { q25: 62.0, q75: 74.0, mean: 67.5 },
    K: { q25: 16.8, q75: 22.0, mean: 19.2 },
    ph: { q25: 6.8, q75: 7.4, mean: 7.1 },
    rainfallMean: 67.9,
  },
  chickpea: {
    displayName: 'Chickpea',
    waterDemand: 'moderate',
    N: { q25: 30.0, q75: 52.0, mean: 40.1 },
    P: { q25: 61.0, q75: 74.0, mean: 67.8 },
    K: { q25: 77.0, q75: 83.0, mean: 79.9 },
    ph: { q25: 6.6, q75: 7.9, mean: 7.3 },
    rainfallMean: 80.1,
  },
  coconut: {
    displayName: 'Coconut',
    waterDemand: 'high',
    N: { q25: 13.8, q75: 31.0, mean: 22.0 },
    P: { q25: 9.8, q75: 24.2, mean: 16.9 },
    K: { q25: 29.0, q75: 33.0, mean: 30.6 },
    ph: { q25: 5.7, q75: 6.2, mean: 6.0 },
    rainfallMean: 175.7,
  },
  coffee: {
    displayName: 'Coffee',
    waterDemand: 'high',
    N: { q25: 89.0, q75: 112.0, mean: 101.2 },
    P: { q25: 23.0, q75: 34.2, mean: 28.7 },
    K: { q25: 27.0, q75: 33.0, mean: 29.9 },
    ph: { q25: 6.4, q75: 7.1, mean: 6.8 },
    rainfallMean: 158.1,
  },
  cotton: {
    displayName: 'Cotton',
    waterDemand: 'moderate',
    N: { q25: 107.8, q75: 127.5, mean: 117.8 },
    P: { q25: 40.0, q75: 52.0, mean: 46.2 },
    K: { q25: 17.0, q75: 22.0, mean: 19.6 },
    ph: { q25: 6.4, q75: 7.4, mean: 6.9 },
    rainfallMean: 80.4,
  },
  grapes: {
    displayName: 'Grapes',
    waterDemand: 'low',
    N: { q25: 11.8, q75: 35.0, mean: 23.2 },
    P: { q25: 125.8, q75: 139.0, mean: 132.5 },
    K: { q25: 197.0, q75: 203.0, mean: 200.1 },
    ph: { q25: 5.8, q75: 6.3, mean: 6.0 },
    rainfallMean: 69.6,
  },
  jute: {
    displayName: 'Jute',
    waterDemand: 'high',
    N: { q25: 70.0, q75: 88.2, mean: 78.4 },
    P: { q25: 41.0, q75: 53.2, mean: 46.9 },
    K: { q25: 37.0, q75: 43.0, mean: 40.0 },
    ph: { q25: 6.3, q75: 7.1, mean: 6.7 },
    rainfallMean: 174.8,
  },
  kidneybeans: {
    displayName: 'Kidney Beans',
    waterDemand: 'moderate',
    N: { q25: 11.8, q75: 28.0, mean: 20.8 },
    P: { q25: 61.0, q75: 74.0, mean: 67.5 },
    K: { q25: 17.0, q75: 22.2, mean: 20.1 },
    ph: { q25: 5.6, q75: 5.9, mean: 5.7 },
    rainfallMean: 105.9,
  },
  lentil: {
    displayName: 'Lentil',
    waterDemand: 'low',
    N: { q25: 9.0, q75: 29.2, mean: 18.8 },
    P: { q25: 61.8, q75: 75.0, mean: 68.4 },
    K: { q25: 17.0, q75: 22.0, mean: 19.4 },
    ph: { q25: 6.5, q75: 7.4, mean: 6.9 },
    rainfallMean: 45.7,
  },
  maize: {
    displayName: 'Maize',
    waterDemand: 'moderate',
    N: { q25: 67.8, q75: 87.0, mean: 77.8 },
    P: { q25: 42.8, q75: 56.0, mean: 48.4 },
    K: { q25: 17.0, q75: 22.0, mean: 19.8 },
    ph: { q25: 5.9, q75: 6.6, mean: 6.2 },
    rainfallMean: 84.8,
  },
  mango: {
    displayName: 'Mango',
    waterDemand: 'moderate',
    N: { q25: 9.0, q75: 30.2, mean: 20.1 },
    P: { q25: 19.8, q75: 35.0, mean: 27.2 },
    K: { q25: 27.0, q75: 32.0, mean: 29.9 },
    ph: { q25: 5.2, q75: 6.4, mean: 5.8 },
    rainfallMean: 94.7,
  },
  mothbeans: {
    displayName: 'Moth Beans',
    waterDemand: 'low',
    N: { q25: 11.0, q75: 30.2, mean: 21.4 },
    P: { q25: 42.8, q75: 55.0, mean: 48.0 },
    K: { q25: 18.0, q75: 23.0, mean: 20.2 },
    ph: { q25: 5.4, q75: 8.4, mean: 6.8 },
    rainfallMean: 51.2,
  },
  mungbean: {
    displayName: 'Mung Bean',
    waterDemand: 'low',
    N: { q25: 10.0, q75: 31.0, mean: 21.0 },
    P: { q25: 40.0, q75: 54.2, mean: 47.3 },
    K: { q25: 17.0, q75: 22.0, mean: 19.9 },
    ph: { q25: 6.5, q75: 7.0, mean: 6.7 },
    rainfallMean: 48.4,
  },
  muskmelon: {
    displayName: 'Muskmelon',
    waterDemand: 'low',
    N: { q25: 89.0, q75: 111.0, mean: 100.3 },
    P: { q25: 12.0, q75: 25.0, mean: 17.7 },
    K: { q25: 47.0, q75: 52.2, mean: 50.1 },
    ph: { q25: 6.2, q75: 6.6, mean: 6.4 },
    rainfallMean: 24.7,
  },
  orange: {
    displayName: 'Orange',
    waterDemand: 'moderate',
    N: { q25: 9.0, q75: 31.0, mean: 19.6 },
    P: { q25: 9.0, q75: 23.0, mean: 16.6 },
    K: { q25: 8.0, q75: 12.2, mean: 10.0 },
    ph: { q25: 6.5, q75: 7.5, mean: 7.0 },
    rainfallMean: 110.5,
  },
  papaya: {
    displayName: 'Papaya',
    waterDemand: 'moderate',
    N: { q25: 39.0, q75: 59.2, mean: 49.9 },
    P: { q25: 54.0, q75: 65.0, mean: 59.0 },
    K: { q25: 47.0, q75: 52.0, mean: 50.0 },
    ph: { q25: 6.6, q75: 6.8, mean: 6.7 },
    rainfallMean: 142.6,
  },
  pigeonpeas: {
    displayName: 'Pigeon Peas',
    waterDemand: 'moderate',
    N: { q25: 10.0, q75: 30.2, mean: 20.7 },
    P: { q25: 61.0, q75: 73.2, mean: 67.7 },
    K: { q25: 18.0, q75: 23.0, mean: 20.3 },
    ph: { q25: 5.0, q75: 6.4, mean: 5.8 },
    rainfallMean: 149.5,
  },
  pomegranate: {
    displayName: 'Pomegranate',
    waterDemand: 'moderate',
    N: { q25: 8.0, q75: 29.2, mean: 18.9 },
    P: { q25: 13.0, q75: 25.0, mean: 18.8 },
    K: { q25: 38.0, q75: 43.0, mean: 40.2 },
    ph: { q25: 6.0, q75: 6.9, mean: 6.4 },
    rainfallMean: 107.5,
  },
  rice: {
    displayName: 'Rice',
    waterDemand: 'high',
    N: { q25: 69.0, q75: 91.0, mean: 79.9 },
    P: { q25: 41.0, q75: 54.2, mean: 47.6 },
    K: { q25: 38.0, q75: 42.0, mean: 39.9 },
    ph: { q25: 5.9, q75: 7.0, mean: 6.4 },
    rainfallMean: 236.2,
  },
  watermelon: {
    displayName: 'Watermelon',
    waterDemand: 'low',
    N: { q25: 89.0, q75: 110.0, mean: 99.4 },
    P: { q25: 10.0, q75: 23.0, mean: 17.0 },
    K: { q25: 47.0, q75: 53.0, mean: 50.2 },
    ph: { q25: 6.3, q75: 6.8, mean: 6.5 },
    rainfallMean: 50.8,
  },
};

export const AGRONOMIC_SOURCES = [
  {
    title: 'ICAR & Dept. of Agriculture & Farmers Welfare — Soil Health Card Guidelines',
    scope: 'Soil pH interpretation, nutrient availability principles, and lab soil-testing guidance.',
  },
  {
    title: 'FAO — Plant Nutrition for Food Security: Integrated Nutrient Management',
    scope: 'Role of N, P, K macronutrients and pH impact on nutrient uptake.',
  },
  {
    title: 'AgriSmart AI Crop Dataset Reference Profiles (Crop_recommendation.csv, n=2,200)',
    scope: 'Observed 25th–75th percentile N, P, K, pH, and rainfall profiles for 22 crops.',
  },
  {
    title: 'Open-Meteo Weather & Geocoding API (https://open-meteo.com/en/docs)',
    scope: 'Live temperature, humidity, wind speed, precipitation, and 7-day forecast.',
  },
];

export function normalizeCropKey(cropName) {
  return String(cropName || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

export function getCropProfile(cropName) {
  const key = normalizeCropKey(cropName);
  return CROP_PROFILES[key] || null;
}
