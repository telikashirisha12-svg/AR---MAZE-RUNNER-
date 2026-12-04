import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  accent: 'sage' | 'sky' | 'sun';
}

const ACCENT_MAP = {
  sage: 'bg-[#E6F8F0] text-[#268268] ring-[#BCEBD8]',
  sky: 'bg-[#E8F5FA] text-[#2B7E9E] ring-[#C4E4F0]',
  sun: 'bg-[#FFF6DF] text-[#9A741D] ring-[#F1DDA7]',
};

export function StatCard({ label, value, icon: Icon, accent }: StatCardProps) {
  return (
    <div className="ui-card group relative flex min-h-24 items-center gap-3 overflow-hidden rounded-2xl bg-white/95 p-4 transition-all duration-200 hover:-translate-y-1 hover:border-[#B9E6D7] hover:shadow-[0_16px_34px_rgba(29,102,83,0.12)] sm:gap-4 sm:p-5">
      <div className="pointer-events-none absolute -right-7 -top-8 h-20 w-20 rounded-full bg-[#61DDB6]/[0.07] transition-transform duration-300 group-hover:scale-150" />
      <div
        className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 transition-transform duration-200 group-hover:scale-105 ${ACCENT_MAP[accent]}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="relative min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#718087]">
          {label}
        </p>
        <p className="mt-0.5 truncate text-xl font-extrabold tracking-tight text-[#24323B] sm:text-2xl">
          {value}
        </p>
      </div>
      <span className="relative ml-auto hidden h-2 w-2 shrink-0 rounded-full bg-[#56C9A6] shadow-[0_0_12px_rgba(86,201,166,0.6)] sm:block" />
    </div>
  );
}
