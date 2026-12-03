import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiArrowLeft, FiSave } from 'react-icons/fi';
import { INDIAN_STATES, IRRIGATION_OPTIONS, SOIL_TYPES } from '../../constants/regions';

const EMPTY_FARM = {
  farmName: '',
  location: '',
  village: '',
  district: '',
  state: '',
  pinCode: '',
  area: '',
  areaUnit: 'acre',
  soilType: '',
  previousCrop: '',
  currentCrop: '',
  irrigationAvailable: 'Available',
  latitude: '',
  longitude: '',
};

export default function FarmForm({
  initialValues = null,
  submitLabel = 'Save Farm',
  submitting = false,
  serverError = '',
  serverFieldErrors = {},
  cancelTo = '/farms',
  onSubmit,
}) {
  const [formData, setFormData] = useState(EMPTY_FARM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialValues) {
      setFormData({
        farmName: initialValues.farmName || '',
        location: initialValues.location || '',
        village: initialValues.village || '',
        district: initialValues.district || '',
        state: initialValues.state || '',
        pinCode: initialValues.pinCode || '',
        area: initialValues.area ?? '',
        areaUnit: initialValues.areaUnit || 'acre',
        soilType: initialValues.soilType || '',
        previousCrop: initialValues.previousCrop || '',
        currentCrop: initialValues.currentCrop || '',
        irrigationAvailable: initialValues.irrigationAvailable || 'Available',
        latitude: initialValues.latitude ?? '',
        longitude: initialValues.longitude ?? '',
      });
    }
  }, [initialValues]);

  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!formData.farmName.trim() || formData.farmName.trim().length < 2) {
      next.farmName = 'Farm name must be at least 2 characters.';
    }
    if (!formData.location.trim()) next.location = 'Farm location / landmark is required.';
    if (!formData.village.trim()) next.village = 'Village is required.';
    if (!formData.district.trim()) next.district = 'District is required.';
    if (!formData.state.trim()) next.state = 'State is required.';
    if (!/^\d{6}$/.test(String(formData.pinCode).trim())) {
      next.pinCode = 'Enter a valid 6-digit PIN code.';
    }
    const numericArea = Number(formData.area);
    if (!numericArea || numericArea <= 0) {
      next.area = 'Enter a valid farm area greater than 0.';
    }
    if (!formData.soilType) next.soilType = 'Please select a soil type.';
    if (!formData.irrigationAvailable) {
      next.irrigationAvailable = 'Please select irrigation availability.';
    }
    if (formData.latitude !== '' && formData.latitude !== null) {
      const lat = Number(formData.latitude);
      if (Number.isNaN(lat) || lat < -90 || lat > 90) {
        next.latitude = 'Latitude must be between -90 and 90.';
      }
    }
    if (formData.longitude !== '' && formData.longitude !== null) {
      const lng = Number(formData.longitude);
      if (Number.isNaN(lng) || lng < -180 || lng > 180) {
        next.longitude = 'Longitude must be between -180 and 180.';
      }
    }
    return next;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      ...formData,
      area: Number(formData.area),
      latitude:
        formData.latitude === '' || formData.latitude === null
          ? null
          : Number(formData.latitude),
      longitude:
        formData.longitude === '' || formData.longitude === null
          ? null
          : Number(formData.longitude),
    });
  };

  const renderError = (field) =>
    errors[field] ? (
      <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
        <FiAlertCircle className="h-3.5 w-3.5 shrink-0" />
        {errors[field]}
      </p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {serverError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
          <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="farmName" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Farm Name *
          </label>
          <input
            id="farmName"
            name="farmName"
            type="text"
            value={formData.farmName}
            onChange={handleChange}
            placeholder="e.g., North Canal Plot"
            className="agri-input"
          />
          {renderError('farmName')}
        </div>

        <div>
          <label htmlFor="location" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Farm Location / Landmark *
          </label>
          <input
            id="location"
            name="location"
            type="text"
            value={formData.location}
            onChange={handleChange}
            placeholder="e.g., Near Panchayat Road, Sector 3"
            className="agri-input"
          />
          {renderError('location')}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="village" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Village *
          </label>
          <input
            id="village"
            name="village"
            type="text"
            value={formData.village}
            onChange={handleChange}
            placeholder="Village"
            className="agri-input"
          />
          {renderError('village')}
        </div>

        <div>
          <label htmlFor="district" className="mb-1.5 block text-xs font-semibold text-slate-700">
            District *
          </label>
          <input
            id="district"
            name="district"
            type="text"
            value={formData.district}
            onChange={handleChange}
            placeholder="District"
            className="agri-input"
          />
          {renderError('district')}
        </div>

        <div>
          <label htmlFor="state" className="mb-1.5 block text-xs font-semibold text-slate-700">
            State *
          </label>
          <select
            id="state"
            name="state"
            value={formData.state}
            onChange={handleChange}
            className="agri-input"
          >
            <option value="">Select state</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          {renderError('state')}
        </div>

        <div>
          <label htmlFor="pinCode" className="mb-1.5 block text-xs font-semibold text-slate-700">
            PIN Code *
          </label>
          <input
            id="pinCode"
            name="pinCode"
            type="text"
            maxLength={6}
            value={formData.pinCode}
            onChange={handleChange}
            placeholder="6-digit PIN"
            className="agri-input"
          />
          {renderError('pinCode')}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="area" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Farm Area *
          </label>
          <input
            id="area"
            name="area"
            type="number"
            min="0.01"
            step="0.01"
            value={formData.area}
            onChange={handleChange}
            placeholder="e.g., 2.5"
            className="agri-input"
          />
          {renderError('area')}
        </div>

        <div>
          <label htmlFor="areaUnit" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Area Unit *
          </label>
          <select
            id="areaUnit"
            name="areaUnit"
            value={formData.areaUnit}
            onChange={handleChange}
            className="agri-input"
          >
            <option value="acre">Acre</option>
            <option value="hectare">Hectare</option>
          </select>
        </div>

        <div>
          <label htmlFor="soilType" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Soil Type *
          </label>
          <select
            id="soilType"
            name="soilType"
            value={formData.soilType}
            onChange={handleChange}
            className="agri-input"
          >
            <option value="">Select soil type</option>
            {SOIL_TYPES.map((soil) => (
              <option key={soil} value={soil}>
                {soil}
              </option>
            ))}
          </select>
          {renderError('soilType')}
        </div>

        <div>
          <label
            htmlFor="irrigationAvailable"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Irrigation Availability *
          </label>
          <select
            id="irrigationAvailable"
            name="irrigationAvailable"
            value={formData.irrigationAvailable}
            onChange={handleChange}
            className="agri-input"
          >
            {IRRIGATION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          {renderError('irrigationAvailable')}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="previousCrop"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Previous Crop (Optional)
          </label>
          <input
            id="previousCrop"
            name="previousCrop"
            type="text"
            value={formData.previousCrop}
            onChange={handleChange}
            placeholder="e.g., Soybean"
            className="agri-input"
          />
        </div>

        <div>
          <label
            htmlFor="currentCrop"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Current Crop (Optional)
          </label>
          <input
            id="currentCrop"
            name="currentCrop"
            type="text"
            value={formData.currentCrop}
            onChange={handleChange}
            placeholder="e.g., Wheat"
            className="agri-input"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="latitude"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Latitude (Optional — for Weather Advisory)
          </label>
          <input
            id="latitude"
            name="latitude"
            type="number"
            step="any"
            value={formData.latitude}
            onChange={handleChange}
            placeholder="e.g., 24.577"
            className="agri-input"
          />
          {renderError('latitude')}
        </div>

        <div>
          <label
            htmlFor="longitude"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Longitude (Optional — for Weather Advisory)
          </label>
          <input
            id="longitude"
            name="longitude"
            type="number"
            step="any"
            value={formData.longitude}
            onChange={handleChange}
            placeholder="e.g., 80.832"
            className="agri-input"
          />
          {renderError('longitude')}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
        <Link to={cancelTo} className="agri-btn-secondary">
          <FiArrowLeft className="h-4 w-4" />
          Cancel
        </Link>
        <button type="submit" disabled={submitting} className="agri-btn-primary px-6">
          <FiSave className="h-4 w-4" />
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
