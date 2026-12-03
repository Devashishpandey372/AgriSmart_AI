import AdvisoryHistory from '../models/AdvisoryHistory.js';
import CropPrediction from '../models/CropPrediction.js';
import SoilRecord from '../models/SoilRecord.js';
import { AGRONOMIC_SOURCES, getCropProfile } from '../config/agronomicRules.js';
import AppError from '../utils/AppError.js';
import { getOwnedFarm } from './farmService.js';

const NUTRIENT_ROLES = {
  N: {
    name: 'Nitrogen (N)',
    role: 'Drives leafy vegetative growth, chlorophyll synthesis, and early canopy development.',
    lowGuidance:
      'Soil N sits below the typical crop reference band. Split nitrogen application or organic compost/green manure may help, subject to a certified soil lab test.',
    highGuidance:
      'Soil N exceeds the typical crop reference band. Avoid excess nitrogenous fertilizers to prevent lodging, lush pest-prone foliage, and groundwater leaching.',
  },
  P: {
    name: 'Phosphorus (P)',
    role: 'Supports early root establishment, energy transfer, flowering, and grain/fruit setting.',
    lowGuidance:
      'Soil P sits below the typical crop reference band. Basal phosphorus placement near the root zone or phosphorus-solubilizing biofertilizers may be evaluated after soil testing.',
    highGuidance:
      'Soil P is above the typical crop reference band. Additional phosphate application may not be needed and excess P can interfere with micronutrient (zinc/iron) uptake.',
  },
  K: {
    name: 'Potassium (K)',
    role: 'Regulates water balance, stomatal function, stalk strength, and stress/disease resilience.',
    lowGuidance:
      'Soil K sits below the typical crop reference band. Balanced potash or organic potassium sources (e.g., crop residue retention / compost) may be considered after lab testing.',
    highGuidance:
      'Soil K is above the typical crop reference band. Supplemental potassium is typically unnecessary unless advised by a local agronomist.',
  },
};

function evaluatePh(phValue, cropProfile) {
  const ph = Number(phValue);
  let band = 'Neutral';
  let availabilityConcern =
    'Soil pH is near neutral (6.5–7.5), where most primary and secondary nutrients remain readily available.';

  if (ph < 5.5) {
    band = 'Strongly Acidic';
    availabilityConcern =
      'Strong acidity (< 5.5) can reduce phosphorus, calcium, and magnesium availability and increase aluminum/manganese toxicity risk. Soil lab testing for agricultural lime requirement is advised.';
  } else if (ph < 6.5) {
    band = 'Slightly Acidic';
    availabilityConcern =
      'Slightly acidic pH (5.5–6.4) is suitable for many crops, though phosphorus fixation can increase near 5.5.';
  } else if (ph <= 7.5) {
    band = 'Neutral';
  } else if (ph <= 8.5) {
    band = 'Moderately Alkaline';
    availabilityConcern =
      'Moderate alkalinity (7.6–8.5) can reduce availability of phosphorus, iron, zinc, and manganese. Organic matter additions and lab-guided micronutrient checks are recommended.';
  } else {
    band = 'Strongly Alkaline';
    availabilityConcern =
      'Strong alkalinity (> 8.5) indicates potential sodicity/salinity stress that restricts nutrient uptake. Consult a soil testing laboratory before applying fertilizers.';
  }

  let cropPhComparison = null;
  if (cropProfile?.ph) {
    if (ph < cropProfile.ph.q25) {
      cropPhComparison = `Below ${cropProfile.displayName}'s typical dataset pH range (${cropProfile.ph.q25}–${cropProfile.ph.q75}).`;
    } else if (ph > cropProfile.ph.q75) {
      cropPhComparison = `Above ${cropProfile.displayName}'s typical dataset pH range (${cropProfile.ph.q25}–${cropProfile.ph.q75}).`;
    } else {
      cropPhComparison = `Within ${cropProfile.displayName}'s typical dataset pH range (${cropProfile.ph.q25}–${cropProfile.ph.q75}).`;
    }
  }

  return {
    value: ph,
    band,
    availabilityConcern,
    cropPhComparison,
  };
}

function evaluateNutrientAgainstProfile(key, actualValue, profileBand) {
  const meta = NUTRIENT_ROLES[key];
  const val = Number(actualValue);

  if (!profileBand) {
    return {
      nutrient: meta.name,
      key,
      recordedValue: val,
      referenceRange: null,
      status: 'Needs Lab Reference',
      attentionNeeded: false,
      explanation: `${meta.role} Recorded value is ${val}. Crop-specific reference range is not configured for the selected crop, so confirm sufficiency via a soil laboratory report.`,
    };
  }

  const { q25, q75, mean } = profileBand;
  if (val < q25) {
    return {
      nutrient: meta.name,
      key,
      recordedValue: val,
      referenceRange: { minTypical: q25, maxTypical: q75, mean },
      status: 'Lower than Crop Reference',
      attentionNeeded: true,
      explanation: `${meta.role} Recorded value (${val}) is below the reference band (${q25}–${q75}). ${meta.lowGuidance}`,
    };
  }

  if (val > q75) {
    return {
      nutrient: meta.name,
      key,
      recordedValue: val,
      referenceRange: { minTypical: q25, maxTypical: q75, mean },
      status: 'Higher than Crop Reference',
      attentionNeeded: true,
      explanation: `${meta.role} Recorded value (${val}) is above the reference band (${q25}–${q75}). ${meta.highGuidance}`,
    };
  }

  return {
    nutrient: meta.name,
    key,
    recordedValue: val,
    referenceRange: { minTypical: q25, maxTypical: q75, mean },
    status: 'Within Crop Reference',
    attentionNeeded: false,
    explanation: `${meta.role} Recorded value (${val}) falls within the reference band (${q25}–${q75}). Maintain balanced organic matter and split-nutrient practices.`,
  };
}

