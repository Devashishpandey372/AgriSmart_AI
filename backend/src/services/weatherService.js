import axios from 'axios';
import env from '../config/env.js';
import WeatherCache from '../models/WeatherCache.js';
import AppError from '../utils/AppError.js';
import { getOwnedFarm } from './farmService.js';

const weatherHttp = axios.create({
  timeout: 8000,
});

const WMO_WEATHER_MAP = {
  0: { label: 'Clear sky', icon: 'clear' },
  1: { label: 'Mainly clear', icon: 'partly-cloudy' },
  2: { label: 'Partly cloudy', icon: 'partly-cloudy' },
  3: { label: 'Overcast', icon: 'cloudy' },
  45: { label: 'Foggy', icon: 'fog' },
  48: { label: 'Depositing rime fog', icon: 'fog' },
  51: { label: 'Light drizzle', icon: 'drizzle' },
  53: { label: 'Moderate drizzle', icon: 'drizzle' },
  55: { label: 'Dense drizzle', icon: 'drizzle' },
  56: { label: 'Light freezing drizzle', icon: 'drizzle' },
  57: { label: 'Dense freezing drizzle', icon: 'drizzle' },
  61: { label: 'Slight rain', icon: 'rain' },
  63: { label: 'Moderate rain', icon: 'rain' },
  65: { label: 'Heavy rain', icon: 'rain' },
  66: { label: 'Light freezing rain', icon: 'rain' },
  67: { label: 'Heavy freezing rain', icon: 'rain' },
  71: { label: 'Slight snow fall', icon: 'snow' },
  73: { label: 'Moderate snow fall', icon: 'snow' },
  75: { label: 'Heavy snow fall', icon: 'snow' },
  77: { label: 'Snow grains', icon: 'snow' },
  80: { label: 'Slight rain showers', icon: 'rain' },
  81: { label: 'Moderate rain showers', icon: 'rain' },
  82: { label: 'Violent rain showers', icon: 'rain' },
  85: { label: 'Slight snow showers', icon: 'snow' },
  86: { label: 'Heavy snow showers', icon: 'snow' },
  95: { label: 'Thunderstorm', icon: 'thunderstorm' },
  96: { label: 'Thunderstorm with slight hail', icon: 'thunderstorm' },
  99: { label: 'Thunderstorm with heavy hail', icon: 'thunderstorm' },
};

export function decodeWeatherCode(code) {
  return WMO_WEATHER_MAP[Number(code)] || { label: 'Variable conditions', icon: 'partly-cloudy' };
}

function validateCoordinates(lat, lng) {
  if (
    lat === null ||
    lat === undefined ||
    lat === '' ||
    lng === null ||
    lng === undefined ||
    lng === ''
  ) {
    throw new AppError(
      'This farm does not have latitude and longitude saved yet. Search and save the farm location first.',
      400,
      null,
      'MISSING_COORDINATES'
    );
  }
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (
    typeof lat === 'boolean' ||
    typeof lng === 'boolean' ||
    !Number.isFinite(numLat) ||
    !Number.isFinite(numLng) ||
    numLat < -90 ||
    numLat > 90 ||
    numLng < -180 ||
    numLng > 180
  ) {
    throw new AppError(
      'Invalid farm coordinates stored. Please update the farm latitude and longitude.',
      400,
      null,
      'INVALID_COORDINATES'
    );
  }
  return { latitude: numLat, longitude: numLng };
}

export async function geocodeLocation(query) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) {
    throw new AppError('Enter at least 2 characters to search for a location.', 400);
  }

  try {
    const response = await weatherHttp.get(`${env.geocodingApiUrl}/search`, {
      params: {
        name: trimmed,
        count: 6,
        language: 'en',
        format: 'json',
      },
    });

    const results = Array.isArray(response.data?.results) ? response.data.results : [];
    return results.map((item) => ({
      id: item.id,
      name: item.name,
      admin1: item.admin1 || '',
      admin2: item.admin2 || '',
      country: item.country || '',
      latitude: item.latitude,
      longitude: item.longitude,
      displayName: [item.name, item.admin2, item.admin1, item.country]
        .filter(Boolean)
        .join(', '),
    }));
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      'Unable to reach Open-Meteo location search right now. Please try again shortly.',
      503,
      null,
      'GEOCODING_UNAVAILABLE'
    );
  }
}

