import { useEffect, useState } from 'react';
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
  FiRefreshCw,
  FiShield,
  FiTrendingUp,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/common/StatCard';
import EmptyState from '../components/common/EmptyState';
import { QUICK_ACTIONS } from '../constants/navigation';
import { fetchHealthStatus } from '../services/api';

function SoilMetricsChart({ records }) {
  if (!records || records.length === 0) {
    return (
      <EmptyState
        icon={FiLayers}
        badge="Awaiting Real Soil Records"
        title="No Soil Nutrient History Yet"
        description="Once you add a farm in Phase 2 and submit soil parameters in Phase 3, Nitrogen (N), Phosphorus (P), and Potassium (K) trends will plot here from MongoDB."
        actionLabel="Explore Soil Module"
        actionTo="/soil"
      />
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={records} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
          <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
          <Tooltip />
          <Bar dataKey="nitrogen" name="Nitrogen (N)" fill="#166534" radius={[6, 6, 0, 0]} />
          <Bar dataKey="phosphorus" name="Phosphorus (P)" fill="#22C55E" radius={[6, 6, 0, 0]} />
          <Bar dataKey="potassium" name="Potassium (K)" fill="#EAB308" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function DashboardPage() {
  const [healthState, setHealthState] = useState({
    loading: true,
    error: null,
    data: null,
  });

  // Phase 1 has no user/farm records yet; later phases populate these from MongoDB.
  const soilRecords = [];

  const loadHealth = async () => {
    setHealthState({ loading: true, error: null, data: null });
    try {
      const data = await fetchHealthStatus();
      setHealthState({ loading: false, error: null, data });
    } catch (err) {
      setHealthState({
        loading: false,
        error: err?.message || 'Unable to reach Express backend',
        data: null,
      });
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <DashboardLayout
      title="Farmer Dashboard"
      subtitle="Real-time platform connectivity and farm decision overview"
    >
      {/* Backend & MongoDB Live Connectivity Card */}
      <section className="mb-6">
        <div className="agri-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                healthState.loading
                  ? 'bg-slate-100 text-slate-500'
                  : healthState.error
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-agri-secondary text-agri-primary'
              }`}
            >
              {healthState.loading ? (
                <FiRefreshCw className="h-5 w-5 animate-spin" />
              ) : healthState.error ? (
                <FiAlertTriangle className="h-5 w-5" />
              ) : (
                <FiCheckCircle className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Live Backend &amp; MongoDB Connection
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  GET /api/health
                </span>
              </div>
              {healthState.loading ? (
                <p className="mt-1 text-xs text-slate-500">
                  Checking Express server and MongoDB connection...
                </p>
              ) : healthState.error ? (
                <p className="mt-1 text-xs text-rose-600">
                  Backend unreachable ({healthState.error}). Start the Express server on port 5000.
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-600">
                  Express API is <strong className="text-agri-primary">online</strong> • MongoDB{' '}
                  <strong className="text-agri-primary">
                    {healthState.data?.database?.state}
                  </strong>{' '}
                  ({healthState.data?.database?.name}) • Uptime:{' '}
                  {healthState.data?.uptimeSeconds ?? 0}s
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={loadHealth}
            className="agri-btn-secondary shrink-0 px-4 py-2 text-xs"
          >
            <FiRefreshCw className={`h-3.5 w-3.5 ${healthState.loading ? 'animate-spin' : ''}`} />
            Verify Connection
          </button>
        </div>
      </section>

      {/* Primary KPI Cards (Honest empty state — no fabricated user metrics) */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Farms"
          value="0"
          subtitle="No farms registered yet"
          badge="Phase 2"
          icon={FiMapPin}
          loading={healthState.loading}
          tone="green"
        />
        <StatCard
          title="Total Cultivated Area"
          value="0 ac"
          subtitle="Add a farm plot to track acreage"
          badge="Phase 2"
          icon={FiLayers}
          loading={healthState.loading}
          tone="green"
        />
        <StatCard
          title="Recommended Crop"
          value="—"
          subtitle="Run soil analysis for ML prediction"
          badge="Phase 3"
          icon={FiCompass}
          loading={healthState.loading}
          tone="amber"
        />
        <StatCard
          title="Latest Weather"
          value="—"
          subtitle="Connect farm location for live forecast"
          badge="Phase 4"
          icon={FiCloudRain}
          loading={healthState.loading}
          tone="sky"
        />
        <StatCard
          title="Irrigation Advisory"
          value="Pending"
          subtitle="Requires farm & weather data"
          badge="Phase 4"
          icon={FiDroplet}
          loading={healthState.loading}
          tone="sky"
        />
        <StatCard
          title="Expected Yield"
          value="—"
          subtitle="Regression model estimates arrive in Phase 5"
          badge="Phase 5"
          icon={FiTrendingUp}
          loading={healthState.loading}
          tone="slate"
        />
      </section>

      {/* Quick Actions */}
      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
            <p className="text-xs text-slate-500">
              Jump directly to any AgriSmart AI advisory module
            </p>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* Charts + Activity Empty States */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="agri-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Soil NPK &amp; Analysis Overview
              </h2>
              <p className="text-xs text-slate-500">
                Powered by Recharts — renders verified soil records from MongoDB
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-agri-secondary px-2.5 py-1 text-[11px] font-semibold text-agri-primary">
              <FiDatabase className="h-3 w-3" />
              Live Data Ready
            </span>
          </div>

          <SoilMetricsChart records={soilRecords} />
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="agri-card p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Disease Detection History</h2>
              <FiShield className="h-4 w-4 text-slate-400" />
            </div>
            <EmptyState
              icon={FiShield}
              badge="Phase 5 (MobileNetV2)"
              title="No Leaf Scans Recorded"
              description="Uploaded leaf images and preliminary confidence results will appear here."
              actionLabel="View Disease Module"
              actionTo="/disease-detection"
            />
          </div>

          <div className="agri-card p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
              <FiActivity className="h-4 w-4 text-slate-400" />
            </div>
            <EmptyState
              icon={FiActivity}
              title="Activity Timeline Empty"
              description="Farm updates, soil tests, and crop recommendations will be logged chronologically starting in Phase 2."
              actionLabel="View Farms Module"
              actionTo="/farms"
            />
          </div>
        </div>
      </section>
    </DashboardLayout>
  );
}