export async function generateFertilizerAdvisory(userId, { farmId, crop }) {
  const farm = await getOwnedFarm(farmId, userId);

  const latestSoil = await SoilRecord.findOne({ userId, farmId: farm._id }).sort({
    createdAt: -1,
  });

  if (!latestSoil) {
    throw new AppError(
      'No soil analysis record found for this farm. Please record soil parameters in Soil Analysis first.',
      400,
      null,
      'MISSING_SOIL_RECORD'
    );
  }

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

  const cropProfile = selectedCrop ? getCropProfile(selectedCrop) : null;

  const nutrientStatus = {
    nitrogen: evaluateNutrientAgainstProfile(
      'N',
      latestSoil.nitrogen,
      cropProfile?.N || null
    ),
    phosphorus: evaluateNutrientAgainstProfile(
      'P',
      latestSoil.phosphorus,
      cropProfile?.P || null
    ),
    potassium: evaluateNutrientAgainstProfile(
      'K',
      latestSoil.potassium,
      cropProfile?.K || null
    ),
  };

  const phInterpretation = evaluatePh(latestSoil.ph, cropProfile);

  const attentionItems = Object.values(nutrientStatus).filter((item) => item.attentionNeeded);
  const advisory = [];

  if (!selectedCrop) {
    advisory.push(
      'No crop has been selected or predicted for this farm yet. Select a target crop manually or run ML Crop Recommendation for crop-specific NPK comparison.'
    );
  } else if (!cropProfile) {
    advisory.push(
      `Crop-specific dataset nutrient bands are not yet configured for "${selectedCrop}". Showing general soil pH interpretation only.`
    );
  }

  if (attentionItems.length > 0) {
    for (const item of attentionItems) {
      advisory.push(`${item.nutrient}: ${item.status} — ${item.explanation}`);
    }
  } else if (cropProfile) {
    advisory.push(
      `Recorded N, P, and K values align with ${cropProfile.displayName}'s dataset reference bands. Focus on organic soil health and split nutrient timing rather than heavy corrective dosing.`
    );
  }

  advisory.push(`Soil pH (${phInterpretation.band}): ${phInterpretation.availabilityConcern}`);

  const explanation = selectedCrop
    ? `Nutrient values from your latest soil record (${new Date(
        latestSoil.createdAt
      ).toLocaleDateString()}) were compared against ${
        cropProfile
          ? `${cropProfile.displayName}'s interquartile nutrient profile from the validated crop dataset`
          : 'general soil health guidelines'
      }, alongside ICAR/FAO soil pH nutrient-availability rules.`
    : 'General soil pH and recorded NPK summary generated because no target crop was selected or predicted.';

  const limitations = [
    'This advisory provides qualitative educational guidance, NOT an exact fertilizer dosage (kg/ha of Urea, DAP, MOP, etc.).',
    'Safe fertilizer rates require an accredited Soil Health Card laboratory report measuring available nutrients, soil organic carbon, texture, and target yield.',
    'Do not apply chemical fertilizers without consulting a qualified local agronomist or Krishi Vigyan Kendra (KVK).',
  ];

  if (selectedCrop && !cropProfile) {
    limitations.unshift(
      `Detailed crop nutrient bands are currently available for the 22 dataset crops; "${selectedCrop}" uses general pH/soil rules only.`
    );
  }

  const result = {
    farm: {
      _id: farm._id,
      farmName: farm.farmName,
      village: farm.village,
      district: farm.district,
      state: farm.state,
      soilType: farm.soilType,
      area: farm.area,
      areaUnit: farm.areaUnit,
    },
    selectedCrop: cropProfile?.displayName || selectedCrop || null,
    cropKey: selectedCrop || null,
    cropSource,
    cropProfileAvailable: Boolean(cropProfile),
    soilSummary: {
      soilRecordId: latestSoil._id,
      nitrogen: latestSoil.nitrogen,
      phosphorus: latestSoil.phosphorus,
      potassium: latestSoil.potassium,
      ph: latestSoil.ph,
      temperature: latestSoil.temperature,
      humidity: latestSoil.humidity,
      rainfall: latestSoil.rainfall,
      recordedAt: latestSoil.createdAt,
    },
    phInterpretation,
    nutrientStatus,
    advisory,
    explanation,
    limitations,
    sources: AGRONOMIC_SOURCES,
  };

  await AdvisoryHistory.create({
    userId,
    farmId: farm._id,
    type: 'fertilizer',
    selectedCrop: result.selectedCrop,
    cropSource,
    soilRecordId: latestSoil._id,
    statusLabel:
      attentionItems.length > 0
        ? `${attentionItems.length} nutrient(s) flagged for review`
        : cropProfile
        ? 'Within crop reference profile'
        : 'Limited crop profile',
    summary: {
      selectedCrop: result.selectedCrop,
      phBand: phInterpretation.band,
      advisoryCount: advisory.length,
      nitrogenStatus: nutrientStatus.nitrogen.status,
      phosphorusStatus: nutrientStatus.phosphorus.status,
      potassiumStatus: nutrientStatus.potassium.status,
    },
  });

  return result;
}

export async function getFertilizerHistory(userId, farmId = null) {
  const filter = { userId, type: 'fertilizer' };
  if (farmId) {
    const farm = await getOwnedFarm(farmId, userId);
    filter.farmId = farm._id;
  }

  return AdvisoryHistory.find(filter)
    .populate('farmId', 'farmName village district state')
    .sort({ createdAt: -1 })
    .limit(20);
}
