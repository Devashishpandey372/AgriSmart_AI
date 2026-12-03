import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiActivity,
  FiAlertCircle,
  FiAlertTriangle,
  FiBookOpen,
  FiCheckCircle,
  FiClock,
  FiInfo,
  FiLayers,
  FiMapPin,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import { CROP_METADATA } from '../constants/crops';
import {
  fetchFarms,
  fetchFertilizerHistory,
  generateFertilizerAdvisory,
  getApiErrorMessage,
} from '../services/api';

const CROP_OPTIONS = Object.entries(CROP_METADATA).map(([key, meta]) => ({
  key,
  label: meta.name,
}));

function getStatusBadgeClass(status) {
  if (status === 'Within Crop Reference') {
    return 'bg-agri-secondary text-agri-primary border-emerald-200';
  }
  if (status === 'Lower than Crop Reference') {
    return 'bg-agri-accentSoft text-amber-900 border-amber-200';
  }
  if (status === 'Higher than Crop Reference') {
    return 'bg-sky-50 text-sky-800 border-sky-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export default function FertilizerAdvisoryPage() {
  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [customCrop, setCustomCrop] = useState('');

  const [advisory, setAdvisory] = useState(null);
  const [history, setHistory] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [missingSoil, setMissingSoil] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      setFarmsLoading(true);
      try {
        const [farmsRes, histRes] = await Promise.all([
          fetchFarms(),
          fetchFertilizerHistory(),
        ]);
        if (!active) return;
        const list = farmsRes.farms || [];
        setFarms(list);
        if (list.length > 0) setSelectedFarmId(list[0]._id);
        setHistory(histRes.history || []);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load farms.'));
      } finally {
        if (active) setFarmsLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!selectedFarmId) return;

    const cropToSend =
      selectedCrop === '__custom__' ? customCrop.trim() : selectedCrop;

    setGenerating(true);
    setError('');
    setMissingSoil(false);
    try {
      const data = await generateFertilizerAdvisory({
        farmId: selectedFarmId,
        ...(cropToSend ? { crop: cropToSend } : {}),
      });
      setAdvisory(data);
      const histRes = await fetchFertilizerHistory(selectedFarmId);
      setHistory(histRes.history || []);
    } catch (err) {
      if (err?.response?.data?.code === 'MISSING_SOIL_RECORD') {
        setMissingSoil(true);
      }
      setAdvisory(null);
      setError(getApiErrorMessage(err, 'Unable to generate fertilizer advisory.'));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <DashboardLayout
      title="Fertilizer Advisory"
      subtitle="Rule-based soil nutrient comparison, pH interpretation, and balanced guidance"
    >
      {farmsLoading ? (
        <div className="agri-card h-64 animate-pulse p-6" />
      ) : farms.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiMapPin}
            title="Add a Farm to Continue"
            description="Register a farm and record a soil analysis before generating a fertilizer advisory."
            actionLabel="Add Your First Farm"
            actionTo="/farms/new"
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Request Form */}
          <form onSubmit={handleGenerate} className="agri-card p-6">
            <div className="grid gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label
                  htmlFor="fertFarm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Select Farm *
                </label>
                <select
                  id="fertFarm"
                  value={selectedFarmId}
                  onChange={(e) => {
                    setSelectedFarmId(e.target.value);
                    setAdvisory(null);
                    setError('');
                    setMissingSoil(false);
                  }}
                  className="agri-input"
                >
                  {farms.map((farm) => (
                    <option key={farm._id} value={farm._id}>
                      {farm.farmName} ({farm.village}, {farm.district})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="fertCrop"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Target Crop (Optional)
                </label>
                <select
                  id="fertCrop"
                  value={selectedCrop}
                  onChange={(e) => setSelectedCrop(e.target.value)}
                  className="agri-input"
                >
                  <option value="">Auto (Use latest ML prediction / farm crop)</option>
                  {CROP_OPTIONS.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                  <option value="__custom__">Other crop (enter manually)</option>
                </select>
              </div>

              <div className="flex items-end md:col-span-3">
                <button
                  type="submit"
                  disabled={generating}
                  className="agri-btn-primary w-full py-2.5"
                >
                  <FiActivity className="h-4 w-4" />
                  {generating ? 'Analyzing...' : 'Get Fertilizer Advisory'}
                </button>
              </div>
            </div>

            {selectedCrop === '__custom__' && (
              <div className="mt-4 max-w-md">
                <label
                  htmlFor="customCrop"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Enter Crop Name
                </label>
                <input
                  id="customCrop"
                  type="text"
                  value={customCrop}
                  onChange={(e) => setCustomCrop(e.target.value)}
                  placeholder="e.g., Wheat, Mustard, Soybean"
                  className="agri-input"
                />
              </div>
            )}
          </form>

          {/* Error / Missing Soil Prompt */}
          {error && (
            <div className="agri-card border-rose-200 bg-rose-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-2.5 text-xs text-rose-800">
                  <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-bold">Cannot Generate Fertilizer Advisory Yet</p>
                    <p className="mt-0.5">{error}</p>
                  </div>
                </div>
                {missingSoil && (
                  <Link to="/soil" className="agri-btn-primary px-4 py-2 text-xs">
                    <FiLayers className="h-3.5 w-3.5" />
                    Record Soil Analysis
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Advisory Result */}
          {advisory && (
            <div className="space-y-6">
              {/* Summary Header + Latest Soil Report */}
              <div className="agri-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
                      {advisory.cropSource === 'prediction'
                        ? 'Crop from Latest ML Prediction'
                        : advisory.cropSource === 'manual'
                        ? 'Manually Selected Crop'
                        : advisory.cropSource === 'farm_current'
                        ? 'From Farm Current Crop'
                        : 'No Crop Selected'}
                    </span>
                    <h2 className="mt-2.5 text-xl font-extrabold text-slate-900">
                      {advisory.selectedCrop
                        ? `Nutrient Guidance for ${advisory.selectedCrop}`
                        : 'General Soil Health Summary'}
                    </h2>
                    <p className="mt-1 text-xs text-slate-600">{advisory.explanation}</p>
                  </div>

                  <div className="rounded-xl bg-slate-50 px-4 py-2.5 text-right text-xs">
                    <p className="font-semibold text-slate-500">Latest Soil Record</p>
                    <p className="font-bold text-slate-900">
                      {new Date(advisory.soilSummary.recordedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* NPK Status Cards */}
                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  {Object.values(advisory.nutrientStatus).map((item) => (
                    <div
                      key={item.key}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-slate-500">{item.nutrient}</p>
                          <p className="mt-1 text-2xl font-extrabold text-slate-900">
                            {item.recordedValue}
                          </p>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${getStatusBadgeClass(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      {item.referenceRange && (
                        <p className="mt-2 text-[11px] font-medium text-slate-500">
                          Dataset Reference Band: {item.referenceRange.minTypical} –{' '}
                          {item.referenceRange.maxTypical}
                        </p>
                      )}

                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        {item.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Soil pH + Practical Guidance */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="agri-card p-6 lg:col-span-5">
                  <h3 className="text-base font-bold text-slate-900">Soil pH Interpretation</h3>
                  <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Recorded pH</span>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-agri-primary shadow-xs">
                        {advisory.phInterpretation.band}
                      </span>
                    </div>
                    <p className="mt-1 text-3xl font-extrabold text-slate-900">
                      {advisory.phInterpretation.value}
                    </p>
                    {advisory.phInterpretation.cropPhComparison && (
                      <p className="mt-2 text-xs font-semibold text-slate-700">
                        {advisory.phInterpretation.cropPhComparison}
                      </p>
                    )}
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {advisory.phInterpretation.availabilityConcern}
                    </p>
                  </div>
                </div>

                <div className="agri-card p-6 lg:col-span-7">
                  <h3 className="text-base font-bold text-slate-900">
                    Practical Fertilizer &amp; Soil Guidance
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {advisory.advisory.map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs leading-relaxed text-slate-700"
                      >
                        <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-agri-primary" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Limitations & Sources */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="agri-card border-amber-200 bg-agri-accentSoft/40 p-6">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
                    <FiAlertTriangle className="h-4 w-4 text-amber-700" />
                    Important Limitations
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-amber-950">
                    {advisory.limitations.map((lim, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <FiInfo className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{lim}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="agri-card p-6">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                    <FiBookOpen className="h-4 w-4 text-agri-primary" />
                    Reference Sources
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
                    {advisory.sources.map((src, idx) => (
                      <li key={idx} className="rounded-xl bg-slate-50 p-3">
                        <p className="font-bold text-slate-800">{src.title}</p>
                        <p className="mt-0.5">{src.scope}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Recent Fertilizer Advisory History */}
          <div className="agri-card p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <FiClock className="h-4 w-4 text-agri-primary" />
                Recent Fertilizer Advisories
              </h3>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">
                No fertilizer advisories generated yet. Select a farm above to generate one.
              </p>
            ) : (
              <div className="space-y-2.5">
                {history.slice(0, 5).map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {item.farmId?.farmName || 'Farm'} — {item.selectedCrop || 'General Soil'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.statusLabel} • {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs">
                      pH: {item.summary?.phBand || '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
