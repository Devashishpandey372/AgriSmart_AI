import { useEffect, useRef, useState } from 'react';
import {
  FiAlertCircle,
  FiAlertTriangle,
  FiCheckCircle,
  FiClock,
  FiCpu,
  FiImage,
  FiInfo,
  FiMapPin,
  FiShield,
  FiTrash2,
  FiUploadCloud,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import EmptyState from '../components/common/EmptyState';
import {
  fetchDiseaseHistory,
  fetchDiseaseModelInfo,
  fetchFarms,
  getApiErrorMessage,
  predictLeafDisease,
} from '../services/api';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export default function DiseaseDetectionPage() {
  const fileInputRef = useRef(null);

  const [farms, setFarms] = useState([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [selectedFarmId, setSelectedFarmId] = useState('');

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [history, setHistory] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);

  useEffect(() => {
    let active = true;
    async function init() {
      setFarmsLoading(true);
      const [farmsRes, modelRes, histRes] = await Promise.allSettled([
        fetchFarms(),
        fetchDiseaseModelInfo(),
        fetchDiseaseHistory(),
      ]);

      if (!active) return;

      if (farmsRes.status === 'fulfilled') {
        const list = farmsRes.value.farms || [];
        setFarms(list);
        if (list.length > 0) setSelectedFarmId(list[0]._id);
      } else {
        setError(getApiErrorMessage(farmsRes.reason, 'Unable to load farms.'));
      }

      if (modelRes.status === 'fulfilled') {
        setModelInfo(modelRes.value);
      }

      if (histRes.status === 'fulfilled') {
        setHistory(histRes.value.predictions || []);
      }

      setFarmsLoading(false);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndSetFile = (file) => {
    if (!file) return;
    setError('');
    setResult(null);

    if (!ALLOWED_TYPES.includes(String(file.type).toLowerCase())) {
      setError('Unsupported file format. Please select a JPEG, PNG, or WEBP leaf image.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError('Image exceeds the 5 MB file-size limit. Please choose a smaller photo.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndSetFile(file);
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!selectedFarmId) {
      setError('Please select a farm first.');
      return;
    }
    if (!selectedFile) {
      setError('Please upload a crop leaf image before clicking Analyze Leaf.');
      return;
    }

    setAnalyzing(true);
    setError('');
    try {
      const data = await predictLeafDisease({
        farmId: selectedFarmId,
        file: selectedFile,
      });
      setResult(data.prediction);
      const histRes = await fetchDiseaseHistory();
      setHistory(histRes.predictions || []);
    } catch (err) {
      setError(
        getApiErrorMessage(
          err,
          'Unable to analyze leaf image. Ensure the Python FastAPI ML service is running.'
        )
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <DashboardLayout
      title="Crop Disease Detection"
      subtitle="Upload a leaf photograph for MobileNetV2 preliminary disease screening"
    >
      {/* Educational Disclaimer */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-agri-accentSoft/60 p-4 text-xs text-amber-950">
        <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p className="leading-relaxed">
          <strong>Important Notice:</strong> AI-based disease detection is an educational advisory
          and may not replace diagnosis by an agricultural expert. Supported trained crops:{' '}
          <strong>
            {modelInfo?.supportedCrops?.join(', ') || 'Corn (Maize), Bell Pepper, Potato, Tomato'}
          </strong>
          .
        </p>
      </div>

      {farmsLoading ? (
        <div className="agri-card h-64 animate-pulse p-6" />
      ) : farms.length === 0 ? (
        <div className="agri-card p-6">
          <EmptyState
            icon={FiMapPin}
            title="Add a Farm Before Scanning Leaves"
            description="Disease screening records are linked to your farms. Register a farm first."
            actionLabel="Add Your First Farm"
            actionTo="/farms/new"
          />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Upload + Farm Selector */}
          <form onSubmit={handleAnalyze} className="agri-card p-6 sm:p-8">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div>
                  <label
                    htmlFor="diseaseFarm"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Select Farm *
                  </label>
                  <select
                    id="diseaseFarm"
                    value={selectedFarmId}
                    onChange={(e) => {
                      setSelectedFarmId(e.target.value);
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

                {modelInfo && (
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs">
                    <p className="flex items-center gap-1.5 font-bold text-slate-800">
                      <FiCpu className="h-3.5 w-3.5 text-agri-primary" />
                      {modelInfo.modelName}
                    </p>
                    <div className="mt-2.5 space-y-1 text-slate-600">
                      <p>
                        Version: <strong className="text-slate-900">{modelInfo.modelVersion}</strong>
                      </p>
                      <p>
                        Held-Out Test Accuracy:{' '}
                        <strong className="text-agri-primary">
                          {(modelInfo.testMetrics?.accuracy * 100).toFixed(2)}%
                        </strong>
                      </p>
                      <p>
                        Confidence Threshold:{' '}
                        <strong className="text-slate-900">
                          {(modelInfo.confidenceThreshold * 100).toFixed(0)}%
                        </strong>{' '}
                        (below this returns inconclusive)
                      </p>
                      <p>
                        Trained Classes: <strong className="text-slate-900">{modelInfo.numClasses}</strong>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Upload Crop Leaf Photo (JPEG, PNG, WEBP — max 5 MB) *
                </label>

                {!previewUrl ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                      dragActive
                        ? 'border-agri-primary bg-agri-secondary/40'
                        : 'border-slate-300 bg-slate-50/70 hover:border-agri-primary/60 hover:bg-agri-secondary/20'
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-secondary text-agri-primary">
                      <FiUploadCloud className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-slate-900">
                      Drag &amp; drop a leaf image here, or click to browse
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Use a clear, well-lit close-up of a single leaf for best results.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col items-center gap-4 sm:flex-row">
                      <img
                        src={previewUrl}
                        alt="Selected crop leaf preview"
                        className="h-44 w-44 rounded-xl border border-slate-200 object-cover bg-white"
                      />
                      <div className="flex-1 space-y-2 text-xs">
                        <p className="flex items-center gap-1.5 font-bold text-slate-900">
                          <FiImage className="h-4 w-4 text-agri-primary" />
                          {selectedFile?.name}
                        </p>
                        <p className="text-slate-500">
                          Size: {(selectedFile.size / 1024).toFixed(1)} KB • Type:{' '}
                          {selectedFile.type}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="agri-btn-secondary px-3.5 py-2 text-xs"
                          >
                            Replace Image
                          </button>
                          <button
                            type="button"
                            onClick={handleClearFile}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <FiTrash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                  className="hidden"
                />

                {error && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
                    <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="mt-5 flex justify-end">
                  <button
                    type="submit"
                    disabled={analyzing || !selectedFile}
                    className="agri-btn-primary px-6 py-2.5"
                  >
                    <FiShield className={`h-4 w-4 ${analyzing ? 'animate-pulse' : ''}`} />
                    {analyzing ? 'Analyzing Leaf Image...' : 'Analyze Leaf'}
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* Loading State */}
          {analyzing && (
            <div className="agri-card p-8 text-center">
              <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-agri-secondary border-t-agri-primary" />
              <p className="mt-4 text-sm font-bold text-slate-900">
                Running MobileNetV2 Leaf Disease Classifier...
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Resizing to 224×224 RGB and computing class probabilities.
              </p>
            </div>
          )}

          {/* Result Card */}
          {!analyzing && result && (
            <div
              className={`agri-card border p-6 sm:p-8 ${
                result.isUncertain
                  ? 'border-amber-300 bg-amber-50/40'
                  : 'border-emerald-200 bg-white'
              }`}
            >
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <img
                    src={result.imageUrl}
                    alt="Analyzed leaf"
                    className="h-56 w-full rounded-2xl border border-slate-200 object-cover bg-slate-50"
                  />
                  <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-slate-600">Confidence</span>
                      <span
                        className={`font-extrabold ${
                          result.isUncertain ? 'text-amber-700' : 'text-agri-primary'
                        }`}
                      >
                        {(result.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          result.isUncertain ? 'bg-amber-500' : 'bg-agri-primary'
                        }`}
                        style={{ width: `${Math.min(100, result.confidence * 100)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500">
                      Model: <strong>{result.modelVersion}</strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-4 lg:col-span-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        result.isUncertain
                          ? 'bg-amber-600 text-white'
                          : result.predictedDisease === 'Healthy'
                          ? 'bg-agri-secondary text-agri-primary'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {result.isUncertain ? (
                        <FiAlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <FiCheckCircle className="h-3.5 w-3.5" />
                      )}
                      {result.isUncertain ? 'Uncertain / Inconclusive' : 'Screening Result'}
                    </span>
                    <span className="text-xs text-slate-500">
                      Farm: <strong className="text-slate-800">{result.farmId?.farmName}</strong>
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Crop: {result.predictedCrop}
                    </p>
                    <h3 className="mt-1 text-2xl font-extrabold text-slate-900">
                      {result.predictedDisease}
                    </h3>
                  </div>

                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                    <p className="mb-1 flex items-center gap-1.5 font-bold text-slate-900">
                      <FiInfo className="h-4 w-4 text-agri-primary" />
                      General Advisory
                    </p>
                    {result.advisory}
                  </div>

                  {result.alternatives?.length > 0 && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Top Alternative Probabilities
                      </p>
                      <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                        {result.alternatives.map((alt) => (
                          <div
                            key={alt.rawLabel || `${alt.crop}-${alt.disease}`}
                            className="rounded-xl border border-slate-200 bg-white p-3 text-xs"
                          >
                            <p className="font-bold text-slate-900">{alt.disease}</p>
                            <p className="text-[11px] text-slate-500">{alt.crop}</p>
                            <p className="mt-1 font-extrabold text-agri-primary">
                              {(alt.confidence * 100).toFixed(1)}%
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Supported Classes + Prediction History */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="agri-card p-6 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <FiClock className="h-4 w-4 text-agri-primary" />
                    Leaf Disease Scan History
                  </h2>
                  <p className="text-xs text-slate-500">
                    Protected scans stored in MongoDB for your farms
                  </p>
                </div>
              </div>

              {history.length === 0 ? (
                <EmptyState
                  icon={FiShield}
                  title="No Leaf Scans Recorded Yet"
                  description="Upload a leaf photo above to run your first MobileNetV2 screening."
                />
              ) : (
                <div className="space-y-3">
                  {history.slice(0, 8).map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.predictedDisease}
                          className="h-12 w-12 rounded-lg border border-slate-200 object-cover bg-white"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            {item.predictedCrop} — {item.predictedDisease}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {item.farmId?.farmName || 'Farm'} •{' '}
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          item.isUncertain
                            ? 'bg-agri-accentSoft text-amber-800'
                            : 'bg-agri-secondary text-agri-primary'
                        }`}
                      >
                        {(item.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="agri-card p-6 lg:col-span-4">
              <h3 className="text-base font-bold text-slate-900">Supported Dataset Classes</h3>
              <p className="mt-1 text-xs text-slate-500">
                12 PlantVillage classes trained in {modelInfo?.modelVersion || 'v1.0.0'}
              </p>
              <div className="mt-4 space-y-2 text-xs">
                {(modelInfo?.supportedClasses || []).map((cls) => (
                  <div
                    key={cls.rawLabel}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                  >
                    <span className="font-semibold text-slate-800">{cls.crop}</span>
                    <span className="text-slate-600">{cls.disease}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