export async function saveFarmCoordinates(
  userId,
  { farmId, latitude, longitude, resolvedLocationName = '' }
) {
  const farm = await getOwnedFarm(farmId, userId);
  const coords = validateCoordinates(latitude, longitude);

  farm.latitude = coords.latitude;
  farm.longitude = coords.longitude;
  if (resolvedLocationName) {
    farm.resolvedLocationName = String(resolvedLocationName).trim();
  }
  await farm.save();

  // Clear old cache when coordinates change
  await WeatherCache.deleteOne({ farmId: farm._id });

  return farm;
}

function normalizeOpenMeteoResponse(raw, farm, coords) {
  const currentRaw = raw?.current || {};
  const hourlyRaw = raw?.hourly || {};
  const dailyRaw = raw?.daily || {};

  if (currentRaw.temperature_2m === undefined || !Array.isArray(dailyRaw.time)) {
    throw new AppError(
      'Weather service returned an incomplete forecast response.',
      503,
      null,
      'WEATHER_UNAVAILABLE'
    );
  }

  const currentDecoded = decodeWeatherCode(currentRaw.weather_code);
  const current = {
    temperature: currentRaw.temperature_2m,
    apparentTemperature: currentRaw.apparent_temperature ?? null,
    humidity: currentRaw.relative_humidity_2m ?? null,
    precipitation: currentRaw.precipitation ?? 0,
    rain: currentRaw.rain ?? 0,
    windSpeed: currentRaw.wind_speed_10m ?? 0,
    weatherCode: currentRaw.weather_code,
    condition: currentDecoded.label,
    icon: currentDecoded.icon,
    observationTime: currentRaw.time || new Date().toISOString(),
  };

  // Next 24 hourly slices starting from current hour or first 24 entries
  const hourly = [];
  const totalHourly = Array.isArray(hourlyRaw.time) ? hourlyRaw.time.length : 0;
  const nowIsoPrefix = String(current.observationTime).slice(0, 13);
  let startIdx = hourlyRaw.time?.findIndex((t) => String(t).slice(0, 13) >= nowIsoPrefix) ?? 0;
  if (startIdx < 0) startIdx = 0;

  for (let i = startIdx; i < Math.min(startIdx + 24, totalHourly); i += 1) {
    const decoded = decodeWeatherCode(hourlyRaw.weather_code?.[i]);
    hourly.push({
      time: hourlyRaw.time[i],
      temperature: hourlyRaw.temperature_2m?.[i] ?? null,
      humidity: hourlyRaw.relative_humidity_2m?.[i] ?? null,
      precipitationProbability: hourlyRaw.precipitation_probability?.[i] ?? null,
      precipitation: hourlyRaw.precipitation?.[i] ?? 0,
      windSpeed: hourlyRaw.wind_speed_10m?.[i] ?? null,
      weatherCode: hourlyRaw.weather_code?.[i] ?? 0,
      condition: decoded.label,
      icon: decoded.icon,
    });
  }

  const daily = [];
  for (let i = 0; i < dailyRaw.time.length; i += 1) {
    const decoded = decodeWeatherCode(dailyRaw.weather_code?.[i]);
    daily.push({
      date: dailyRaw.time[i],
      tempMax: dailyRaw.temperature_2m_max?.[i] ?? null,
      tempMin: dailyRaw.temperature_2m_min?.[i] ?? null,
      precipitationSum: dailyRaw.precipitation_sum?.[i] ?? 0,
      precipitationProbabilityMax: dailyRaw.precipitation_probability_max?.[i] ?? null,
      windSpeedMax: dailyRaw.wind_speed_10m_max?.[i] ?? null,
      weatherCode: dailyRaw.weather_code?.[i] ?? 0,
      condition: decoded.label,
      icon: decoded.icon,
    });
  }

  const locationLabel =
    farm.resolvedLocationName ||
    [farm.village, farm.district, farm.state].filter(Boolean).join(', ');

  return {
    locationLabel,
    coordinates: coords,
    timezone: raw.timezone || 'auto',
    current,
    hourly,
    daily,
  };
}

