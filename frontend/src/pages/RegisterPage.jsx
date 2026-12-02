import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiCheckCircle, FiInfo } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';

const INITIAL_FORM = {
  fullName: '',
  email: '',
  mobile: '',
  password: '',
  preferredLanguage: 'en',
  village: '',
  district: '',
  state: '',
  pinCode: '',
};

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Other',
];

export default function RegisterPage() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [phaseNotice, setPhaseNotice] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setPhaseNotice('');
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!/^[6-9]\d{9}$/.test(formData.mobile.trim())) {
      nextErrors.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (!formData.password || formData.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    }
    if (!formData.village.trim()) nextErrors.village = 'Village is required.';
    if (!formData.district.trim()) nextErrors.district = 'District is required.';
    if (!formData.state.trim()) nextErrors.state = 'State is required.';
    if (!/^\d{6}$/.test(formData.pinCode.trim())) {
      nextErrors.pinCode = 'Enter a valid 6-digit PIN code.';
    }
    return nextErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setPhaseNotice(
      'All 9 registration fields validated cleanly. Saving hashed user credentials to MongoDB via POST /api/auth/register will be connected in Phase 2.'
    );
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
              Set up your farmer profile and regional details for localized farm advisories.
            </p>
          </div>

          {phaseNotice && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-agri-secondary/60 p-3.5 text-xs text-emerald-950">
              <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-agri-primary" />
              <div>
                <p className="font-bold flex items-center gap-1">
                  <FiCheckCircle className="h-3.5 w-3.5" />
                  Phase 1 Validation Passed
                </p>
                <p className="mt-0.5 leading-relaxed">{phaseNotice}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="fullName" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Ramesh Kumar"
                  className="agri-input"
                />
                {renderError('fullName')}
              </div>

              <div>
                <label htmlFor="mobile" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Mobile Number
                </label>
                <input
                  id="mobile"
                  name="mobile"
                  type="tel"
                  maxLength={10}
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="9876543210"
                  className="agri-input"
                />
                {renderError('mobile')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address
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
                <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  className="agri-input"
                />
                {renderError('password')}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="preferredLanguage"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Preferred Language
                </label>
                <select
                  id="preferredLanguage"
                  name="preferredLanguage"
                  value={formData.preferredLanguage}
                  onChange={handleChange}
                  className="agri-input"
                >
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                </select>
              </div>

              <div>
                <label htmlFor="village" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Village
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
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="district" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  District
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
                  State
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
                  PIN Code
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

            <button type="submit" className="agri-btn-primary w-full py-3">
              Create Farmer Account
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
