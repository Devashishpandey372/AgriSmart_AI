import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiAlertCircle, FiArrowLeft } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import FarmForm from '../components/farms/FarmForm';
import {
  fetchFarmById,
  getApiErrorMessage,
  getApiFieldErrors,
  updateFarm,
} from '../services/api';

export default function EditFarmPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [farm, setFarm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState({});

  useEffect(() => {
    let active = true;
    async function loadFarm() {
      setLoading(true);
      setLoadError('');
      try {
        const data = await fetchFarmById(id);
        if (active) setFarm(data.farm);
      } catch (err) {
        if (active) {
          setLoadError(getApiErrorMessage(err, 'Unable to load farm details.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadFarm();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerError('');
    setServerFieldErrors({});
    try {
      await updateFarm(id, formData);
      navigate(`/farms/${id}`, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to update farm.'));
      setServerFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Edit Farm"
      subtitle="Update farm plot measurements, location, crops, and irrigation details"
    >
      <div className="agri-card mx-auto max-w-4xl p-6 sm:p-8">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-10 rounded-xl bg-slate-100" />
            <div className="h-10 rounded-xl bg-slate-100" />
            <div className="h-10 rounded-xl bg-slate-100" />
          </div>
        ) : loadError ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{loadError}</span>
            </div>
            <Link to="/farms" className="agri-btn-secondary">
              <FiArrowLeft className="h-4 w-4" />
              Back to My Farms
            </Link>
          </div>
        ) : (
          <FarmForm
            initialValues={farm}
            submitLabel="Update Farm"
            submitting={submitting}
            serverError={serverError}
            serverFieldErrors={serverFieldErrors}
            cancelTo={`/farms/${id}`}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
