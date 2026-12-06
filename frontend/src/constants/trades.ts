export const PROFESSIONS = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason',
  'Painter',
  'Welder',
  'Construction Labourer',
  'Furniture Craftsman',
  'Tile Installer',
] as const;

export const WORK_TYPE_LABELS: Record<string, string> = {
  ONE_TIME: 'One-Time',
  DAILY: 'Daily Work',
  CONTRACT: 'Contract',
  LONG_TERM: 'Long-Term',
};

export const URGENCY_STYLES: Record<string, string> = {
  IMMEDIATE: 'bg-rose-50 text-rose-700 border-rose-200',
  NORMAL: 'bg-slate-100 text-slate-700 border-slate-200',
  FLEXIBLE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};
