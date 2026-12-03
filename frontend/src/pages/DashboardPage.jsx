import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FiActivity,
  FiAlertTriangle,
  FiCheckCircle,
  FiCloudRain,
  FiCompass,
  FiDatabase,
  FiDroplet,
  FiLayers,
  FiMapPin,
  FiPlus,
  FiRefreshCw,
  FiShield,
  FiTrendingUp,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/common/StatCard';
import EmptyState from '../components/common/EmptyState';
import WeatherIcon from '../components/weather/WeatherIcon';
import { QUICK_ACTIONS } from '../constants/navigation';
import { getCropMeta } from '../constants/crops';
import { useAuth } from '../context/AuthContext';
import {
  fetchCropHistory,
  fetchDiseaseHistory,
  fetchFarms,
  fetchFertilizerHistory,
  fetchHealthStatus,
  fetchIrrigationHistory,
  fetchMySoilRecords,
  fetchWeatherForecast,
  fetchYieldHistory,
  getApiErrorMessage,
} from '../services/api';

const HECTARE_TO_ACRE = 2.47105;

function FarmAreaChart({ farms }) {
  const chartData = useMemo(
    () =>
      (farms || []).map((farm) => ({
        name:
          farm.farmName.length > 14 ? `${farm.farmName.slice(0, 14)}…` : farm.farmName,
        acres: Number(
          (farm.areaUnit === 'hectare'
            ? Number(farm.area) * HECTARE_TO_ACRE
            : Number(farm.area)
          ).toFixed(2)
        ),
      })),
    [farms]
  );

  if (chartData.length === 0) {
    return (
      <EmptyState
        icon={FiLayers}
        title="No Farms Recorded Yet"
        description="Add your farm plots in My Farms to visualize cultivated acreage across your fields."
        actionLabel="Add First Farm"
        actionTo="/farms/new"
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
          <YAxis tick={{ fontSize: 12, fill: '#64748B' }} unit=" ac" />
          <Tooltip formatter={(value) => [`${value} acres`, 'Cultivated Area']} />
          <Bar dataKey="acres" name="Area (Acres)" fill="#166534" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();

  const [healthState, setHealthState] = useState({
    loading: true,
    error: null,
    data: null,
  });

  const [farmState, setFarmState] = useState({
    loading: true,
    error: null,
    farms: [],
    summary: {
      totalFarms: 0,
      totalAreaAcres: 0,
      totalAreaHectares: 0,
      locations: [],
    },
  });
  const [latestPrediction, setLatestPrediction] = useState(null);
  const [soilRecordsCount, setSoilRecordsCount] = useState(0);
  const [weatherPreview, setWeatherPreview] = useState(null);
  const [latestFertilizer, setLatestFertilizer] = useState(null);
  const [latestIrrigation, setLatestIrrigation] = useState(null);
  const [diseaseHistory, setDiseaseHistory] = useState([]);
  const [latestYield, setLatestYield] = useState(null);

  const loadDashboardData = async () => {
    setHealthState((prev) => ({ ...prev, loading: true, error: null }));
    setFarmState((prev) => ({ ...prev, loading: true, error: null }));

    const [
      healthResult,
      farmsResult,
      cropHistResult,
      soilResult,
      fertHistResult,
      irrigHistResult,
      diseaseHistResult,
      yieldHistResult,
    ] = await Promise.allSettled([
      fetchHealthStatus(),
      fetchFarms(),
      fetchCropHistory(),
      fetchMySoilRecords(),
      fetchFertilizerHistory(),
      fetchIrrigationHistory(),
      fetchDiseaseHistory(),
      fetchYieldHistory(),
    ]);

    if (healthResult.status === 'fulfilled') {
      setHealthState({ loading: false, error: null, data: healthResult.value });
    } else {
      setHealthState({
        loading: false,
        error: healthResult.reason?.message || 'Unable to reach Express backend',
        data: null,
      });
    }

    if (farmsResult.status === 'fulfilled') {
      const farmList = farmsResult.value.farms || [];
      setFarmState({
        loading: false,
        error: null,
        farms: farmList,
        summary: farmsResult.value.summary || {
          totalFarms: 0,
          totalAreaAcres: 0,
          totalAreaHectares: 0,
          locations: [],
        },
      });

      const farmWithCoords = farmList.find(
        (f) => f.latitude !== null && f.latitude !== undefined && f.longitude !== null && f.longitude !== undefined
      );
      if (farmWithCoords) {
        try {
          const weatherRes = await fetchWeatherForecast(farmWithCoords._id);
          setWeatherPreview(weatherRes);
        } catch {
          setWeatherPreview(null);
        }
      } else {
        setWeatherPreview(null);
      }
    } else {
      setFarmState((prev) => ({
        ...prev,
        loading: false,
        error: getApiErrorMessage(farmsResult.reason, 'Unable to load farm statistics.'),
      }));
    }

    if (cropHistResult.status === 'fulfilled') {
      const preds = cropHistResult.value.predictions || [];
      setLatestPrediction(preds[0] || null);
    }

    if (soilResult.status === 'fulfilled') {
      setSoilRecordsCount((soilResult.value.records || []).length);
    }

    if (fertHistResult.status === 'fulfilled') {
      setLatestFertilizer((fertHistResult.value.history || [])[0] || null);
    }

    if (irrigHistResult.status === 'fulfilled') {
      setLatestIrrigation((irrigHistResult.value.history || [])[0] || null);
    }

    if (diseaseHistResult.status === 'fulfilled') {
      setDiseaseHistory(diseaseHistResult.value.predictions || []);
    }

    if (yieldHistResult.status === 'fulfilled') {
      setLatestYield((yieldHistResult.value.predictions || [])[0] || null);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const locationSummary =
    farmState.summary.locations.length > 0
      ? farmState.summary.locations.join(' • ')
      : 'No farm locations added yet';

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name || 'Farmer'}`}
      subtitle={
        user?.village
          ? `${user.village}, ${user.district}, ${user.state} (${user.pinCode})`
          : 'Real-time farm overview and advisory hub'
      }
    >
      {/* Farmer Banner + Live Backend Connectivity */}
      <section className="mb-6 grid gap-4 lg:grid-cols-12">
        <div className="agri-card flex flex-col justify-between gap-4 p-5 lg:col-span-7 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center rounded-full bg-agri-secondary px-2.5 py-0.5 text-[11px] font-bold text-agri-primary">
              Authenticated Session
            </span>
            <h2 className="mt-2 text-base font-bold text-slate-900">
              {user?.name} — Farm Locations
            </h2>
            <p className="mt-1 text-xs text-slate-600">{locationSummary}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/farms/new" className="agri-btn-primary px-4 py-2 text-xs">
              <FiPlus className="h-3.5 w-3.5" />
              Add Farm
            </Link>
            <Link to="/farms" className="agri-btn-secondary px-4 py-2 text-xs">
              Manage Farms
            </Link>
          </div>
        </div>

        <div className="agri-card flex items-center justify-between gap-3 p-5 lg:col-span-5">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                healthState.loading
                  ? 'bg-slate-100 text-slate-500'
                  : healthState.error
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-agri-secondary text-agri-primary'
              }`}
            >
              {healthState.loading ? (
                <FiRefreshCw className="h-4 w-4 animate-spin" />
              ) : healthState.error ? (
                <FiAlertTriangle className="h-4 w-4" />
              ) : (
                <FiCheckCircle className="h-4 w-4" />
              )}
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">API &amp; MongoDB Status</p>
              {healthState.loading ? (
                <p className="mt-0.5 text-[11px] text-slate-500">Checking connection...</p>
              ) : healthState.error ? (
                <p className="mt-0.5 text-[11px] text-rose-600">{healthState.error}</p>
              ) : (
                <p className="mt-0.5 text-[11px] text-slate-600">
                  API <strong className="text-agri-primary">online</strong> • DB{' '}
                  <strong className="text-agri-primary">
                    {healthState.data?.database?.state}
                  </strong>{' '}
                  ({healthState.data?.database?.name})
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={loadDashboardData}
            aria-label="Refresh dashboard data"
            className="agri-btn-secondary px-3 py-2 text-xs"
          >
            <FiRefreshCw className={`h-3.5 w-3.5 ${healthState.loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>

      {farmState.error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{farmState.error}</span>
        </div>
      )}

      {/* Primary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Farms"
          value={String(farmState.summary.totalFarms)}
          subtitle={
            farmState.summary.totalFarms === 0
              ? 'Add your first farm plot'
              : `${farmState.summary.locations.length} active location(s)`
          }
          badge="Live DB"
          icon={FiMapPin}
          loading={farmState.loading}
          tone="green"
        />
        <StatCard
          title="Total Cultivated Area"
          value={`${farmState.summary.totalAreaAcres} ac`}
          subtitle={`${farmState.summary.totalAreaHectares} hectares total`}
          badge="Live DB"
          icon={FiLayers}
          loading={farmState.loading}
          tone="green"
        />
        <StatCard
          title="Recommended Crop"
          value={
            latestPrediction
              ? getCropMeta(latestPrediction.recommendedCrop).name
              : '—'
          }
          subtitle={
            latestPrediction
              ? `${(latestPrediction.confidence * 100).toFixed(1)}% confidence • ${
                  latestPrediction.farmId?.farmName || 'Latest farm'
                }`
              : `${soilRecordsCount} soil record(s) • Run ML recommendation`
          }
          badge={latestPrediction ? 'Live ML' : 'Phase 3'}
          icon={FiCompass}
          loading={farmState.loading}
          tone="amber"
        />
        <StatCard
          title="Latest Weather"
          value={weatherPreview ? `${weatherPreview.current.temperature} °C` : '—'}
          subtitle={
            weatherPreview
              ? `${weatherPreview.current.condition} • ${weatherPreview.farm?.farmName}`
              : 'Set farm coordinates on Weather page'
          }
          badge={weatherPreview ? 'Open-Meteo' : 'Phase 4'}
          icon={FiCloudRain}
          loading={farmState.loading}
          tone="sky"
        />
        <StatCard
          title="Irrigation Advisory"
          value={latestIrrigation?.statusLabel || 'Not Checked'}
          subtitle={
            latestIrrigation
              ? `${latestIrrigation.farmId?.farmName || 'Latest farm'} • ${new Date(
                  latestIrrigation.createdAt
                ).toLocaleDateString()}`
              : 'Run check in Irrigation Advisory'
          }
          badge={latestIrrigation ? 'Live Rule' : 'Phase 4'}
          icon={FiDroplet}
          loading={farmState.loading}
          tone="sky"
        />
        <StatCard
          title="Expected Yield"
          value={
            latestYield
              ? `${Number(latestYield.predictedYieldPerHectare).toFixed(2)} t/ha`
              : 'Not Forecast'
          }
          subtitle={
            latestYield
              ? `${latestYield.crop} • Total: ${Number(
                  latestYield.estimatedTotalProduction
                ).toFixed(2)} t`
              : 'Run regression estimate in Yield Prediction'
          }
          badge={latestYield ? 'ML Forecast' : 'Phase 5'}
          icon={FiTrendingUp}
          loading={farmState.loading}
          tone={latestYield ? 'green' : 'slate'}
        />
      </section>

      {/* Quick Actions */}
      <section className="mt-8">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
          <p className="text-xs text-slate-500">
            Jump directly to any AgriSmart AI advisory module
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                to={action.path}
                className="agri-card-hover flex items-center justify-between gap-3 p-4"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${action.accentClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{action.title}</p>
                    <p className="text-xs text-slate-500">{action.subtitle}</p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  {action.phase}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Weather Forecast Preview + Latest Advisories (Phase 4) */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="agri-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Weather &amp; 3-Day Forecast Preview
              </h2>
              <p className="text-xs text-slate-500">
                {weatherPreview
                  ? `${weatherPreview.locationLabel} (${weatherPreview.farm?.farmName})`
                  : 'Connect farm coordinates to view live Open-Meteo weather'}
              </p>
            </div>
            <Link to="/weather" className="agri-btn-secondary px-3.5 py-1.5 text-xs">
              Full Forecast
            </Link>
          </div>

          {weatherPreview ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-3">
                  <WeatherIcon icon={weatherPreview.current.icon} className="h-8 w-8" />
                  <div>
                    <p className="text-xl font-extrabold text-slate-900">
                      {weatherPreview.current.temperature} °C
                    </p>
                    <p className="text-xs text-slate-600">{weatherPreview.current.condition}</p>
                  </div>
                </div>
                <div className="flex gap-4 text-xs text-slate-600">
                  <span>Humidity: <strong>{weatherPreview.current.humidity}%</strong></span>
                  <span>Wind: <strong>{weatherPreview.current.windSpeed} km/h</strong></span>
                  <span>Rain: <strong>{weatherPreview.current.precipitation} mm</strong></span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {(weatherPreview.daily || []).slice(0, 3).map((day) => (
                  <div
                    key={day.date}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
                  >
                    <p className="font-bold text-slate-800">
                      {new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {day.tempMax}° / {day.tempMin}°
                      </span>
                      <span className="text-sky-700">{day.precipitationSum} mm</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={FiCloudRain}
              title="No Farm Coordinates Set Yet"
              description="Open the Weather page to search your village or district via Open-Meteo and save farm coordinates."
              actionLabel="Set Farm Weather Location"
              actionTo="/weather"
            />
          )}
        </div>

        <div className="agri-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Latest Farm Advisories</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Recent Fertilizer &amp; Irrigation guidance from MongoDB
            </p>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800">Fertilizer Advisory</p>
                  <Link
                    to="/fertilizer-advisory"
                    className="text-[11px] font-semibold text-agri-primary hover:underline"
                  >
                    Open
                  </Link>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {latestFertilizer
                    ? `${latestFertilizer.farmId?.farmName || 'Farm'} (${
                        latestFertilizer.selectedCrop || 'General'
                      }): ${latestFertilizer.statusLabel}`
                    : 'No fertilizer advisory generated yet.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800">Irrigation Advisory</p>
                  <Link
                    to="/irrigation-advisory"
                    className="text-[11px] font-semibold text-agri-primary hover:underline"
                  >
                    Open
                  </Link>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {latestIrrigation
                    ? `${latestIrrigation.farmId?.farmName || 'Farm'} (${
                        latestIrrigation.selectedCrop || 'No crop'
                      }): ${latestIrrigation.statusLabel}`
                    : 'No irrigation advisory checked yet.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/fertilizer-advisory" className="agri-btn-secondary flex-1 px-3 py-2 text-xs">
              Fertilizer Guidance
            </Link>
            <Link to="/irrigation-advisory" className="agri-btn-secondary flex-1 px-3 py-2 text-xs">
              Irrigation Check
            </Link>
          </div>
        </div>
      </section>

      {/* Charts + Real Farm Activity */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="agri-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Cultivated Area by Farm Plot
              </h2>
              <p className="text-xs text-slate-500">
                Live acreage breakdown from your MongoDB farm records
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-agri-secondary px-2.5 py-1 text-[11px] font-semibold text-agri-primary">
              <FiDatabase className="h-3 w-3" />
              MongoDB Live
            </span>
          </div>

          <FarmAreaChart farms={farmState.farms} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="agri-card p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Recent Farm Records</h2>
              <Link to="/farms" className="text-xs font-semibold text-agri-primary hover:underline">
                View All
              </Link>
            </div>

            {farmState.farms.length === 0 ? (
              <EmptyState
                icon={FiActivity}
                title="No Farm Activity Yet"
                description="Once you register a farm, recent farm additions and updates will appear here."
                actionLabel="Add Farm"
                actionTo="/farms/new"
              />
            ) : (
              <div className="space-y-3">
                {farmState.farms.slice(0, 4).map((farm) => (
                  <Link
                    key={farm._id}
                    to={`/farms/${farm._id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-emerald-200 hover:bg-agri-secondary/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{farm.farmName}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {farm.village}, {farm.district} • {farm.soilType}
                      </p>
                    </div>
                    <span className="ml-3 shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-agri-primary shadow-xs">
                      {farm.area} {farm.areaUnit}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="agri-card p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Disease Detection History</h2>
              <Link
                to="/disease-detection"
                className="text-xs font-semibold text-agri-primary hover:underline"
              >
                {diseaseHistory.length > 0 ? 'Scan / View All' : 'Open Scanner'}
              </Link>
            </div>
            {diseaseHistory.length === 0 ? (
              <EmptyState
                icon={FiShield}
                badge="Phase 5 (MobileNetV2)"
                title="No Leaf Scans Recorded"
                description="Uploaded leaf images and preliminary confidence results will appear here."
                actionLabel="Scan Leaf Image"
                actionTo="/disease-detection"
              />
            ) : (
              <div className="space-y-3">
                {diseaseHistory.slice(0, 3).map((scan) => (
                  <Link
                    key={scan._id}
                    to="/disease-detection"
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-emerald-200 hover:bg-agri-secondary/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={scan.imageUrl}
                        alt={scan.predictedDisease}
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover bg-white"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {scan.predictedCrop} — {scan.predictedDisease}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {scan.farmId?.farmName || 'Farm'} •{' '}
                          {new Date(scan.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        scan.isUncertain
                          ? 'bg-agri-accentSoft text-amber-800'
                          : 'bg-agri-secondary text-agri-primary'
                      }`}
                    >
                      {(scan.confidence * 100).toFixed(1)}%
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </DashboardLayout>
  );
}
