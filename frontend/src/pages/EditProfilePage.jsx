import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiArrowLeft, FiCheckCircle, FiSave } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { INDIAN_STATES } from '../constants/regions';
import { useAuth } from '../context/AuthContext';
import {
  fetchUserProfile,
  getApiErrorMessage,
  getApiFieldErrors,
  updateUserProfile,
} from '../services/api';

export default function EditProfilePage() {
  const { user, updateUserInContext } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    language: user?.language || 'en',
    village: user?.village || '',
    district: user?.district || '',
    state: user?.state || '',
    pinCode: user?.pinCode || '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await fetchUserProfile();
        if (active && data.user) {
          setFormData({
            name: data.user.name || '',
            phone: data.user.phone || '',
            language: data.user.language || 'en',
            village: data.user.village || '',
            district: data.user.district || '',
            state: data.user.state || '',
            pinCode: data.user.pinCode || '',
          });
        }
      } catch (err) {
        if (active) {
          setServerError(getApiErrorMessage(err, 'Unable to load current profile.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
    setSuccessMsg('');
  };

  const validate = () => {
    const next = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      next.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      next.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (!formData.village.trim()) next.village = 'Village is required.';
    if (!formData.district.trim()) next.district = 'District is required.';
    if (!formData.state.trim()) next.state = 'State is required.';
    if (!/^\d{6}$/.test(formData.pinCode.trim())) {
      next.pinCode = 'Enter a valid 6-digit PIN code.';
    }
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setServerError('');
    setSuccessMsg('');
    try {
      const data = await updateUserProfile(formData);
      updateUserInContext(data.user);
      setSuccessMsg('Your profile has been updated in MongoDB.');
      setTimeout(() => {
        navigate('/profile');
      }, 700);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Failed to update profile.'));
      const apiFields = getApiFieldErrors(err);
      if (Object.keys(apiFields).length > 0) {
        setErrors((prev) => ({ ...prev, ...apiFields }));
      }
    } finally {
      setSaving(false);
    }
  };

  const renderError = (field) =>
    errors[field] ? (
      <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
        <FiAlertCircle className="h-3.5 w-3.5 shrink-0" />
        {errors[field]}
      </p>
    ) : null;

  return (
    <DashboardLayout
      title="Edit Farmer Profile"
      subtitle="Update your contact number, village, district, state, and language preference"
    >
      <div className="agri-card mx-auto max-w-2xl p-6 sm:p-8">
        {loading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-10 rounded-xl bg-slate-100" />
            <div className="h-10 rounded-xl bg-slate-100" />
            <div className="h-10 rounded-xl bg-slate-100" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {serverError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
                <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-agri-secondary/70 p-3.5 text-xs text-agri-primary">
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  className="agri-input"
                />
                {renderError('name')}
              </div>

              <div>
                <label htmlFor="phone" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Mobile Number *
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  maxLength={10}
                  value={formData.phone}
                  onChange={handleChange}
                  className="agri-input"
                />
                {renderError('phone')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="language" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Preferred Language *
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  className="agri-input"
                >
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                </select>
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
                  className="agri-input"
                />
                {renderError('pinCode')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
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
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <Link to="/profile" className="agri-btn-secondary">
                <FiArrowLeft className="h-4 w-4" />
                Back to Profile
              </Link>
              <button type="submit" disabled={saving} className="agri-btn-primary px-6">
                <FiSave className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
