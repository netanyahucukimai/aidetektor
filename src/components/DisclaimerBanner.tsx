import { Info } from 'lucide-react';
import { OFFICIAL_DISCLAIMER } from '../types/analysis';

interface DisclaimerBannerProps {
  compact?: boolean;
}

export function DisclaimerBanner({ compact = false }: DisclaimerBannerProps) {
  return (
    <div
      role="note"
      aria-label="Disclaimer metodologi analisis"
      className={`rounded-xl border border-slate-200 bg-slate-100/80 text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-300 ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'p-4 text-sm'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A6E] dark:text-sky-400" />
        <div>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Disclaimer Metodologi:{' '}
          </span>
          <span>{OFFICIAL_DISCLAIMER}</span>
        </div>
      </div>
    </div>
  );
}
