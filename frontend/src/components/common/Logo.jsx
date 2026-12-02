import { Link } from 'react-router-dom';

export default function Logo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-primary text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-6 w-6"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      </span>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            AgriSmart <span className="text-agri-primary">AI</span>
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            Intelligent Farm Advisory
          </span>
        </div>
      )}
    </Link>
  );
}
