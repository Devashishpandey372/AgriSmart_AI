import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiCloudRain,
  FiDroplet,
  FiInfo,
  FiMapPin,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import { CROP_METADATA } from '../constants/crops';
import {
  fetchFarms,
  fetchIrrigationHistory,
  generateIrrigationAdvisory,
  getApiErrorMessage,
} from '../services/api';

const CROP_OPTIONS = Object.entries(CROP_METADATA).map(([key, meta]) => ({
  key,
  label: meta.name,
}));

function getIrrigationBadge(status) {
  switch (status) {
    case 'Irrigation may be needed':
      return {
        wrap: 'border-amber-200 bg-agri-accentSoft/60 text-amber-950',
        pill: 'bg-amber-600 text-white',
      };
    case 'Rainfall may reduce irrigation needs':
      return {
        wrap: 'border-emerald-200 bg-agri-secondary/60 text-emerald-950',
        pill: 'bg-agri-primary text-white',
      };
    case 'Monitor soil conditions':
      return {
        wrap: 'border-sky-200 bg-sky-50 text-sky-950',
        pill: 'bg-sky-700 text-white',
      };
    default:
      return {
        wrap: 'border-slate-200 bg-slate-100/80 text-slate-800',
        pill: 'bg-slate-600 text-white',
      };
  }
}

