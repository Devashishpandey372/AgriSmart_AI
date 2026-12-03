import * as weatherService from '../services/weatherService.js';
import AppError from '../utils/AppError.js';

export async function geocodeLocation(req, res, next) {
  try {
    const locations = await weatherService.geocodeLocation(req.query.query);
    res.status(200).json({
      success: true,
      locations,
    });
  } catch (error) {
    next(error);
  }
}

export async function saveCoordinates(req, res, next) {
  try {
    const farm = await weatherService.saveFarmCoordinates(req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: 'Farm coordinates saved successfully.',
      farm,
    });
  } catch (error) {
    next(error);
  }
}

export async function getCurrentWeather(req, res, next) {
  try {
    const { farmId, refresh } = req.query;
    if (!farmId) {
      return next(new AppError('farmId query parameter is required.', 400));
    }
    const data = await weatherService.getWeatherForFarm(req.user._id, farmId, {
      forceRefresh: refresh === 'true',
    });
    return res.status(200).json({
      success: true,
      farm: data.farm,
      locationLabel: data.locationLabel,
      coordinates: data.coordinates,
      timezone: data.timezone,
      current: data.current,
      lastUpdated: data.lastUpdated,
      cached: data.cached,
      source: data.source,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getWeatherForecast(req, res, next) {
  try {
    const { farmId, refresh } = req.query;
    if (!farmId) {
      return next(new AppError('farmId query parameter is required.', 400));
    }
    const data = await weatherService.getWeatherForFarm(req.user._id, farmId, {
      forceRefresh: refresh === 'true',
    });
    return res.status(200).json({
      success: true,
      farm: data.farm,
      locationLabel: data.locationLabel,
      coordinates: data.coordinates,
      timezone: data.timezone,
      current: data.current,
      hourly: data.hourly,
      daily: data.daily,
      lastUpdated: data.lastUpdated,
      cached: data.cached,
      source: data.source,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getWeatherAdvisory(req, res, next) {
  try {
    const { farmId, refresh } = req.query;
    if (!farmId) {
      return next(new AppError('farmId query parameter is required.', 400));
    }
    const data = await weatherService.getWeatherForFarm(req.user._id, farmId, {
      forceRefresh: refresh === 'true',
    });
    const advisories = weatherService.buildWeatherAdvisories(data);
    return res.status(200).json({
      success: true,
      farm: data.farm,
      locationLabel: data.locationLabel,
      current: data.current,
      daily: data.daily,
      advisories,
      lastUpdated: data.lastUpdated,
      cached: data.cached,
      source: data.source,
    });
  } catch (error) {
    return next(error);
  }
}
