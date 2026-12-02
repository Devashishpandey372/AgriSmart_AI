import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
  FiCompass,
  FiCpu,
  FiInfo,
  FiLayers,
  FiMapPin,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import CropArtwork from '../components/crops/CropArtwork';
import SoilParameterForm, { validateSoilValues } from '../components/soil/SoilParameterForm';
import { getCropMeta } from '../constants/crops';
import {
  createSoilRecord,
  fetchCropModelInfo,
  fetchFarmCropHistory,
  fetchFarmSoilRecords,
  fetchFarms,
  getApiErrorMessage,
  getApiFieldErrors,
  recommendCrop,
} from '../services/api';

const EMPTY_VALUES = {
  farmId: '',
  nitrogen: '',
  phosphorus: '',
  potassium: '',
  temperature: '',
  humidity: '',
  ph: '',
  rainfall: '',
};

export default function CropRecommendationPage() {
  const location = useLocation();
  const incomingState = location.state || {};

  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [values, setValues] = useState(() => ({
    ...EMPTY_VALUES,
    farmId: incomingState.farmId || '',
    ...(incomingState.soilValues || {}),
  }));
  const [activeSoilRecordId, setActiveSoilRecordId] = useState(
    incomingState.soilRecordId || null
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [soilStatusMsg, setSoilStatusMsg] = useState('');
  const [analyzingSoil, setAnalyzingSoil] = useState(false);
  const [predicting, setPredicting] = useState(false);

  const [predictionResult, setPredictionResult] = useState(null);
  const [latestFarmSoil, setLatestFarmSoil] = useState(null);
  const [farmHistory, setFarmHistory] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);

  useEffect(() => {
    let active = true;
    async function init() {
      setFarmsLoading(true);
      const [farmsRes, modelRes] = await Promise.allSettled([
        fetchFarms(),
        fetchCropModelInfo(),
      ]);

      if (!active) return;

      if (farmsRes.status === 'fulfilled') {
        const list = farmsRes.value.farms || [];
        setFarms(list);
        if (!incomingState.farmId && list.length > 0) {
          setValues((prev) => ({ ...prev, farmId: prev.farmId || list[0]._id }));
        }
      } else {
        setServerError(getApiErrorMessage(farmsRes.reason, 'Failed to load farms.'));
      }

      if (modelRes.status === 'fulfilled') {
        setModelInfo(modelRes.value);
      }

      setFarmsLoading(false);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!values.farmId) {
      setLatestFarmSoil(null);
      setFarmHistory([]);
      return;
    }

    let active = true;
    async function loadFarmContext() {
      const [soilRes, histRes] = await Promise.allSettled([
        fetchFarmSoilRecords(values.farmId),
        fetchFarmCropHistory(values.farmId),
      ]);

      if (!active) return;
      if (soilRes.status === 'fulfilled') {
        const recs = soilRes.value.records || [];
        setLatestFarmSoil(recs[0] || null);
      }
      if (histRes.status === 'fulfilled') {
        setFarmHistory(histRes.value.predictions || []);
      }
    }
    loadFarmContext();
    return () => {
      active = false;
    };
  }, [values.farmId]);

  const handleFieldChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setActiveSoilRecordId(null);
    setServerError('');
    setSoilStatusMsg('');
  };

  const handleFarmChange = (farmId) => {
    setValues((prev) => ({ ...prev, farmId }));
    setErrors((prev) => ({ ...prev, farmId: '' }));
    setActiveSoilRecordId(null);
    setPredictionResult(null);
    setServerError('');
    setSoilStatusMsg('');
  };

  const handlePrefillLatest = () => {
    if (!latestFarmSoil) return;
    setValues((prev) => ({
      ...prev,
      nitrogen: latestFarmSoil.nitrogen,
      phosphorus: latestFarmSoil.phosphorus,
      potassium: latestFarmSoil.potassium,
      temperature: latestFarmSoil.temperature,
      humidity: latestFarmSoil.humidity,
      ph: latestFarmSoil.ph,
      rainfall: latestFarmSoil.rainfall,
    }));
    setActiveSoilRecordId(latestFarmSoil._id);
    setErrors({});
    setSoilStatusMsg('Loaded latest saved soil record for this farm.');
  };

  const handleAnalyzeSoilOnly = async () => {
    const nextErrors = validateSoilValues(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setAnalyzingSoil(true);
    setServerError('');
    setSoilStatusMsg('');
    try {
      const data = await createSoilRecord({
        farmId: values.farmId,
        nitrogen: Number(values.nitrogen),
        phosphorus: Number(values.phosphorus),
        potassium: Number(values.potassium),
        temperature: Number(values.temperature),
        humidity: Number(values.humidity),
        ph: Number(values.ph),
        rainfall: Number(values.rainfall),
      });
      setActiveSoilRecordId(data.soilRecord._id);
      setLatestFarmSoil(data.soilRecord);
      setSoilStatusMsg(
        `Soil record saved (${data.analysis?.phClassification}). You can now click Get Crop Recommendation.`
      );
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to analyze and save soil record.'));
      setErrors((prev) => ({ ...prev, ...getApiFieldErrors(err) }));
    } finally {
      setAnalyzingSoil(false);
    }
  };

  const handleRecommendCrop = async (e) => {
    e.preventDefault();
    const nextErrors = validateSoilValues(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setPredicting(true);
    setServerError('');
    setSoilStatusMsg('');
    try {
      const payload = activeSoilRecordId
        ? { farmId: values.farmId, soilRecordId: activeSoilRecordId }
        : {
            farmId: values.farmId,
            nitrogen: Number(values.nitrogen),
            phosphorus: Number(values.phosphorus),
            potassium: Number(values.potassium),
            temperature: Number(values.temperature),
            humidity: Number(values.humidity),
            ph: Number(values.ph),
            rainfall: Number(values.rainfall),
          };

      const data = await recommendCrop(payload);
      setPredictionResult(data.prediction);
      if (data.soilRecord) {
        setActiveSoilRecordId(data.soilRecord._id);
        setLatestFarmSoil(data.soilRecord);
      }

      const hist = await fetchFarmCropHistory(values.farmId);
      setFarmHistory(hist.predictions || []);
    } catch (err) {
      setServerError(
        getApiErrorMessage(
          err,
          'Unable to get ML crop recommendation. Please ensure the Python FastAPI service is running.'
        )
      );
      setErrors((prev) => ({ ...prev, ...getApiFieldErrors(err) }));
    } finally {
      setPredicting(false);
    }
  };

  const recommendedMeta = predictionResult
    ? getCropMeta(predictionResult.recommendedCrop)
    : null;

  return (
    <DashboardLayout
      title="ML Crop Recommendation"
      subtitle="Machine Learning crop suitability advisory powered by Scikit-learn & FastAPI"
    >
      {farmsLoading ? (
        <div className="agri-card h-72 animate-pulse p-6" />
      ) : farms.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiMapPin}
            title="No Farms Found"
            description="Register a farm plot before running ML crop recommendations."
            actionLabel="Add Your First Farm"
            actionTo="/farms/new"
          />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Input Form */}
          <div className="agri-card p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Soil &amp; Climate Inputs for ML Model
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Express forwards validated inputs to the Python FastAPI service and saves the
                  prediction to MongoDB.
                </p>
              </div>

              {modelInfo?.selectedModel && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
                  <FiCpu className="h-3.5 w-3.5" />
                  {modelInfo.selectedModel} ({modelInfo.modelVersion})
                </span>
              )}
            </div>

            {serverError && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
                <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {soilStatusMsg && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-agri-secondary/60 p-4 text-xs text-agri-primary">
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{soilStatusMsg}</span>
              </div>
            )}

            <form onSubmit={handleRecommendCrop} noValidate>
              <SoilParameterForm
                farms={farms}
                values={values}
                errors={errors}
                onChange={handleFieldChange}
                onFarmChange={handleFarmChange}
                onPrefillLatest={handlePrefillLatest}
                hasLatestRecord={Boolean(latestFarmSoil)}
              >
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={analyzingSoil || predicting}
                    onClick={handleAnalyzeSoilOnly}
                    className="agri-btn-secondary"
                  >
                    <FiLayers className="h-4 w-4" />
                    {analyzingSoil ? 'Saving Soil...' : 'Analyze Soil'}
                  </button>
                  <button
                    type="submit"
                    disabled={predicting || analyzingSoil}
                    className="agri-btn-primary px-6"
                  >
                    <FiCompass className={`h-4 w-4 ${predicting ? 'animate-spin' : ''}`} />
                    {predicting ? 'Running ML Model...' : 'Get Crop Recommendation'}
                  </button>
                </div>
              </SoilParameterForm>
            </form>
          </div>

          {/* Loading Skeleton */}
          {predicting && (
            <div className="agri-card p-8 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-agri-secondary border-t-agri-primary" />
              <p className="mt-4 text-sm font-bold text-slate-900">
                Running Machine Learning Crop Classifier...
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Evaluating soil NPK, pH, temperature, humidity, and rainfall through FastAPI.
              </p>
            </div>
          )}

          {/* Actual Prediction Output */}
          {!predicting && predictionResult && (
            <div className="agri-card border-emerald-200 p-6 sm:p-8">
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <CropArtwork cropName={predictionResult.recommendedCrop} />

                  <div className="mt-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                      <span>Model Confidence</span>
                      <span className="font-extrabold text-agri-primary">
                        {(predictionResult.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-agri-primary transition-all duration-500"
                        style={{ width: `${Math.min(100, predictionResult.confidence * 100)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500">
                      Model Version: <strong className="text-slate-700">{predictionResult.modelVersion}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between lg:col-span-7">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
                      ML Prediction Result
                    </span>
                    <h3 className="mt-3 text-2xl font-extrabold text-slate-900">
                      Recommended Crop: {recommendedMeta.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {recommendedMeta.summary}
                    </p>

                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-agri-accentSoft/60 p-3.5 text-xs text-amber-950">
                      <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <span>
                        This confidence score reflects the model&apos;s statistical probability on
                        historical dataset patterns, not a guaranteed real-world harvest outcome.
                        Confirm local seed availability and soil lab reports before planting.
                      </span>
                    </div>
                  </div>

                  {/* Alternative Crop Cards */}
                  <div className="mt-6">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Alternative Crop Candidates (From Model Probabilities)
                    </h4>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      {(predictionResult.alternatives || []).map((alt) => {
                        const altMeta = getCropMeta(alt.crop);
                        return (
                          <div
                            key={alt.crop}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                          >
                            <p className="text-sm font-bold text-slate-900">{altMeta.name}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">{altMeta.category}</p>
                            <p className="mt-2 text-xs font-extrabold text-agri-primary">
                              {(alt.confidence * 100).toFixed(1)}% prob.
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Model Validation Transparency + Farm Prediction History */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="agri-card p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Recent Predictions for Selected Farm
                  </h3>
                  <p className="text-xs text-slate-500">
                    Stored in MongoDB with soil inputs and model version
                  </p>
                </div>
                <Link to="/crop-history" className="agri-btn-secondary px-3.5 py-2 text-xs">
                  <FiClock className="h-3.5 w-3.5" />
                  Full History
                </Link>
              </div>

              {farmHistory.length === 0 ? (
                <EmptyState
                  icon={FiCompass}
                  title="No Predictions Yet for This Farm"
                  description="Run Get Crop Recommendation above to generate and save your first ML prediction."
                />
              ) : (
                <div className="space-y-3">
                  {farmHistory.slice(0, 5).map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {getCropMeta(item.recommendedCrop).name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(item.createdAt).toLocaleString()} • {item.modelVersion}
                        </p>
                      </div>
                      <span className="rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
                        {(item.confidence * 100).toFixed(1)}% confidence
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="agri-card p-6 lg:col-span-5">
              <h3 className="text-base font-bold text-slate-900">Active ML Model Metrics</h3>
              <p className="mt-1 text-xs text-slate-500">
                Live evaluation metrics reported by FastAPI (<code>/model-info</code>)
              </p>

              {!modelInfo ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  Start the Python FastAPI service on port 8000 to view live validation metrics.
                </div>
              ) : (
                <div className="mt-4 space-y-3 text-xs">
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">Selected Algorithm</span>
                    <span className="font-bold text-slate-900">{modelInfo.selectedModel}</span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">5-Fold CV Accuracy</span>
                    <span className="font-bold text-agri-primary">
                      {(modelInfo.metrics?.cv_accuracy_mean * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">5-Fold CV Macro F1</span>
                    <span className="font-bold text-agri-primary">
                      {(modelInfo.metrics?.cv_f1_macro_mean * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">Held-Out Test Accuracy</span>
                    <span className="font-bold text-slate-900">
                      {(modelInfo.metrics?.test_accuracy * 100).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">Supported Crop Classes</span>
                    <span className="font-bold text-slate-900">{modelInfo.numClasses}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
