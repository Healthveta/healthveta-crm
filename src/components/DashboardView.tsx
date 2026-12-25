import { useState } from 'react';
import {
  Phone,
  MessageCircle,
  CalendarClock,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
  Upload,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { STAGES, type CurrencyCode, type Lead, type LeadStage } from '../types/lead';
import {
  addDaysToIsoDate,
  buildTelHref,
  buildWhatsAppHref,
  convertAmount,
  formatCurrency,
  getDaysOverdue,
  getFollowUpStatus,
  getTodayIsoDate,
} from '../lib/validation';
import { STAGE_META } from './StageStyle';
import type { CrmRoute } from './SidebarLayout';

interface DashboardViewProps {
  leads: Lead[];
  loading: boolean;
  displayCurrency: CurrencyCode;
  onSelectLead: (lead: Lead) => void;
  onMarkDone: (lead: Lead) => Promise<void>;
  onReschedule: (lead: Lead, newDate: string) => Promise<void>;
  onOpenQuickAdd: () => void;
  onOpenCsvImport: () => void;
  onNavigate: (route: CrmRoute) => void;
}

export function DashboardView({
  leads,
  loading,
  displayCurrency,
  onSelectLead,
  onMarkDone,
  onReschedule,
  onOpenQuickAdd,
  onOpenCsvImport,
  onNavigate,
}: DashboardViewProps) {
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [customDate, setCustomDate] = useState<string>(getTodayIsoDate());
  const [busyId, setBusyId] = useState<string | null>(null);

  const today = getTodayIsoDate();

  const activeLeads = leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost');
  const demosBooked = leads.filter((l) => l.stage === 'Demo Booked');
  const proposalsSent = leads.filter((l) => l.stage === 'Proposal Sent');
  const wonLeads = leads.filter((l) => l.stage === 'Won');

  const actionQueue = leads
    .filter((l) => {
      if (l.stage === 'Won' || l.stage === 'Lost') return false;
      if (!l.nextFollowUpDate) return false;
      return l.nextFollowUpDate <= today;
    })
    .sort((a, b) => a.nextFollowUpDate.localeCompare(b.nextFollowUpDate));

  const overdueCount = actionQueue.filter((l) => l.nextFollowUpDate < today).length;

  const monthlyWonTotal = wonLeads.reduce(
    (sum, l) => sum + convertAmount(l.dealValue, l.currency, displayCurrency),
    0,
  );

  const activePipelineTotal = activeLeads.reduce(
    (sum, l) => sum + convertAmount(l.dealValue, l.currency, displayCurrency),
    0,
  );

  const handleMarkDone = async (lead: Lead) => {
    setBusyId(lead.id);
    try {
      await onMarkDone(lead);
    } finally {
      setBusyId(null);
    }
  };

  const handleRescheduleSave = async (lead: Lead, newDate: string) => {
    if (!newDate) return;
    setBusyId(lead.id);
    try {
      await onReschedule(lead, newDate);
      setRescheduleId(null);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-[#E2E8F0] rounded-xl p-5 animate-pulse">
              <div className="h-3 w-24 bg-slate-200 rounded mb-4" />
              <div className="h-7 w-16 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="h-64 bg-white border border-[#E2E8F0] rounded-xl p-6 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top 5 KPI Cards */}
      <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#475569]">Total Active Leads</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#0B2545]">
            {activeLeads.length}
          </p>
          <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
            {formatCurrency(activePipelineTotal, displayCurrency)} pipeline
          </p>
        </div>

        <div
          className={`rounded-xl p-5 border ${
            actionQueue.length > 0
              ? 'bg-[#EFF6FF] border-[#DBEAFE]'
              : 'bg-white border-[#E2E8F0]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#1D6FD6]">Follow-Ups Due Today</p>
            {actionQueue.length > 0 && (
              <AlertTriangle className="w-4 h-4 text-[#1D6FD6] shrink-0" />
            )}
          </div>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#0B2545]">
            {actionQueue.length}
          </p>
          <p className="mt-1.5 text-xs font-medium text-[#1D6FD6] tabular-nums">
            {overdueCount > 0 ? `${overdueCount} overdue` : 'All caught up on overdue'}
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#475569]">Demos Booked</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#0B2545]">
            {demosBooked.length}
          </p>
          <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
            {formatCurrency(
              demosBooked.reduce((s, l) => s + convertAmount(l.dealValue, l.currency, displayCurrency), 0),
              displayCurrency,
            )}{' '}
            value
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#475569]">Proposals Sent</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#0B2545]">
            {proposalsSent.length}
          </p>
          <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
            {formatCurrency(
              proposalsSent.reduce((s, l) => s + convertAmount(l.dealValue, l.currency, displayCurrency), 0),
              displayCurrency,
            )}{' '}
            closing
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#475569]">Monthly Won Revenue</p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-[#16A34A]">
            {formatCurrency(monthlyWonTotal, displayCurrency)}
          </p>
          <p className="mt-1.5 text-xs text-[#475569] tabular-nums">
            {wonLeads.length} {wonLeads.length === 1 ? 'clinic' : 'clinics'} closed
          </p>
        </div>
      </section>

      {/* Empty Workspace Onboarding if 0 leads */}
      {leads.length === 0 ? (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-8 md:p-10 text-center">
          <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] text-[#1D6FD6] flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#0B2545] mb-1.5">
            Your clinic pipeline is ready
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto mb-6">
            Add your first clinic walk-in or cold outreach lead, or bulk-import a scraped Google Maps CSV list to populate your CRM.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add First Clinic Lead
            </button>
            <button
              type="button"
              onClick={onOpenCsvImport}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B2545] bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Import Google Maps CSV
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Today's Action Queue */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B2545]">
                  Today&apos;s Action Queue
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Clinics due today or overdue for follow-up — call, WhatsApp, or reschedule in one tap
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/leads')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D6FD6] hover:text-[#1557B0] cursor-pointer whitespace-nowrap"
              >
                View all {leads.length} leads
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {actionQueue.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-[#16A34A] mx-auto mb-2.5" />
                <p className="text-sm font-semibold text-[#0B2545]">
                  No follow-ups due today
                </p>
                <p className="text-xs text-[#475569] mt-1">
                  All scheduled clinic follow-ups are future-dated or completed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {actionQueue.map((lead) => {
                  const status = getFollowUpStatus(lead.nextFollowUpDate);
                  const daysLate = getDaysOverdue(lead.nextFollowUpDate);
                  const telHref = buildTelHref(lead.phone);
                  const waHref = buildWhatsAppHref(lead.whatsapp || lead.phone, lead.clinicName);
                  const isRescheduling = rescheduleId === lead.id;
                  const isBusy = busyId === lead.id;

                  return (
                    <div
                      key={lead.id}
                      className="px-5 py-4 hover:bg-[#F8FAFC] transition-colors flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectLead(lead)}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-[#0B2545] group-hover:text-[#1D6FD6] transition-colors">
                            {lead.clinicName}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                              status === 'overdue'
                                ? 'bg-red-50 text-[#DC2626] border-red-200'
                                : 'bg-[#EFF6FF] text-[#1D6FD6] border-[#DBEAFE]'
                            }`}
                          >
                            <Clock className="w-3 h-3" />
                            {status === 'overdue' ? `Overdue · ${daysLate}d` : 'Due Today'}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium rounded-md border ${STAGE_META[lead.stage].badgeClass}`}
                          >
                            {lead.stage}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#475569]">
                          {lead.doctorName && (
                            <>
                              <span className="font-medium text-[#0F172A]">{lead.doctorName}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{lead.specialty}</span>
                          {lead.area && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{lead.area}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {formatCurrency(lead.dealValue, lead.currency)}
                          </span>
                          {lead.notes[0]?.text && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-xs text-[#475569]">
                                Last note: {lead.notes[0].text}
                              </span>
                            </>
                          )}
                        </div>
                      </button>

                      {/* 1-Click Outreach & Action Controls */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {telHref && (
                          <a
                            href={telHref}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0B2545] transition-colors whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#1D6FD6]" />
                            Call
                          </a>
                        )}

                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 transition-colors whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                        )}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkDone(lead)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D6FD6] hover:bg-[#1557B0] disabled:opacity-60 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Done
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setRescheduleId(isRescheduling ? null : lead.id);
                            setCustomDate(addDaysToIsoDate(today, 2));
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] hover:text-[#0B2545] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          Reschedule
                        </button>
                      </div>

                      {isRescheduling && (
                        <div className="w-full lg:w-auto flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E2E8F0]">
                          <button
                            type="button"
                            onClick={() => handleRescheduleSave(lead, addDaysToIsoDate(today, 1))}
                            className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#EFF6FF] text-[#1D6FD6] border border-[#DBEAFE] hover:bg-blue-100 cursor-pointer"
                          >
                            Tomorrow
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRescheduleSave(lead, addDaysToIsoDate(today, 3))}
                            className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#EFF6FF] text-[#1D6FD6] border border-[#DBEAFE] hover:bg-blue-100 cursor-pointer"
                          >
                            +3 Days
                          </button>
                          <input
                            type="date"
                            value={customDate}
                            min={today}
                            onChange={(e) => setCustomDate(e.target.value)}
                            className="px-2 py-1 text-xs border border-[#E2E8F0] rounded-md font-mono-num text-[#0F172A]"
                          />
                          <button
                            type="button"
                            onClick={() => handleRescheduleSave(lead, customDate)}
                            className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#0B2545] text-white cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Pipeline Stage Summary Strip */}
          <section className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-sm font-bold text-[#0B2545]">
                Pipeline Distribution
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('/pipeline')}
                className="text-xs font-semibold text-[#1D6FD6] hover:text-[#1557B0] inline-flex items-center gap-1 cursor-pointer"
              >
                Open Kanban board
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {STAGES.map((stage: LeadStage) => {
                const items = leads.filter((l) => l.stage === stage);
                const stageVal = items.reduce(
                  (sum, l) => sum + convertAmount(l.dealValue, l.currency, displayCurrency),
                  0,
                );
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => onNavigate('/pipeline')}
                    className="text-left p-3 rounded-lg border border-[#E2E8F0] hover:border-[#3B82F6] hover:bg-[#EFF6FF]/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-medium text-[#475569] truncate">
                        {stage}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono-num text-lg font-bold text-[#0B2545]">
                      {items.length}
                    </p>
                    <p className="mt-0.5 font-mono-num text-[11px] text-[#475569] truncate">
                      {formatCurrency(stageVal, displayCurrency)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
