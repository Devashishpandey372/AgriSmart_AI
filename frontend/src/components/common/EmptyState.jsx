import { Link } from 'react-router-dom';

export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionTo,
  badge,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-secondary text-agri-primary">
          <Icon className="h-6 w-6" />
        </div>
      )}
      {badge && (
        <span className="mb-2 inline-flex items-center rounded-full bg-agri-accentSoft px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          {badge}
        </span>
      )}
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
        {description}
      </p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="agri-btn-secondary mt-4 px-4 py-2 text-xs">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
