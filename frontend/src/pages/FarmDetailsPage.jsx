import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FiAlertCircle,
  FiArrowLeft,
  FiDroplet,
  FiEdit2,
  FiLayers,
  FiMapPin,
  FiTrash2,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import ConfirmModal from '../components/common/ConfirmModal';
import { deleteFarm, fetchFarmById, getApiErrorMessage } from '../services/api';

export default function FarmDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [farm, setFarm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchFarmById(id);
        if (active) setFarm(data.farm);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Unable to load farm details.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteFarm(id);
      navigate('/farms', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete farm.'));
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout
      title={farm?.farmName || 'Farm Details'}
      subtitle="Detailed farm specifications and advisory readiness"
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/farms" className="agri-btn-secondary px-4 py-2 text-xs">
            <FiArrowLeft className="h-4 w-4" />
            Back to My Farms
          </Link>

          {farm && (
            <div className="flex items-center gap-2.5">
              <Link to={`/farms/${farm._id}/edit`} className="agri-btn-secondary px-4 py-2 text-xs">
                <FiEdit2 className="h-3.5 w-3.5" />
                Edit Farm
              </Link>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
              >
                <FiTrash2 className="h-3.5 w-3.5" />
                Delete Farm
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="agri-card h-64 animate-pulse p-6" />
        ) : error ? (
          <div className="agri-card p-6">
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        ) : (
          <div className="agri-card p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
              <div>
                <span className="inline-flex items-center rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
                  {farm.soilType} Soil
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900">{farm.farmName}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                  <FiMapPin className="h-4 w-4 text-agri-primary" />
                  {farm.location} — {farm.village}, {farm.district}, {farm.state} ({farm.pinCode})
                </p>
              </div>

              <div className="rounded-2xl bg-agri-secondary/60 px-5 py-3 text-right">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-agri-primary">
                  Cultivated Area
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {farm.area} {farm.areaUnit}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <FiLayers className="h-3.5 w-3.5 text-agri-primary" />
                  Soil Type
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">{farm.soilType}</p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <FiDroplet className="h-3.5 w-3.5 text-sky-600" />
                  Irrigation Availability
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {farm.irrigationAvailable}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">Current Crop</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {farm.currentCrop || 'Not specified'}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-semibold text-slate-500">Previous Crop</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {farm.previousCrop || 'Not specified'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 text-xs text-slate-500">
              <span>Created: {new Date(farm.createdAt).toLocaleString()}</span>
              <span>Last Updated: {new Date(farm.updatedAt).toLocaleString()}</span>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Farm Record?"
        message={`Are you sure you want to delete "${farm?.farmName}"? This action cannot be undone.`}
        confirmLabel="Delete Farm"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </DashboardLayout>
  );
}