export async function getWeatherForFarm(userId, farmId, { forceRefresh = false } = {}) {
  const farm = await getOwnedFarm(farmId, userId);
  const coords = validateCoordinates(farm.latitude, farm.longitude);

  if (!forceRefresh) {
    const cached = await WeatherCache.findOne({ farmId: farm._id });
    if (
      cached &&
      cached.expiresAt > new Date() &&
      Math.abs(cached.latitude - coords.latitude) < 0.0001 &&
      Math.abs(cached.longitude - coords.longitude) < 0.0001
    ) {
      return {
        farm: {
          _id: farm._id,
          farmName: farm.farmName,
          village: farm.village,
          district: farm.district,
          state: farm.state,
          latitude: farm.latitude,
          longitude: farm.longitude,
          resolvedLocationName: farm.resolvedLocationName,
        },
        locationLabel: cached.locationLabel,
        coordinates: coords,
        timezone: cached.timezone,
        current: cached.current,
        hourly: cached.hourly,
        daily: cached.daily,
        lastUpdated: cached.fetchedAt,
        cached: true,
        source: 'Open-Meteo Weather API (cached)',
      };
    }
  }

  let rawData;
  try {
    const response = await weatherHttp.get(`${env.weatherApiUrl}/forecast`, {
      params: {
        latitude: coords.latitude,
        longitude: coords.longitude,
        current:
          'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m',
        hourly:
          'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m',
        daily:
          'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
        forecast_days: 7,
        timezone: 'auto',
      },
    });
    rawData = response.data;
  } catch (error) {
    throw new AppError(
      'Unable to reach Open-Meteo Weather API right now. Please try again later.',
      503,
      null,
      'WEATHER_UNAVAILABLE'
    );
  }

  const normalized = normalizeOpenMeteoResponse(rawData, farm, coords);
  const now = new Date();
  const ttlMs = env.weatherCacheTtlMinutes * 60 * 1000;
  const expiresAt = new Date(now.getTime() + ttlMs);

  await WeatherCache.findOneAndUpdate(
    { farmId: farm._id },
    {
      userId,
      farmId: farm._id,
      latitude: coords.latitude,
      longitude: coords.longitude,
      locationLabel: normalized.locationLabel,
      timezone: normalized.timezone,
      current: normalized.current,
      hourly: normalized.hourly,
      daily: normalized.daily,
      fetchedAt: now,
      expiresAt,
    },
    { upsert: true, new: true }
  );

  return {
    farm: {
      _id: farm._id,
      farmName: farm.farmName,
      village: farm.village,
      district: farm.district,
      state: farm.state,
      latitude: farm.latitude,
      longitude: farm.longitude,
      resolvedLocationName: farm.resolvedLocationName,
    },
    ...normalized,
    lastUpdated: now,
    cached: false,
    source: 'Open-Meteo Weather API',
  };
}

export function buildWeatherAdvisories(weatherData) {
  const alerts = [];
  const next48Hours = (weatherData.daily || []).slice(0, 2);
  const expectedRain48h = next48Hours.reduce(
    (sum, day) => sum + (Number(day.precipitationSum) || 0),
    0
  );
  const maxRainProb48h = Math.max(
    0,
    ...next48Hours.map((d) => Number(d.precipitationProbabilityMax) || 0)
  );
  const maxTemp48h = Math.max(
    Number(weatherData.current?.temperature) || -99,
    ...next48Hours.map((d) => Number(d.tempMax) || -99)
  );
  const minTemp48h = Math.min(
    Number(weatherData.current?.temperature) || 99,
    ...next48Hours.map((d) => Number(d.tempMin) || 99)
  );
  const maxWind48h = Math.max(
    Number(weatherData.current?.windSpeed) || 0,
    ...next48Hours.map((d) => Number(d.windSpeedMax) || 0)
  );

  if (expectedRain48h >= 10 || maxRainProb48h >= 65) {
    alerts.push({
      level: 'info',
      title: 'Rain Expected',
      message: `Forecast shows ~${expectedRain48h.toFixed(1)} mm rainfall over the next 48 hours (up to ${maxRainProb48h}% probability). Avoid unnecessary irrigation and check field drainage.`,
    });
  }

  if (maxTemp48h >= 35) {
    alerts.push({
      level: 'warning',
      title: 'High Temperature Alert',
      message: `Temperatures up to ${maxTemp48h.toFixed(1)} °C expected. Monitor crop leaves for moisture stress during afternoon hours.`,
    });
  }

  if (maxWind48h >= 28) {
    alerts.push({
      level: 'warning',
      title: 'Strong Wind Expected',
      message: `Wind gusts up to ${maxWind48h.toFixed(1)} km/h expected. Delay foliar spraying and protect young or tall crops where practical.`,
    });
  }

  if (minTemp48h <= 6) {
    alerts.push({
      level: 'warning',
      title: 'Cold Night Conditions',
      message: `Minimum temperatures around ${minTemp48h.toFixed(1)} °C expected. Monitor frost-sensitive seedlings.`,
    });
  }

  if (alerts.length === 0) {
    alerts.push({
      level: 'normal',
      title: 'Moderate Field Conditions',
      message:
        'No extreme rain, heat, or wind alerts detected over the next 48 hours. Continue routine field monitoring.',
    });
  }

  return alerts;
}