export default function IrrigationAdvisoryPage() {
  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('');
  const [customCrop, setCustomCrop] = useState('');

  const [advisory, setAdvisory] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      setFarmsLoading(true);
      try {
        const [farmsRes, histRes] = await Promise.all([
          fetchFarms(),
          fetchIrrigationHistory(),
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

  const handleCheck = async (e) => {
    e.preventDefault();
    if (!selectedFarmId) return;

    const cropToSend =
      selectedCrop === '__custom__' ? customCrop.trim() : selectedCrop;

    setLoading(true);
    setError('');
    try {
      const data = await generateIrrigationAdvisory({
        farmId: selectedFarmId,
        ...(cropToSend ? { crop: cropToSend } : {}),
      });
      setAdvisory(data);
      const histRes = await fetchIrrigationHistory(selectedFarmId);
      setHistory(histRes.history || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to generate irrigation advisory.'));
    } finally {
      setLoading(false);
    }
  };

  const statusStyle = advisory ? getIrrigationBadge(advisory.irrigationStatus) : null;

  return (
    <DashboardLayout
      title="Irrigation Advisory"
      subtitle="Weather- and rainfall-aware irrigation guidance (estimate only — no soil sensors)"
    >
      {farmsLoading ? (
        <div className="agri-card h-64 animate-pulse p-6" />
      ) : farms.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiMapPin}
            title="Add a Farm to Continue"
            description="Register a farm and set its location coordinates on the Weather page before checking irrigation advisory."
            actionLabel="Add Your First Farm"
            actionTo="/farms/new"
          />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Selector Form */}
          <form onSubmit={handleCheck} className="agri-card p-6">
            <div className="grid gap-4 md:grid-cols-12">
              <div className="md:col-span-5">
                <label
                  htmlFor="irrigFarm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Select Farm *
                </label>
                <select
                  id="irrigFarm"
                  value={selectedFarmId}
                  onChange={(e) => {
                    setSelectedFarmId(e.target.value);
                    setAdvisory(null);
                    setError('');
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
                  htmlFor="irrigCrop"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Target Crop (Optional)
                </label>
                <select
                  id="irrigCrop"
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
                <button type="submit" disabled={loading} className="agri-btn-primary w-full py-2.5">
                  <FiDroplet className="h-4 w-4" />
                  {loading ? 'Checking...' : 'Check Irrigation'}
                </button>
              </div>
            </div>

            {selectedCrop === '__custom__' && (
              <div className="mt-4 max-w-md">
                <label
                  htmlFor="irrigCustomCrop"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Enter Crop Name
                </label>
                <input
                  id="irrigCustomCrop"
                  type="text"
                  value={customCrop}
                  onChange={(e) => setCustomCrop(e.target.value)}
                  placeholder="e.g., Wheat, Mustard"
                  className="agri-input"
                />
              </div>
            )}
          </form>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {advisory && (
            <div className="space-y-6">
              {/* Primary Status Card */}
              <div className={`agri-card border p-6 ${statusStyle.wrap}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${statusStyle.pill}`}
                    >
                      {advisory.irrigationStatus}
                    </span>
                    <h2 className="mt-3 text-xl font-extrabold text-slate-900">
                      {advisory.farm.farmName}
                      {advisory.selectedCrop ? ` — ${advisory.selectedCrop}` : ''}
                    </h2>
                    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
                      {advisory.reason}
                    </p>
                  </div>

                  {advisory.cropWaterDemand && (
                    <div className="rounded-xl bg-white/80 px-4 py-2.5 text-right text-xs shadow-xs">
                      <p className="text-slate-500">Crop Water Profile</p>
                      <p className="font-extrabold capitalize text-slate-900">
                        {advisory.cropWaterDemand} Demand
                      </p>
                    </div>
                  )}
                </div>

                {advisory.missingData?.includes('weather_data') && (
                  <div className="mt-4">
                    <Link to="/weather" className="agri-btn-primary px-4 py-2 text-xs">
                      <FiCloudRain className="h-3.5 w-3.5" />
                      Set Farm Weather Coordinates
                    </Link>
                  </div>
                )}

                <div className="mt-5 rounded-2xl bg-white/85 p-4 text-xs text-slate-800 shadow-xs">
                  <p className="flex items-center gap-1.5 font-bold text-slate-900">
                    <FiCheckCircle className="h-4 w-4 text-agri-primary" />
                    Suggested Monitoring Action
                  </p>
                  <p className="mt-1 leading-relaxed">{advisory.suggestedAction}</p>
                </div>
              </div>

              {/* Weather & Rainfall Breakdown */}
              {advisory.weatherSummary && (
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="agri-card p-6">
                    <h3 className="text-base font-bold text-slate-900">
                      Current Weather Summary
                    </h3>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-slate-50 p-3.5">
                        <p className="text-slate-500">Temperature</p>
                        <p className="mt-1 text-lg font-extrabold text-slate-900">
                          {advisory.weatherSummary.temperature} °C
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3.5">
                        <p className="text-slate-500">Humidity</p>
                        <p className="mt-1 text-lg font-extrabold text-slate-900">
                          {advisory.weatherSummary.humidity}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3.5">
                        <p className="text-slate-500">Current Rain</p>
                        <p className="mt-1 text-lg font-extrabold text-slate-900">
                          {advisory.weatherSummary.precipitation} mm
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3.5">
                        <p className="text-slate-500">Condition</p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {advisory.weatherSummary.condition}
                        </p>
                      </div>
                    </div>
                  </div>

                  {advisory.expectedRainfall && (
                    <div className="agri-card p-6">
                      <h3 className="text-base font-bold text-slate-900">
                        Upcoming Rainfall Forecast
                      </h3>
                      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl bg-sky-50/70 p-3.5">
                          <p className="text-slate-600">Next 24 Hours</p>
                          <p className="mt-1 text-lg font-extrabold text-sky-900">
                            {advisory.expectedRainfall.next24hMm} mm
                          </p>
                        </div>
                        <div className="rounded-xl bg-sky-50/70 p-3.5">
                          <p className="text-slate-600">Next 48 Hours</p>
                          <p className="mt-1 text-lg font-extrabold text-sky-900">
                            {advisory.expectedRainfall.next48hMm} mm
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3.5">
                          <p className="text-slate-500">7-Day Total</p>
                          <p className="mt-1 text-lg font-extrabold text-slate-900">
                            {advisory.expectedRainfall.next7DaysMm} mm
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3.5">
                          <p className="text-slate-500">48h Max Rain Prob.</p>
                          <p className="mt-1 text-lg font-extrabold text-slate-900">
                            {advisory.expectedRainfall.maxProbability48h}%
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Limitations Card */}
              <div className="agri-card border-amber-200 bg-agri-accentSoft/40 p-6">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
                  <FiAlertTriangle className="h-4 w-4 text-amber-700" />
                  Important Estimate &amp; Sensor Limitations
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
            </div>
          )}

          {/* History */}
          <div className="agri-card p-6">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
              <FiClock className="h-4 w-4 text-agri-primary" />
              Recent Irrigation Advisories
            </h3>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">
                No irrigation advisories checked yet. Select a farm above to run an assessment.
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
                        {item.farmId?.farmName || 'Farm'}
                        {item.selectedCrop ? ` — ${item.selectedCrop}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-800 shadow-xs">
                      {item.statusLabel}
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
