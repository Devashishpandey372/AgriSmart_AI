import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiAlertCircle,
  FiCheckCircle,
  FiCompass,
  FiLayers,
  FiMapPin,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import SoilParameterForm, { validateSoilValues } from '../components/soil/SoilParameterForm';
import {
  createSoilRecord,
  fetchFarmSoilRecords,
  fetchFarms,
  getApiErrorMessage,
  getApiFieldErrors,
} from '../services/api';

const INITIAL_SOIL = {
  farmId: '',
  nitrogen: '',
  phosphorus: '',
  potassium: '',
  temperature: '',
  humidity: '',
  ph: '',
  rainfall: '',
};

export default function SoilAnalysisPage() {
  const navigate = useNavigate();

  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [values, setValues] = useState(INITIAL_SOIL);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [latestResult, setLatestResult] = useState(null);
  const [records, setRecords] = useState([]);
  const [recordsLoading, setRecordsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadFarms() {
      setFarmsLoading(true);
      try {
        const data = await fetchFarms();
        if (!active) return;
        const list = data.farms || [];
        setFarms(list);
        if (list.length > 0) {
          setValues((prev) => ({ ...prev, farmId: list[0]._id }));
        }
      } catch (err) {
        if (active) setServerError(getApiErrorMessage(err, 'Unable to load your farms.'));
      } finally {
        if (active) setFarmsLoading(false);
      }
    }
    loadFarms();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!values.farmId) {
      setRecords([]);
      return;
    }
    let active = true;
    async function loadRecords() {
      setRecordsLoading(true);
      try {
        const data = await fetchFarmSoilRecords(values.farmId);
        if (active) setRecords(data.records || []);
      } catch {
        if (active) setRecords([]);
      } finally {
        if (active) setRecordsLoading(false);
      }
    }
    loadRecords();
    return () => {
      active = false;
    };
  }, [values.farmId]);

  const handleFieldChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setServerError('');
  };

  const handleFarmChange = (farmId) => {
    setValues((prev) => ({ ...prev, farmId }));
    setErrors((prev) => ({ ...prev, farmId: '' }));
    setLatestResult(null);
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateSoilValues(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      const payload = {
        farmId: values.farmId,
        nitrogen: Number(values.nitrogen),
        phosphorus: Number(values.phosphorus),
        potassium: Number(values.potassium),
        temperature: Number(values.temperature),
        humidity: Number(values.humidity),
        ph: Number(values.ph),
        rainfall: Number(values.rainfall),
      };
      const data = await createSoilRecord(payload);
      setLatestResult(data);
      const refreshed = await fetchFarmSoilRecords(values.farmId);
      setRecords(refreshed.records || []);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to save soil analysis.'));
      const fieldErrors = getApiFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const goToRecommendation = (record) => {
    navigate('/crop-recommendation', {
      state: {
        farmId: values.farmId,
        soilRecordId: record?._id,
        soilValues: record
          ? {
              nitrogen: record.nitrogen,
              phosphorus: record.phosphorus,
              potassium: record.potassium,
              temperature: record.temperature,
              humidity: record.humidity,
              ph: record.ph,
              rainfall: record.rainfall,
            }
          : null,
      },
    });
  };

  return (
    <DashboardLayout
      title="Soil Analysis"
      subtitle="Record NPK, pH, and local climate parameters for your farm plots"
    >
      {farmsLoading ? (
        <div className="agri-card h-64 animate-pulse p-6" />
      ) : farms.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiMapPin}
            title="Add a Farm Before Recording Soil Data"
            description="Every soil record is linked to one of your registered farm plots. Add a farm first to begin soil analysis."
            actionLabel="Add Your First Farm"
            actionTo="/farms/new"
          />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Soil Form Card */}
          <div className="agri-card p-6 sm:p-8">
            <div className="mb-5 border-b border-slate-100 pb-4">
              <h2 className="text-base font-extrabold text-slate-900">
                Enter Soil &amp; Field Parameters
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                All measurements are saved to MongoDB under your selected farm record.
              </p>
            </div>

            {serverError && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
                <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <SoilParameterForm
                farms={farms}
                values={values}
                errors={errors}
                onChange={handleFieldChange}
                onFarmChange={handleFarmChange}
              >
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
                  <button type="submit" disabled={submitting} className="agri-btn-primary px-6">
                    <FiLayers className="h-4 w-4" />
                    {submitting ? 'Saving & Analyzing...' : 'Analyze Soil'}
                  </button>
                </div>
              </SoilParameterForm>
            </form>
          </div>

          {/* Soil Analysis Result Card */}
          {latestResult && (
            <div className="agri-card border-emerald-200 bg-gradient-to-br from-white to-agri-secondary/30 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-agri-primary text-white">
                    <FiCheckCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="inline-flex items-center rounded-full bg-agri-secondary px-2.5 py-0.5 text-[11px] font-bold text-agri-primary">
                      Saved to MongoDB
                    </span>
                    <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">
                      Soil Analysis Result — {latestResult.farm?.farmName}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-slate-700">
                      pH Status: {latestResult.analysis?.phClassification}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => goToRecommendation(latestResult.soilRecord)}
                  className="agri-btn-primary"
                >
                  <FiCompass className="h-4 w-4" />
                  Get ML Crop Recommendation
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {[
                  ['N', `${latestResult.soilRecord.nitrogen}`],
                  ['P', `${latestResult.soilRecord.phosphorus}`],
                  ['K', `${latestResult.soilRecord.potassium}`],
                  ['Temp', `${latestResult.soilRecord.temperature} °C`],
                  ['Humidity', `${latestResult.soilRecord.humidity}%`],
                  ['pH', `${latestResult.soilRecord.ph}`],
                  ['Rainfall', `${latestResult.soilRecord.rainfall} mm`],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl border border-slate-200 bg-white p-3 text-center">
                    <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                    <p className="mt-0.5 text-sm font-extrabold text-slate-900">{val}</p>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-600">
                {latestResult.analysis?.advisoryNote}
              </p>
            </div>
          )}

          {/* Historical Soil Records for Selected Farm */}
          <div className="agri-card p-6 sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Previous Soil Records
                </h2>
                <p className="text-xs text-slate-500">
                  Historical soil entries saved for the selected farm plot
                </p>
              </div>
              <Link to="/crop-recommendation" className="agri-btn-secondary px-4 py-2 text-xs">
                Open Crop Recommendation
              </Link>
            </div>

            {recordsLoading ? (
              <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
            ) : records.length === 0 ? (
              <EmptyState
                icon={FiLayers}
                title="No Soil Records for This Farm"
                description="Submit the form above to record your first soil analysis for this farm."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-3 font-semibold">Date</th>
                      <th className="py-2.5 px-2 font-semibold">N</th>
                      <th className="py-2.5 px-2 font-semibold">P</th>
                      <th className="py-2.5 px-2 font-semibold">K</th>
                      <th className="py-2.5 px-2 font-semibold">pH</th>
                      <th className="py-2.5 px-2 font-semibold">Temp (°C)</th>
                      <th className="py-2.5 px-2 font-semibold">Humidity (%)</th>
                      <th className="py-2.5 px-2 font-semibold">Rainfall (mm)</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.map((rec) => (
                      <tr key={rec._id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-3 font-medium text-slate-700">
                          {new Date(rec.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-2 font-semibold text-slate-900">{rec.nitrogen}</td>
                        <td className="py-3 px-2 font-semibold text-slate-900">{rec.phosphorus}</td>
                        <td className="py-3 px-2 font-semibold text-slate-900">{rec.potassium}</td>
                        <td className="py-3 px-2 font-semibold text-slate-900">{rec.ph}</td>
                        <td className="py-3 px-2 text-slate-700">{rec.temperature}</td>
                        <td className="py-3 px-2 text-slate-700">{rec.humidity}</td>
                        <td className="py-3 px-2 text-slate-700">{rec.rainfall}</td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => goToRecommendation(rec)}
                            className="font-semibold text-agri-primary hover:underline"
                          >
                            Recommend Crop
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
