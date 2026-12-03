import AdvisoryHistory from '../models/AdvisoryHistory.js';
import CropPrediction from '../models/CropPrediction.js';
import { AGRONOMIC_SOURCES, getCropProfile } from '../config/agronomicRules.js';
import { getOwnedFarm } from './farmService.js';
import { getWeatherForFarm } from './weatherService.js';

const STANDARD_LIMITATIONS = [
  'AgriSmart AI does NOT use physical soil-moisture sensors and does not measure actual soil water content.',
  'This status is a weather- and crop-profile-based estimate, not an exact irrigation volume prescription.',
  'Always inspect root-zone soil moisture (5–10 cm depth) manually or with a field tensiometer before irrigating.',
];

export async function generateIrrigationAdvisory(userId, { farmId, crop }) {
  const farm = await getOwnedFarm(farmId, userId);

  let selectedCrop = crop ? String(crop).trim() : '';
  let cropSource = 'manual';

  if (!selectedCrop) {
    const latestPrediction = await CropPrediction.findOne({
      userId,
      farmId: farm._id,
    }).sort({ createdAt: -1 });

    if (latestPrediction?.recommendedCrop) {
      selectedCrop = latestPrediction.recommendedCrop;
      cropSource = 'prediction';
    } else if (farm.currentCrop) {
      selectedCrop = farm.currentCrop;
      cropSource = 'farm_current';
    } else {
      cropSource = 'none';
    }
  }

  let weatherData = null;
  let weatherError = null;
  try {
    weatherData = await getWeatherForFarm(userId, farm._id);
  } catch (err) {
    weatherError = err.message || 'Live weather data unavailable.';
  }

  const missingData = [];
  if (!weatherData) missingData.push('weather_data');
  if (!selectedCrop) missingData.push('crop_selection');

  const cropProfile = selectedCrop ? getCropProfile(selectedCrop) : null;

  if (missingData.length > 0) {
    const reasons = [];
    if (!weatherData) {
      reasons.push(weatherError || 'Farm weather coordinates or live forecast are unavailable.');
    }
    if (!selectedCrop) {
      reasons.push('No crop is selected or previously recommended for this farm.');
    }

    const insufficientResult = {
      farm: {
        _id: farm._id,
        farmName: farm.farmName,
        village: farm.village,
        district: farm.district,
        state: farm.state,
        irrigationAvailable: farm.irrigationAvailable,
      },
      selectedCrop: cropProfile?.displayName || selectedCrop || null,
      cropSource,
      cropWaterDemand: cropProfile?.waterDemand || null,
      irrigationStatus: 'Insufficient data',
      missingData,
      reason: reasons.join(' '),
      weatherSummary: weatherData
        ? {
            temperature: weatherData.current.temperature,
            humidity: weatherData.current.humidity,
            precipitation: weatherData.current.precipitation,
            windSpeed: weatherData.current.windSpeed,
            condition: weatherData.current.condition,
            lastUpdated: weatherData.lastUpdated,
          }
        : null,
      expectedRainfall: weatherData
        ? {
            next24hMm: Number((weatherData.daily?.[0]?.precipitationSum ?? 0).toFixed(1)),
            next48hMm: Number(
              (
                (weatherData.daily?.[0]?.precipitationSum ?? 0) +
                (weatherData.daily?.[1]?.precipitationSum ?? 0)
              ).toFixed(1)
            ),
            next7DaysMm: Number(
              (weatherData.daily || [])
                .reduce((sum, d) => sum + (Number(d.precipitationSum) || 0), 0)
                .toFixed(1)
            ),
            maxProbability48h: Math.max(
              0,
              ...(weatherData.daily || [])
                .slice(0, 2)
                .map((d) => Number(d.precipitationProbabilityMax) || 0)
            ),
          }
        : null,
      suggestedAction: !weatherData
        ? 'Set your farm location on the Weather page (or retry later) and ensure a crop is selected.'
        : 'Select your target crop above or run ML Crop Recommendation first.',
      limitations: STANDARD_LIMITATIONS,
      sources: AGRONOMIC_SOURCES,
    };

    await AdvisoryHistory.create({
      userId,
      farmId: farm._id,
      type: 'irrigation',
      selectedCrop: insufficientResult.selectedCrop,
      cropSource,
      statusLabel: 'Insufficient data',
      summary: {
        irrigationStatus: 'Insufficient data',
        missingData,
        reason: insufficientResult.reason,
      },
    });

    return insufficientResult;
  }

  const current = weatherData.current;
  const daily = weatherData.daily || [];
  const next24hMm = Number((daily[0]?.precipitationSum ?? 0).toFixed(1));
  const next48hMm = Number(
    ((daily[0]?.precipitationSum ?? 0) + (daily[1]?.precipitationSum ?? 0)).toFixed(1)
  );
  const next7DaysMm = Number(
    daily.reduce((sum, d) => sum + (Number(d.precipitationSum) || 0), 0).toFixed(1)
  );
  const maxProbability48h = Math.max(
    0,
    ...daily.slice(0, 2).map((d) => Number(d.precipitationProbabilityMax) || 0)
  );

  const waterDemand = cropProfile?.waterDemand || 'moderate';
  const temp = Number(current.temperature);
  const humidity = Number(current.humidity ?? 50);
  const currentPrecip = Number(current.precipitation ?? 0);

  let irrigationStatus = 'Monitor soil conditions';
  let reason = '';
  let suggestedAction = '';

  if (
    next48hMm >= 12 ||
    currentPrecip >= 5 ||
    (next48hMm >= 5 && maxProbability48h >= 65)
  ) {
    irrigationStatus = 'Rainfall may reduce irrigation needs';
    reason = `Open-Meteo forecasts ~${next48hMm} mm of rain over the next 48 hours (up to ${maxProbability48h}% probability, current rainfall ${currentPrecip} mm). Upcoming precipitation may reduce or delay the need for supplemental watering.`;
    suggestedAction =
      'Wait and observe actual rainfall in your field over the next 24–48 hours; inspect drainage channels and only irrigate if rain fails to materialize and topsoil dries out.';
  } else if (
    (temp >= 31 && humidity < 48 && next48hMm < 3) ||
    (waterDemand === 'high' && temp >= 28 && humidity < 60 && next48hMm < 4)
  ) {
    irrigationStatus = 'Irrigation may be needed';
    reason = `Current conditions are warm and relatively dry (${temp.toFixed(
      1
    )} °C, ${humidity}% humidity) with minimal rainfall forecast (${next48hMm} mm over 48 hours) for ${
      cropProfile?.displayName || selectedCrop
    } (${waterDemand} water-demand profile).`;
    suggestedAction =
      farm.irrigationAvailable === 'Not Available'
        ? 'Your farm is marked as rainfed (no irrigation available). Consider mulching to conserve soil moisture and inspect plants during cooler morning hours.'
        : 'Check root-zone moisture (5–10 cm depth) early morning or evening; if soil feels dry and crumbles easily, schedule light-to-moderate irrigation.';
  } else {
    irrigationStatus = 'Monitor soil conditions';
    reason = `Current temperature (${temp.toFixed(
      1
    )} °C), humidity (${humidity}%), and 48-hour forecast rainfall (${next48hMm} mm) indicate moderate evaporative demand for ${
      cropProfile?.displayName || selectedCrop
    }.`;
    suggestedAction =
      'Check topsoil moisture by hand every 1–2 days and watch for early afternoon leaf wilting before scheduling irrigation.';
  }

  const limitations = [...STANDARD_LIMITATIONS];
  if (!cropProfile) {
    limitations.unshift(
      `Crop-specific rainfall profile is not configured for "${selectedCrop}"; a general moderate water-demand baseline was used.`
    );
  }

  const result = {
    farm: {
      _id: farm._id,
      farmName: farm.farmName,
      village: farm.village,
      district: farm.district,
      state: farm.state,
      irrigationAvailable: farm.irrigationAvailable,
    },
    selectedCrop: cropProfile?.displayName || selectedCrop,
    cropSource,
    cropWaterDemand: waterDemand,
    cropProfileAvailable: Boolean(cropProfile),
    irrigationStatus,
    missingData: [],
    reason,
    weatherSummary: {
      temperature: current.temperature,
      apparentTemperature: current.apparentTemperature,
      humidity: current.humidity,
      precipitation: current.precipitation,
      windSpeed: current.windSpeed,
      condition: current.condition,
      lastUpdated: weatherData.lastUpdated,
      cached: weatherData.cached,
    },
    expectedRainfall: {
      next24hMm,
      next48hMm,
      next7DaysMm,
      maxProbability48h,
    },
    suggestedAction,
    limitations,
    sources: AGRONOMIC_SOURCES,
  };

  await AdvisoryHistory.create({
    userId,
    farmId: farm._id,
    type: 'irrigation',
    selectedCrop: result.selectedCrop,
    cropSource,
    statusLabel: irrigationStatus,
    summary: {
      irrigationStatus,
      next48hMm,
      temperature: current.temperature,
      humidity: current.humidity,
      reason,
    },
  });

  return result;
}

export async function getIrrigationHistory(userId, farmId = null) {
  const filter = { userId, type: 'irrigation' };
  if (farmId) {
    const farm = await getOwnedFarm(farmId, userId);
    filter.farmId = farm._id;
  }

  return AdvisoryHistory.find(filter)
    .populate('farmId', 'farmName village district state')
    .sort({ createdAt: -1 })
    .limit(20);
}
