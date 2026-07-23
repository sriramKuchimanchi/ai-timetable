import { classNames } from '@/lib/utils';

const COLORS = {
  sky: 'bg-sky-50 text-sky-600 ring-sky-200',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-600 ring-amber-200',
  rose: 'bg-rose-50 text-rose-600 ring-rose-200',
  violet: 'bg-violet-50 text-violet-600 ring-violet-200',
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
};

export default function StatCard({ label, value, icon: Icon, color = 'sky', trend, subtitle }) {
  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-200/70 shadow-sm p-5 transition-all hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={classNames('rounded-xl p-2.5 ring-1', COLORS[color])}>
            <Icon className="h-6 w-6" />
          </div>
        )}
      </div>
      {trend && <p className="mt-3 text-xs text-slate-500">{trend}</p>}
    </div>
  );
}
