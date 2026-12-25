import type { LeadStage } from '../types/lead';

export const STAGE_META: Record<
  LeadStage,
  {
    badgeClass: string;
    headerAccentClass: string;
    shortLabel: string;
  }
> = {
  'New Lead': {
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    headerAccentClass: 'bg-slate-500',
    shortLabel: 'New',
  },
  Contacted: {
    badgeClass: 'bg-[#EFF6FF] text-[#1D6FD6] border-[#DBEAFE]',
    headerAccentClass: 'bg-[#3B82F6]',
    shortLabel: 'Contacted',
  },
  'Follow-Up Needed': {
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    headerAccentClass: 'bg-[#D97706]',
    shortLabel: 'Follow-Up',
  },
  'Demo Booked': {
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    headerAccentClass: 'bg-indigo-600',
    shortLabel: 'Demo',
  },
  'Proposal Sent': {
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    headerAccentClass: 'bg-[#1D6FD6]',
    shortLabel: 'Proposal',
  },
  Won: {
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    headerAccentClass: 'bg-[#16A34A]',
    shortLabel: 'Won',
  },
  Lost: {
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    headerAccentClass: 'bg-rose-500',
    shortLabel: 'Lost',
  },
};
