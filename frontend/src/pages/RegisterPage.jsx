import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiEye, FiEyeOff } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';
import { INDIAN_STATES } from '../constants/regions';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage, getApiFieldErrors } from '../services/api';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  language: 'en',
  village: '',
  district: '',
  state: '',
  pinCode: '',
};

export default function RegisterPage() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      nextErrors.name = 'Full name must be at least 2 characters.';
    }
    if (!/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!/^[6-9]\d{9}$/.test(formData.phone.trim())) {
      nextErrors.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (!formData.password || formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (formData.confirmPassword !== formData.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!formData.village.trim()) nextErrors.village = 'Village is required.';
    if (!formData.district.trim()) nextErrors.district = 'District is required.';
    if (!formData.state.trim()) nextErrors.state = 'State is required.';
    if (!/^\d{6}$/.test(formData.pinCode.trim())) {
      nextErrors.pinCode = 'Enter a valid 6-digit PIN code.';
    }
    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      await register(formData);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Registration failed. Please verify your details.'));
      const apiFieldErrors = getApiFieldErrors(error);
      if (Object.keys(apiFieldErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...apiFieldErrors }));
      }
    } finally {
      setSubmitting(false);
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
    <div className="min-h-screen bg-agri-bg">
      <PublicNavbar />

      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="agri-card p-6 sm:p-8">
          <div className="border-b border-slate-100 pb-5">
            <span className="inline-flex items-center rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
              New Farmer Account
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
              Register for AgriSmart AI
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Create your secure account to manage farms, soil records, and crop advisories.
            </p>
          </div>

          {serverError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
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
                  placeholder="Ramesh Kumar"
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
                  placeholder="9876543210"
                  className="agri-input"
                />
                {renderError('phone')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="ramesh@example.com"
                  className="agri-input"
                />
                {renderError('email')}
              </div>

              <div>
                <label
                  htmlFor="language"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password *
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Minimum 8 characters"
                    className="agri-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
                  </button>
                </div>
                {renderError('password')}
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Confirm Password *
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="agri-input"
                />
                {renderError('confirmPassword')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
                  placeholder="Enter village name"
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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

            <button type="submit" disabled={submitting} className="agri-btn-primary w-full py-3">
              {submitting ? 'Creating Account...' : 'Create Farmer Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-agri-primary hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
