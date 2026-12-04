import type { IndexCategory } from '../types/analysis';

interface PercentageRingProps {
  percentage: number;
  category: IndexCategory;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function PercentageRing({
  percentage,
  category,
  size = 96,
  strokeWidth = 9,
  label = 'Indikasi AI',
}: PercentageRingProps) {
  const clamped = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    category === 'perhatian_lebih'
      ? '#DC2626'
      : category === 'tinjau_moderat'
        ? '#D97706'
        : '#059669';

  const textColor =
    category === 'perhatian_lebih'
      ? 'text-red-600 dark:text-red-400'
      : category === 'tinjau_moderat'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-emerald-600 dark:text-emerald-400';

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`${label}: ${clamped}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-xl font-extrabold leading-none tracking-tight ${textColor}`}>
          {Math.round(clamped)}%
        </span>
        <span className="mt-1 text-[9px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          {label}
        </span>
      </div>
    </div>
  );
}
