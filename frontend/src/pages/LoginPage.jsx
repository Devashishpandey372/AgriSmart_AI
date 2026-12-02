import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiEye, FiEyeOff, FiInfo, FiLock, FiMail } from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';

export default function LoginPage() {
  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [errors, setErrors] = useState({});
  const [phaseNotice, setPhaseNotice] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setPhaseNotice('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!formData.identifier.trim()) {
      nextErrors.identifier = 'Please enter your email address or mobile number.';
    }
    if (!formData.password || formData.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setPhaseNotice(
      'Form validation passed. Live authentication (POST /api/auth/login with bcrypt & JWT) will be connected in Phase 2.'
    );
  };

  return (
    <div className="min-h-screen bg-agri-bg">
      <PublicNavbar />

      <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:px-6">
        <div className="agri-card p-6 sm:p-8">
          <div className="text-center">
            <span className="inline-flex items-center rounded-full bg-agri-secondary px-3 py-1 text-xs font-bold text-agri-primary">
              Farmer Portal
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
              Sign in to AgriSmart AI
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Access your farms, soil records, and crop advisories.
            </p>
          </div>

          {phaseNotice && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-agri-accentSoft/70 p-3.5 text-xs text-amber-900">
              <FiInfo className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <p className="font-bold">Phase 1 UI Ready</p>
                <p className="mt-0.5 leading-relaxed">{phaseNotice}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="identifier"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email or Mobile Number
              </label>
              <div className="relative">
                <FiMail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  value={formData.identifier}
                  onChange={handleChange}
                  placeholder="farmer@example.com or 9876543210"
                  className="agri-input pl-10"
                />
              </div>
              {errors.identifier && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
                  <FiAlertCircle className="h-3.5 w-3.5" />
                  {errors.identifier}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotHelp((prev) => !prev)}
                  className="text-xs font-semibold text-agri-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <FiLock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="agri-input pl-10 pr-10"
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
              {errors.password && (
                <p className="mt-1 flex items-center gap-1 text-xs text-rose-600">
                  <FiAlertCircle className="h-3.5 w-3.5" />
                  {errors.password}
                </p>
              )}
            </div>

            {showForgotHelp && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                Password recovery requires an email/SMS provider configured in backend environment
                variables. This secure reset flow is planned for Phase 2+.
              </div>
            )}

            <button type="submit" className="agri-btn-primary w-full py-3">
              Sign In
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-600">
            New to AgriSmart AI?{' '}
            <Link to="/register" className="font-bold text-agri-primary hover:underline">
              Create a farmer account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
