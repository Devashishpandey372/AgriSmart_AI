import { FiAlertCircle, FiInfo } from 'react-icons/fi';
import { SOIL_PARAMETER_FIELDS } from '../../constants/crops';

export function validateSoilValues(values) {
  const nextErrors = {};
  if (!values.farmId) {
    nextErrors.farmId = 'Please select a farm.';
  }
  for (const field of SOIL_PARAMETER_FIELDS) {
    const raw = values[field.name];
    if (raw === '' || raw === null || raw === undefined) {
      nextErrors[field.name] = `${field.label} is required.`;
      continue;
    }
    const num = Number(raw);
    if (Number.isNaN(num) || num < field.min || num > field.max) {
      nextErrors[field.name] = `${field.label} must be between ${field.min} and ${field.max}.`;
    }
  }
  return nextErrors;
}

export default function SoilParameterForm({
  farms = [],
  values,
  errors = {},
  onChange,
  onFarmChange,
  onPrefillLatest,
  hasLatestRecord = false,
  children,
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-[240px] flex-1">
          <label htmlFor="farmId" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Select Farm *
          </label>
          <select
            id="farmId"
            name="farmId"
            value={values.farmId}
            onChange={(e) => onFarmChange(e.target.value)}
            className="agri-input"
          >
            <option value="">Choose one of your farms</option>
            {farms.map((farm) => (
              <option key={farm._id} value={farm._id}>
                {farm.farmName} ({farm.village}, {farm.district} — {farm.area} {farm.areaUnit})
              </option>
            ))}
          </select>
          {errors.farmId && (
            <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
              <FiAlertCircle className="h-3.5 w-3.5 shrink-0" />
              {errors.farmId}
            </p>
          )}
        </div>

        {onPrefillLatest && hasLatestRecord && (
          <button
            type="button"
            onClick={onPrefillLatest}
            className="agri-btn-secondary px-4 py-2.5 text-xs"
          >
            Load Latest Soil Record
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SOIL_PARAMETER_FIELDS.map((field) => (
          <div
            key={field.name}
            className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor={field.name}
                className="text-xs font-bold text-slate-800"
              >
                {field.label} *
              </label>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200">
                {field.unit}
              </span>
            </div>

            <input
              id={field.name}
              name={field.name}
              type="number"
              min={field.min}
              max={field.max}
              step={field.step}
              value={values[field.name]}
              onChange={(e) => onChange(field.name, e.target.value)}
              placeholder={field.placeholder}
              className="agri-input bg-white"
            />

            {errors[field.name] ? (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
                <FiAlertCircle className="h-3.5 w-3.5 shrink-0" />
                {errors[field.name]}
              </p>
            ) : (
              <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-snug text-slate-500">
                <FiInfo className="mt-0.5 h-3 w-3 shrink-0 text-agri-primary" />
                <span>{field.description}</span>
              </p>
            )}
          </div>
        ))}
      </div>

      {children}
    </div>
  );
}
