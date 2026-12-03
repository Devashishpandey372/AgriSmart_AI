import { useEffect, useMemo, useState } from 'react';
import {
  FiAlertCircle,
  FiBarChart2,
  FiCheckCircle,
  FiClock,
  FiCloudRain,
  FiCpu,
  FiInfo,
  FiLayers,
  FiMapPin,
  FiTrendingUp,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import {
  fetchFarmCropHistory,
  fetchFarmSoilRecords,
  fetchFarms,
  fetchYieldHistory,
  fetchYieldModelInfo,
  getApiErrorMessage,
  predictCropYield,
} from '../services/api';

const ACRE_TO_HECTARE = 0.404686;

function computeFarmAreaHectares(farm) {
  if (!farm || farm.area === undefined || farm.area === null) return '';
  const area = Number(farm.area);
  if (!Number.isFinite(area) || area <= 0) return '';
  const hectares = farm.areaUnit === 'hectare' ? area : area * ACRE_TO_HECTARE;
  return Number(hectares.toFixed(2));
}

function findMatchingOption(options = [], value = '') {
  if (!value || !Array.isArray(options) || options.length === 0) return '';
  const normalized = String(value).trim().toLowerCase();
  return options.find((opt) => String(opt).trim().toLowerCase() === normalized) || '';
}

export default function YieldPredictionPage() {
  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [selectedFarmId, setSelectedFarmId] = useState('');

  const [modelInfo, setModelInfo] = useState(null);
  const [history, setHistory] = useState([]);

  const [crop, setCrop] = useState('');
  const [season, setSeason] = useState('');
  const [stateName, setStateName] = useState('');
  const [areaHectares, setAreaHectares] = useState('');
  const [annualRainfall, setAnnualRainfall] = useState('');
  const [fertilizerKgPerHectare, setFertilizerKgPerHectare] = useState('');
  const [pesticideKgPerHectare, setPesticideKgPerHectare] = useState('');

  const [latestSoilRecord, setLatestSoilRecord] = useState(null);
  const [latestCropRec, setLatestCropRec] = useState(null);
  const [farmContextNote, setFarmContextNote] = useState('');

  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    async function init() {
      setFarmsLoading(true);
      const [farmsRes, modelRes, histRes] = await Promise.allSettled([
        fetchFarms(),
        fetchYieldModelInfo(),
        fetchYieldHistory(),
      ]);

      if (!active) return;

      if (modelRes.status === 'fulfilled') {
        const info = modelRes.value;
        setModelInfo(info);
        if (info.supportedSeasons?.length > 0) {
          const kharif = findMatchingOption(info.supportedSeasons, 'Kharif');
          setSeason(kharif || info.supportedSeasons[0]);
        }
        if (info.supportedCrops?.length > 0) {
          const rice = findMatchingOption(info.supportedCrops, 'Rice');
          setCrop(rice || info.supportedCrops[0]);
        }
        if (info.supportedStates?.length > 0) {
          setStateName(info.supportedStates[0]);
        }
      }

      if (histRes.status === 'fulfilled') {
        setHistory(histRes.value.predictions || []);
      }

      if (farmsRes.status === 'fulfilled') {
        const list = farmsRes.value.farms || [];
        setFarms(list);
        if (list.length > 0) {
          setSelectedFarmId(list[0]._id);
        }
      } else {
        setError(getApiErrorMessage(farmsRes.reason, 'Unable to load farms.'));
      }

      setFarmsLoading(false);
    }

    init();
    return () => {
      active = false;
    };
  }, []);

  const selectedFarm = useMemo(
    () => farms.find((f) => f._id === selectedFarmId) || null,
    [farms, selectedFarmId]
  );

  // Sync area, state, latest soil rainfall, and latest recommended crop when farm or modelInfo changes
  useEffect(() => {
    if (!selectedFarm) return;

    let active = true;
    const computedArea = computeFarmAreaHectares(selectedFarm);
    if (computedArea !== '') {
      setAreaHectares(String(computedArea));
    }

    if (modelInfo?.supportedStates?.length) {
      const matchedState = findMatchingOption(modelInfo.supportedStates, selectedFarm.state);
      if (matchedState) {
        setStateName(matchedState);
      }
    }

    async function loadFarmContext() {
      setFarmContextNote('');
      const [soilRes, cropRes] = await Promise.allSettled([
        fetchFarmSoilRecords(selectedFarm._id),
        fetchFarmCropHistory(selectedFarm._id),
      ]);

      if (!active) return;

      let latestSoil = null;
      if (soilRes.status === 'fulfilled') {
        const records = soilRes.value.records || [];
        latestSoil = records[0] || null;
        setLatestSoilRecord(latestSoil);
        if (latestSoil?.rainfall !== undefined && latestSoil?.rainfall !== null) {
          setAnnualRainfall((prev) => (prev === '' ? String(latestSoil.rainfall) : prev));
        }
      } else {
        setLatestSoilRecord(null);
      }

      let latestRec = null;
      if (cropRes.status === 'fulfilled') {
        const preds = cropRes.value.predictions || [];
        latestRec = preds[0] || null;
        setLatestCropRec(latestRec);
      } else {
        setLatestCropRec(null);
      }

      if (modelInfo?.supportedCrops?.length) {
        const candidateCrop = latestRec?.recommendedCrop || selectedFarm.currentCrop || '';
        const matchedCrop = findMatchingOption(modelInfo.supportedCrops, candidateCrop);
        if (matchedCrop) {
          setCrop(matchedCrop);
          setFarmContextNote(
            latestRec
              ? `Defaulted crop to "${matchedCrop}" from your latest ML crop recommendation.`
              : `Defaulted crop to "${matchedCrop}" from farm details.`
          );
        }
      }
    }

    loadFarmContext();
    return () => {
      active = false;
    };
  }, [selectedFarm, modelInfo]);

  const handleUseLatestSoilRainfall = () => {
    setError('');
    if (!latestSoilRecord || latestSoilRecord.rainfall === undefined) {
      setError('No soil record with rainfall was found for this farm. Enter annual rainfall manually.');
      return;
    }
    setAnnualRainfall(String(latestSoilRecord.rainfall));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedFarmId) {
      setError('Please select a farm first.');
      return;
    }
    if (!crop || !season || !stateName) {
      setError('Please choose crop, season, and state.');
      return;
    }

    const parsedRainfall = Number(annualRainfall);
    if (!Number.isFinite(parsedRainfall) || parsedRainfall < 0 || parsedRainfall > 10000) {
      setError('Annual rainfall must be between 0 and 10000 mm.');
      return;
    }

    const parsedArea = Number(areaHectares);
    if (!Number.isFinite(parsedArea) || parsedArea <= 0) {
      setError('Farm area in hectares must be greater than 0.');
      return;
    }

    const payload = {
      farmId: selectedFarmId,
      crop,
      season,
      state: stateName,
      areaHectares: parsedArea,
      annualRainfall: parsedRainfall,
    };

    if (fertilizerKgPerHectare !== '') {
      const fertVal = Number(fertilizerKgPerHectare);
      if (!Number.isFinite(fertVal) || fertVal < 0 || fertVal > 2000) {
        setError('Fertilizer input must be between 0 and 2000 kg/hectare.');
        return;
      }
      payload.fertilizerKgPerHectare = fertVal;
    }

    if (pesticideKgPerHectare !== '') {
      const pestVal = Number(pesticideKgPerHectare);
      if (!Number.isFinite(pestVal) || pestVal < 0 || pestVal > 200) {
        setError('Pesticide input must be between 0 and 200 kg/hectare.');
        return;
      }
      payload.pesticideKgPerHectare = pestVal;
    }

    setPredicting(true);
    try {
      const res = await predictCropYield(payload);
      setResult(res.prediction);
      const histRes = await fetchYieldHistory();
      setHistory(histRes.predictions || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Yield prediction failed. Please verify inputs and ML service status.'));
    } finally {
      setPredicting(false);
    }
  };

  const supportedCrops = modelInfo?.supportedCrops || [];
  const supportedSeasons = modelInfo?.supportedSeasons || [];
  const supportedStates = modelInfo?.supportedStates || [];
  const medians = modelInfo?.trainingMedians || {};

  return (
    <DashboardLayout
      title="Crop Yield Prediction"
      subtitle="Regression-based expected yield (tonnes/hectare) and total farm production forecast."
    >
      <div className="space-y-6">
        {/* Info Banner */}
        <div className="agri-card flex flex-col gap-3 border-emerald-200 bg-gradient-to-r from-emerald-50/90 to-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-agri-secondary text-agri-primary">
              <FiTrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Historical Yield &amp; Production Forecasting
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Trained on cleaned state-level Indian agricultural crop yield records using normalized
                per-hectare fertilizer &amp; pesticide rates to prevent area leakage.
              </p>
            </div>
          </div>
          {modelInfo?.modelVersion && (
            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
              <FiCpu className="h-3.5 w-3.5" />
              {modelInfo.modelName || 'Regressor'} ({modelInfo.modelVersion})
            </span>
          )}
        </div>

        {!farmsLoading && farms.length === 0 ? (
          <EmptyState
            icon={FiMapPin}
            title="Add a Farm First"
            description="Yield predictions use your farm area, state location, and soil records. Register a farm to begin."
            actionLabel="Go to Farm Management"
            actionTo="/farms"
          />
        ) : (
          <>
            {/* Input Form */}
            <form onSubmit={handleSubmit} className="agri-card p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Yield Forecast Parameters
                  </h2>
                  <p className="text-xs text-slate-500">
                    Select a farm, target crop, season, and rainfall conditions.
                  </p>
                </div>
                {farmContextNote && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-secondary/70 px-3 py-1 text-[11px] font-semibold text-agri-primary">
                    <FiCheckCircle className="h-3.5 w-3.5" />
                    {farmContextNote}
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {/* Farm */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Select Farm
                  </label>
                  <select
                    value={selectedFarmId}
                    onChange={(e) => setSelectedFarmId(e.target.value)}
                    className="agri-input"
                    disabled={farmsLoading}
                  >
                    {farms.map((farm) => (
                      <option key={farm._id} value={farm._id}>
                        {farm.farmName} ({farm.district}, {farm.state})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Crop */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Crop ({supportedCrops.length || '...'} supported)
                  </label>
                  <select
                    value={crop}
                    onChange={(e) => setCrop(e.target.value)}
                    className="agri-input"
                    required
                  >
                    {supportedCrops.length === 0 ? (
                      <option value="">Loading crops...</option>
                    ) : (
                      supportedCrops.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Season */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Cropping Season
                  </label>
                  <select
                    value={season}
                    onChange={(e) => setSeason(e.target.value)}
                    className="agri-input"
                    required
                  >
                    {supportedSeasons.length === 0 ? (
                      <option value="">Loading seasons...</option>
                    ) : (
                      supportedSeasons.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* State */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    State / Region
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="agri-input"
                    required
                  >
                    {supportedStates.length === 0 ? (
                      <option value="">Loading states...</option>
                    ) : (
                      supportedStates.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Area in Hectares */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Cultivated Area (hectares)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="100000"
                    value={areaHectares}
                    onChange={(e) => setAreaHectares(e.target.value)}
                    className="agri-input"
                    placeholder="e.g. 2.0"
                    required
                  />
                  {selectedFarm && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Farm size: {selectedFarm.area} {selectedFarm.areaUnit} (auto-converted to ha)
                    </p>
                  )}
                </div>

                {/* Annual Rainfall */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Annual Rainfall (mm)
                    </label>
                    <button
                      type="button"
                      onClick={handleUseLatestSoilRainfall}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-agri-primary hover:underline"
                    >
                      <FiCloudRain className="h-3 w-3" />
                      Use Latest Soil Rainfall
                    </button>
                  </div>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10000"
                    value={annualRainfall}
                    onChange={(e) => setAnnualRainfall(e.target.value)}
                    className="agri-input"
                    placeholder={
                      medians.Annual_Rainfall
                        ? `e.g. ${Math.round(medians.Annual_Rainfall)} mm`
                        : 'e.g. 1150'
                    }
                    required
                  />
                  {latestSoilRecord?.rainfall !== undefined && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Latest soil record rainfall: {latestSoilRecord.rainfall} mm
                    </p>
                  )}
                </div>

                {/* Optional Fertilizer */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Fertilizer Rate (kg/ha) — Optional
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="2000"
                    value={fertilizerKgPerHectare}
                    onChange={(e) => setFertilizerKgPerHectare(e.target.value)}
                    className="agri-input"
                    placeholder={
                      medians.Fertilizer_Per_Hectare
                        ? `Training median: ${Number(medians.Fertilizer_Per_Hectare).toFixed(1)}`
                        : 'Optional (defaults to median)'
                    }
                  />
                </div>

                {/* Optional Pesticide */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Pesticide Rate (kg/ha) — Optional
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="200"
                    value={pesticideKgPerHectare}
                    onChange={(e) => setPesticideKgPerHectare(e.target.value)}
                    className="agri-input"
                    placeholder={
                      medians.Pesticide_Per_Hectare
                        ? `Training median: ${Number(medians.Pesticide_Per_Hectare).toFixed(2)}`
                        : 'Optional (defaults to median)'
                    }
                  />
                </div>
              </div>

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
                  <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <p className="text-[11px] text-slate-500">
                  Blank fertilizer or pesticide inputs automatically use the historical dataset training medians.
                </p>
                <button
                  type="submit"
                  disabled={predicting || supportedCrops.length === 0}
                  className="agri-btn-primary px-6 py-2.5"
                >
                  <FiTrendingUp className={`h-4 w-4 ${predicting ? 'animate-pulse' : ''}`} />
                  {predicting ? 'Forecasting Yield...' : 'Predict Crop Yield'}
                </button>
              </div>
            </form>

            {/* Prediction Result */}
            {result && (
              <div className="agri-card p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
                      <FiCheckCircle className="h-3.5 w-3.5" />
                      Regression Yield Forecast
                    </span>
                    <h3 className="mt-2 text-xl font-extrabold text-slate-900">
                      {result.crop} ({result.season} • {result.state})
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    Model: {result.modelVersion}
                  </span>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Expected Yield Rate
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                      {Number(result.predictedYieldPerHectare).toFixed(2)}{' '}
                      <span className="text-base font-semibold text-slate-600">
                        {result.yieldUnit || 'tonnes/hectare'}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Predicted output per single hectare under {result.annualRainfall} mm rainfall.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Estimated Total Farm Production
                    </p>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                      {Number(result.estimatedTotalProduction).toFixed(2)}{' '}
                      <span className="text-base font-semibold text-slate-600">
                        {result.productionUnit || 'tonnes'}
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Calculated as yield rate × {result.areaHectares} hectares for{' '}
                      {result.farmId?.farmName || selectedFarm?.farmName || 'selected farm'}.
                    </p>
                  </div>
                </div>

                {/* Applied Inputs */}
                <div className="mt-4 grid gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <p className="text-slate-500">Cultivated Area</p>
                    <p className="mt-0.5 font-bold text-slate-900">{result.areaHectares} ha</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <p className="text-slate-500">Annual Rainfall</p>
                    <p className="mt-0.5 font-bold text-slate-900">{result.annualRainfall} mm</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <p className="text-slate-500">Fertilizer Applied</p>
                    <p className="mt-0.5 font-bold text-slate-900">
                      {result.inputSummary?.fertilizerKgPerHectare ?? result.fertilizerKgPerHectare ?? 'Median'} kg/ha
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                    <p className="text-slate-500">Pesticide Applied</p>
                    <p className="mt-0.5 font-bold text-slate-900">
                      {result.inputSummary?.pesticideKgPerHectare ?? result.pesticideKgPerHectare ?? 'Median'} kg/ha
                    </p>
                  </div>
                </div>

                {/* Limitations & Caveats */}
                {result.limitations?.length > 0 && (
                  <div className="mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs text-amber-900">
                    <p className="mb-1.5 flex items-center gap-1.5 font-bold">
                      <FiInfo className="h-4 w-4 text-amber-700" />
                      Model Scope &amp; Advisory Caveats
                    </p>
                    <ul className="list-disc space-y-1 pl-5">
                      {result.limitations.map((note, idx) => (
                        <li key={idx}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* History + Model Evaluation */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="agri-card p-6 lg:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <FiClock className="h-4 w-4 text-agri-primary" />
                      Yield Prediction History
                    </h2>
                    <p className="text-xs text-slate-500">
                      Recent crop yield forecasts saved for your farms
                    </p>
                  </div>
                </div>

                {history.length === 0 ? (
                  <EmptyState
                    icon={FiTrendingUp}
                    title="No Yield Forecasts Recorded Yet"
                    description="Submit crop, season, and rainfall details above to generate your first regression estimate."
                  />
                ) : (
                  <div className="space-y-3">
                    {history.slice(0, 8).map((item) => (
                      <div
                        key={item._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {item.crop} — {item.season} ({item.state})
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.farmId?.farmName || 'Farm'} • {item.areaHectares} ha •{' '}
                            {item.annualRainfall} mm •{' '}
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-block rounded-full bg-agri-secondary px-2.5 py-1 text-[11px] font-bold text-agri-primary">
                            {Number(item.predictedYieldPerHectare).toFixed(2)} t/ha
                          </span>
                          <p className="mt-1 text-[11px] font-semibold text-slate-600">
                            Total: {Number(item.estimatedTotalProduction).toFixed(2)} t
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="agri-card p-6 lg:col-span-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <FiBarChart2 className="h-4 w-4 text-agri-primary" />
                  Model Benchmarks
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Temporal hold-out evaluation (Train ≤2015, Val 2016–2017, Test ≥2018)
                </p>

                {modelInfo ? (
                  <div className="mt-4 space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-slate-500">Test R²</p>
                        <p className="mt-0.5 text-lg font-extrabold text-agri-primary">
                          {modelInfo.testMetrics?.r2 !== undefined
                            ? Number(modelInfo.testMetrics.r2).toFixed(4)
                            : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-slate-500">Test RMSE</p>
                        <p className="mt-0.5 text-lg font-extrabold text-slate-900">
                          {modelInfo.testMetrics?.rmse !== undefined
                            ? `${Number(modelInfo.testMetrics.rmse).toFixed(3)} t/ha`
                            : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-slate-500">Test MAE</p>
                        <p className="mt-0.5 text-base font-bold text-slate-900">
                          {modelInfo.testMetrics?.mae !== undefined
                            ? `${Number(modelInfo.testMetrics.mae).toFixed(3)} t/ha`
                            : '—'}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-slate-500">Validation R²</p>
                        <p className="mt-0.5 text-base font-bold text-slate-900">
                          {modelInfo.validationMetrics?.r2 !== undefined
                            ? Number(modelInfo.validationMetrics.r2).toFixed(4)
                            : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-[11px] leading-relaxed text-slate-600">
                      <p className="mb-1 flex items-center gap-1.5 font-bold text-slate-800">
                        <FiLayers className="h-3.5 w-3.5 text-agri-primary" />
                        Dataset Scope
                      </p>
                      <p>
                        Cleaned rows: {modelInfo.datasetAudit?.rowsCleaned ?? '—'} • Supported crops:{' '}
                        {supportedCrops.length} • States: {supportedStates.length}. Coconut (nuts/ha unit mismatch) and extreme unit outliers are excluded.
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-500">
                    Model metrics unavailable until ML service responds.
                  </p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
