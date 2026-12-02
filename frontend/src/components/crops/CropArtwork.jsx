import { getCropMeta } from '../../constants/crops';

export default function CropArtwork({ cropName, size = 'lg' }) {
  const meta = getCropMeta(cropName);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${meta.gradient} text-white shadow-sm ${
        size === 'sm' ? 'p-4' : 'p-6'
      }`}
    >
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            {meta.category}
          </span>
          <h3
            className={`mt-2 font-extrabold tracking-tight ${
              size === 'sm' ? 'text-lg' : 'text-3xl'
            }`}
          >
            {meta.name}
          </h3>
        </div>

        <svg
          viewBox="0 0 64 64"
          className={size === 'sm' ? 'h-12 w-12 shrink-0 opacity-90' : 'h-20 w-20 shrink-0 opacity-90'}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M32 54V22" />
          <path d="M32 38C22 38 14 30 14 20c10 0 18 8 18 18Z" fill="rgba(255,255,255,0.18)" />
          <path d="M32 30c0-10 8-18 18-18 0 10-8 18-18 18Z" fill="rgba(255,255,255,0.28)" />
          <path d="M18 54h28" />
        </svg>
      </div>
    </div>
  );
}
