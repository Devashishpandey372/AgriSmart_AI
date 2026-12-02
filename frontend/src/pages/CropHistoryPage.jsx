import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiClock, FiCompass } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import { getCropMeta } from '../constants/crops';
import {
  fetchCropHistory,
  fetchFarmCropHistory,
  fetchFarms,
  getApiErrorMessage,
} from '../services/api';

export default function CropHistoryPage() {
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState('all');
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadFarms() {
      try {
        const data = await fetchFarms();
        if (active) setFarms(data.farms || []);
      } catch {
        // Handled cleanly in main history request if needed
      }
    }
    loadFarms();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      setLoading(true);
      setError('');
      try {
        const data =
          selectedFarmId === 'all'
            ? await fetchCropHistory()
            : await fetchFarmCropHistory(selectedFarmId);
        if (active) setPredictions(data.predictions || []);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load crop prediction history.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [selectedFarmId]);

  return (
    <DashboardLayout
      title="Crop Prediction History"
      subtitle="Audit trail of your ML crop recommendations, confidence scores, and soil inputs"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-[220px]">
          <label htmlFor="farmFilter" className="mb-1 block text-xs font-semibold text-slate-600">
            Filter by Farm
          </label>
          <select
            id="farmFilter"
            value={selectedFarmId}
            onChange={(e) => setSelectedFarmId(e.target.value)}
            className="agri-input"
          >
            <option value="all">All My Farms</option>
            {farms.map((farm) => (
              <option key={farm._id} value={farm._id}>
                {farm.farmName} ({farm.village})
              </option>
            ))}
          </select>
        </div>

        <Link to="/crop-recommendation" className="agri-btn-primary">
          <FiCompass className="h-4 w-4" />
          New Recommendation
        </Link>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="agri-card h-64 animate-pulse p-6" />
      ) : predictions.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiClock}
            title="No Crop Predictions Recorded Yet"
            description="Run an ML crop recommendation on any of your farms to build your prediction history."
            actionLabel="Get Crop Recommendation"
            actionTo="/crop-recommendation"
          />
        </div>
      ) : (
        <div className="space-y-4">
          {predictions.map((pred) => {
            const cropMeta = getCropMeta(pred.recommendedCrop);
            const soil = pred.soilRecordId;

            return (
              <div key={pred._id} className="agri-card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {cropMeta.name}
                      </h3>
                      <span className="rounded-full bg-agri-secondary px-2.5 py-0.5 text-xs font-bold text-agri-primary">
                        {(pred.confidence * 100).toFixed(1)}% confidence
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {pred.modelVersion}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Farm: <strong className="text-slate-700">{pred.farmId?.farmName || 'Farm'}</strong>
                      {pred.farmId?.village ? ` (${pred.farmId.village}, ${pred.farmId.district})` : ''}
                    </p>
                  </div>

                  <p className="text-xs font-medium text-slate-500">
                    {new Date(pred.createdAt).toLocaleString()}
                  </p>
                </div>

                {soil && (
                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                    {[
                      ['N', soil.nitrogen],
                      ['P', soil.phosphorus],
                      ['K', soil.potassium],
                      ['pH', soil.ph],
                      ['Temp', `${soil.temperature} °C`],
                      ['Humidity', `${soil.humidity}%`],
                      ['Rainfall', `${soil.rainfall} mm`],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                        <p className="text-[11px] text-slate-500">{k}</p>
                        <p className="mt-0.5 font-bold text-slate-900">{v}</p>
                      </div>
                    ))}
                  </div>
                )}

                {pred.alternatives?.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-500">Alternatives:</span>
                    {pred.alternatives.map((alt) => (
                      <span
                        key={alt.crop}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium"
                      >
                        {getCropMeta(alt.crop).name} ({(alt.confidence * 100).toFixed(1)}%)
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
