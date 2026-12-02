import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertCircle,
  FiEdit2,
  FiGlobe,
  FiMail,
  FiMapPin,
  FiPhone,
  FiUser,
} from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { fetchUserProfile, getApiErrorMessage } from '../services/api';

export default function ProfilePage() {
  const { user, updateUserInContext } = useAuth();
  const [profile, setProfile] = useState(user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchUserProfile();
        if (active && data.user) {
          setProfile(data.user);
          updateUserInContext(data.user);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load farmer profile.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const languageLabel = profile?.language === 'hi' ? 'हिंदी (Hindi)' : 'English';

  return (
    <DashboardLayout
      title="Farmer Profile"
      subtitle="View your registered personal details and regional settings"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
            <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="agri-card p-6 sm:p-8">
          {loading && !profile ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-14 w-48 rounded-xl bg-slate-200" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="h-20 rounded-xl bg-slate-100" />
                <div className="h-20 rounded-xl bg-slate-100" />
                <div className="h-20 rounded-xl bg-slate-100" />
                <div className="h-20 rounded-xl bg-slate-100" />
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-agri-primary text-white shadow-sm">
                    <FiUser className="h-7 w-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {profile?.name || 'Farmer'}
                    </h2>
                    <p className="text-xs font-medium text-slate-500">
                      Registered Farmer Account •{' '}
                      {profile?.createdAt
                        ? `Joined ${new Date(profile.createdAt).toLocaleDateString()}`
                        : 'Active'}
                    </p>
                  </div>
                </div>

                <Link to="/profile/edit" className="agri-btn-primary">
                  <FiEdit2 className="h-4 w-4" />
                  Edit Profile
                </Link>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <FiMail className="h-3.5 w-3.5 text-agri-primary" />
                    Email Address
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-900">{profile?.email}</p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <FiPhone className="h-3.5 w-3.5 text-agri-primary" />
                    Mobile Number
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-900">{profile?.phone}</p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <FiGlobe className="h-3.5 w-3.5 text-agri-primary" />
                    Preferred Language
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-900">{languageLabel}</p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <FiMapPin className="h-3.5 w-3.5 text-agri-primary" />
                    PIN Code
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-slate-900">{profile?.pinCode}</p>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <FiMapPin className="h-3.5 w-3.5 text-agri-primary" />
                  Location Details
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] text-slate-500">Village</p>
                    <p className="text-sm font-bold text-slate-900">{profile?.village}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">District</p>
                    <p className="text-sm font-bold text-slate-900">{profile?.district}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">State</p>
                    <p className="text-sm font-bold text-slate-900">{profile?.state}</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
