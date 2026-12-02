export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  loading = false,
  tone = 'green',
}) {
  const toneStyles = {
    green: 'bg-agri-secondary text-agri-primary',
    amber: 'bg-agri-accentSoft text-amber-700',
    sky: 'bg-sky-50 text-sky-700',
    slate: 'bg-slate-100 text-slate-700',
  };

  if (loading) {
    return (
      <div className="agri-card p-5 animate-pulse">
        <div className="flex items-start justify-between">
          <div className="h-4 w-28 rounded bg-slate-200" />
          <div className="h-10 w-10 rounded-xl bg-slate-200" />
        </div>
        <div className="mt-4 h-7 w-24 rounded bg-slate-200" />
        <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
      </div>
    );
  }

  return (
    <div className="agri-card-hover p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              toneStyles[tone] || toneStyles.green
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">{subtitle}</p>
        {badge && (
          <span className="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}
