import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiCheck,
  FiCloudRain,
  FiCompass,
  FiDroplet,
  FiLayers,
  FiMessageSquare,
  FiShield,
  FiTrendingUp,
} from 'react-icons/fi';
import PublicNavbar from '../components/layout/PublicNavbar';

const FEATURES = [
  {
    icon: FiLayers,
    title: 'Soil Parameter Analysis',
    description:
      'Track Nitrogen, Phosphorus, Potassium, pH, temperature, humidity, and rainfall with clear agricultural reference ranges.',
  },
  {
    icon: FiCompass,
    title: 'ML Crop Recommendation',
    description:
      'Compare validated Scikit-learn models served via FastAPI to recommend suitable crops with transparent confidence scores.',
  },
  {
    icon: FiCloudRain,
    title: 'Weather & Field Alerts',
    description:
      'Location-based forecasts and actionable alerts for rain, high temperatures, and strong winds.',
  },
  {
    icon: FiDroplet,
    title: 'Irrigation & Fertilizer Advisory',
    description:
      'Transparent rule-based nutrient and irrigation guidance tailored to crop stage, soil status, and weather.',
  },
  {
    icon: FiShield,
    title: 'Leaf Disease Detection',
    description:
      'Upload leaf images for preliminary MobileNetV2 deep-learning screening with honest inconclusive thresholds.',
  },
  {
    icon: FiTrendingUp,
    title: 'Crop Yield Prediction',
    description:
      'Regression models evaluated with MAE, RMSE, and R² to estimate crop yield and total farm production.',
  },
  {
    icon: FiMessageSquare,
    title: 'Bilingual AI Assistant',
    description:
      'Ask soil, crop, and weather questions in Hindi or English using curated agricultural knowledge.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Register Your Farm Profile',
    description:
      'Create a farmer account and record farm location, acreage, soil type, and irrigation availability.',
  },
  {
    step: '02',
    title: 'Enter Soil Data or Upload Leaf Images',
    description:
      'Submit NPK and pH values or capture a clear leaf photo directly from your smartphone.',
  },
  {
    step: '03',
    title: 'Receive Clear, Honest Advisories',
    description:
      'Review ML-backed crop suitability, weather warnings, and preliminary disease screening in simple language.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-agri-bg text-slate-800">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-agri-secondary/60 via-white to-agri-bg">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-agri-primary shadow-xs">
              <span className="h-2 w-2 rounded-full bg-agri-accent" />
              MERN + Python FastAPI Agricultural Decision Support
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
              Smart Crop Advisory Built for{' '}
              <span className="text-agri-primary">Every Farmer</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              AgriSmart AI brings soil analysis, machine learning crop recommendation, weather alerts,
              leaf disease screening, yield estimation, and bilingual Hindi/English guidance into one
              mobile-friendly dashboard.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/register" className="agri-btn-primary px-6 py-3 text-base">
                Create Farmer Account
                <FiArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/dashboard" className="agri-btn-secondary px-6 py-3 text-base">
                Open Dashboard UI
              </Link>
            </div>

            <div className="mt-8 grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                'Hindi & English Ready',
                'Transparent ML Metrics',
                'Mobile-First Interface',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/90 px-3.5 py-2.5 text-xs font-semibold text-slate-700 shadow-xs"
                >
                  <FiCheck className="h-4 w-4 shrink-0 text-agri-primary" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Agricultural Illustration Card */}
          <div className="lg:col-span-5">
            <div className="agri-card relative overflow-hidden border-emerald-200/80 bg-white p-6 shadow-soft">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-agri-primary">
                    System Architecture
                  </p>
                  <p className="text-sm font-bold text-slate-900">
                    End-to-End Decision Pipeline
                  </p>
                </div>
                <span className="rounded-full bg-agri-accentSoft px-3 py-1 text-xs font-bold text-amber-800">
                  Phase 1 Active
                </span>
              </div>

              {/* Clean Custom SVG Farm & Tech Illustration */}
              <div className="my-5 rounded-2xl bg-gradient-to-br from-emerald-900 via-agri-primary to-emerald-700 p-6 text-white">
                <svg
                  viewBox="0 0 360 170"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Illustration of crop field, weather sun, and soil sensors"
                >
                  <circle cx="305" cy="36" r="20" fill="#EAB308" opacity="0.95" />
                  <circle cx="305" cy="36" r="30" fill="#EAB308" opacity="0.2" />
                  <path
                    d="M0 125 Q90 95 180 120 T360 112 L360 170 L0 170 Z"
                    fill="#DCFCE7"
                    opacity="0.22"
                  />
                  <path
                    d="M0 142 Q110 118 220 138 T360 130 L360 170 L0 170 Z"
                    fill="#DCFCE7"
                    opacity="0.38"
                  />
                  {/* Crop Sprouts */}
                  {[55, 115, 175, 235, 295].map((x) => (
                    <g key={x} transform={`translate(${x}, 115)`}>
                      <line x1="0" y1="22" x2="0" y2="-6" stroke="#DCFCE7" strokeWidth="3" strokeLinecap="round" />
                      <path d="M0 4 Q-14 -8 -16 4 Q-6 12 0 4 Z" fill="#86EFAC" />
                      <path d="M0 -2 Q14 -14 16 -2 Q6 6 0 -2 Z" fill="#BBF7D0" />
                    </g>
                  ))}
                  {/* Data Nodes */}
                  <rect x="18" y="18" width="128" height="44" rx="10" fill="rgba(255,255,255,0.14)" />
                  <text x="30" y="37" fill="#DCFCE7" fontSize="10" fontWeight="700">
                    MERN + FastAPI ML
                  </text>
                  <text x="30" y="52" fill="#FFFFFF" fontSize="9">
                    Soil • Weather • Leaf CNN
                  </text>
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-900">React + Vite</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Farmer UI</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-900">Express + DB</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Secure API</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-bold text-slate-900">FastAPI ML</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Models (Ph 3+)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-agri-primary">
            Platform Modules
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Practical Tools for Every Stage of the Crop Cycle
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Designed with straightforward forms, clear disclaimers, and evidence-backed ML workflows
            rather than black-box guesses.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="agri-card-hover p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-agri-secondary text-agri-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="workflow" className="border-t border-slate-200/80 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-agri-primary">
              Simple 3-Step Workflow
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Built for Simplicity on Any Smartphone
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/80 bg-agri-bg p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-agri-primary text-xs font-extrabold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-semibold text-slate-700">
            AgriSmart AI — B.Tech CSE Final-Year Project
          </p>
          <div className="flex items-center gap-5">
            <Link to="/dashboard" className="hover:text-agri-primary">
              Dashboard
            </Link>
            <Link to="/login" className="hover:text-agri-primary">
              Login
            </Link>
            <Link to="/register" className="hover:text-agri-primary">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
