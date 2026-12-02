import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertCircle,
  FiDroplet,
  FiEdit2,
  FiEye,
  FiLayers,
  FiMapPin,
  FiPlus,
  FiTrash2,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import StatCard from '../components/common/StatCard';
import EmptyState from '../components/common/EmptyState';
import ConfirmModal from '../components/common/ConfirmModal';
import { deleteFarm, fetchFarms, getApiErrorMessage } from '../services/api';

export default function FarmsPage() {
  const [farms, setFarms] = useState([]);
  const [summary, setSummary] = useState({
    totalFarms: 0,
    totalAreaAcres: 0,
    totalAreaHectares: 0,
    locations: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [farmToDelete, setFarmToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadFarms = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchFarms();
      setFarms(data.farms || []);
      setSummary(
        data.summary || {
          totalFarms: 0,
          totalAreaAcres: 0,
          totalAreaHectares: 0,
          locations: [],
        }
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load your farms.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFarms();
  }, []);

  const handleConfirmDelete = async () => {
    if (!farmToDelete) return;
    setDeleting(true);
    try {
      await deleteFarm(farmToDelete._id);
      setFarmToDelete(null);
      await loadFarms();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete farm.'));
      setFarmToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title="My Farms"
      subtitle="Manage your farm plots, cultivated area, soil types, and irrigation status"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-600">
            All farm records belong strictly to your authenticated farmer account.
          </p>
        </div>
        <Link to="/farms/new" className="agri-btn-primary">
          <FiPlus className="h-4 w-4" />
          Add New Farm
        </Link>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Farm Summary KPIs */}
      <section className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Farms"
          value={String(summary.totalFarms)}
          subtitle={
            summary.totalFarms === 1 ? '1 registered farm plot' : `${summary.totalFarms} registered farm plots`
          }
          icon={FiMapPin}
          loading={loading}
          tone="green"
        />
        <StatCard
          title="Total Cultivated Area"
          value={`${summary.totalAreaAcres} ac`}
          subtitle={`Equivalent to ${summary.totalAreaHectares} hectares`}
          icon={FiLayers}
          loading={loading}
          tone="amber"
        />
        <StatCard
          title="Active Locations"
          value={String(summary.locations.length)}
          subtitle={
            summary.locations.length > 0
              ? summary.locations.slice(0, 2).join(' • ')
              : 'No locations recorded yet'
          }
          icon={FiDroplet}
          loading={loading}
          tone="sky"
        />
      </section>

      {/* Farm Cards or Empty State */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="agri-card h-56 animate-pulse p-6" />
          ))}
        </div>
      ) : farms.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiMapPin}
            title="No Farms Added Yet"
            description="Register your first farm plot to start tracking acreage, soil types, and crop history."
            actionLabel="Add Your First Farm"
            actionTo="/farms/new"
          />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {farms.map((farm) => (
            <div key={farm._id} className="agri-card-hover flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">{farm.farmName}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {farm.village}, {farm.district}, {farm.state} ({farm.pinCode})
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-agri-secondary px-2.5 py-1 text-xs font-bold text-agri-primary">
                    {farm.area} {farm.areaUnit}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
                  <div>
                    <p className="text-slate-400">Soil Type</p>
                    <p className="mt-0.5 font-semibold text-slate-800">{farm.soilType}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Irrigation</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {farm.irrigationAvailable}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Current Crop</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {farm.currentCrop || 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Previous Crop</p>
                    <p className="mt-0.5 font-semibold text-slate-800">
                      {farm.previousCrop || 'Not specified'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <Link
                  to={`/farms/${farm._id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-agri-secondary/70 px-3 py-2 text-xs font-semibold text-agri-primary transition hover:bg-agri-secondary"
                >
                  <FiEye className="h-3.5 w-3.5" />
                  Details
                </Link>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/farms/${farm._id}/edit`}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-agri-primary/40 hover:text-agri-primary"
                  >
                    <FiEdit2 className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => setFarmToDelete(farm)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(farmToDelete)}
        title="Delete Farm Record?"
        message={`Are you sure you want to permanently remove "${farmToDelete?.farmName}"? This action cannot be undone.`}
        confirmLabel="Delete Farm"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setFarmToDelete(null)}
      />
    </DashboardLayout>
  );
}
