import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiLayers } from 'react-icons/fi';
import DashboardLayout from '../components/layout/DashboardLayout';
import { SIDEBAR_NAV_ITEMS } from '../constants/navigation';

export default function ModulePlaceholderPage({ path }) {
  const moduleInfo = SIDEBAR_NAV_ITEMS.find((item) => item.path === path) || {
    label: 'AgriSmart Module',
    phase: 'Upcoming Phase',
    description: 'This module will be connected to live backend and ML endpoints in its designated phase.',
    icon: FiLayers,
  };

  const Icon = moduleInfo.icon;

  return (
    <DashboardLayout
      title={moduleInfo.label}
      subtitle={`${moduleInfo.phase} module preview — Phase 1 UI scaffold`}
    >
      <div className="agri-card mx-auto max-w-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-secondary text-agri-primary">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">{moduleInfo.label}</h2>
              <p className="text-xs font-medium text-slate-500">
                Scheduled Implementation: {moduleInfo.phase}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-agri-accentSoft px-3 py-1 text-xs font-bold text-amber-800">
            {moduleInfo.phase}
          </span>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600">
          {moduleInfo.description}
        </p>

        <div className="mt-6 rounded-2xl border border-slate-200/80 bg-slate-50 p-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Why this screen is in preview mode right now
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-agri-primary" />
              <span>
                We are building AgriSmart AI step-by-step so every database model, API route, and ML
                model is real and verified before connecting the UI.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-agri-primary" />
              <span>
                No fabricated predictions or mock responses are shown here. Real functionality for{' '}
                <strong>{moduleInfo.label}</strong> arrives in <strong>{moduleInfo.phase}</strong>.
              </span>
            </li>
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/dashboard" className="agri-btn-primary">
            <FiArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <Link to="/register" className="agri-btn-secondary">
            Preview Registration Form
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
