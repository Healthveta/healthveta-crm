import React, { useMemo, useState } from 'react';
import { Clock, Search, AlertTriangle, Plus } from 'lucide-react';
import {
  MARKETS,
  STAGES,
  type CurrencyCode,
  type Lead,
  type LeadStage,
  type Market,
} from '../types/lead';
import {
  convertAmount,
  formatCurrency,
  formatShortDate,
  getDaysOverdue,
  getFollowUpStatus,
} from '../lib/validation';
import { STAGE_META } from './StageStyle';

interface PipelineViewProps {
  leads: Lead[];
  loading: boolean;
  displayCurrency: CurrencyCode;
  onSelectLead: (lead: Lead) => void;
  onMoveStage: (leadId: string, newStage: LeadStage) => Promise<void>;
  onOpenQuickAdd: () => void;
}

export function PipelineView({
  leads,
  loading,
  displayCurrency,
  onSelectLead,
  onMoveStage,
  onOpenQuickAdd,
}: PipelineViewProps) {
  const [search, setSearch] = useState('');
  const [marketFilter, setMarketFilter] = useState<'ALL' | Market>('ALL');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (marketFilter !== 'ALL' && lead.market !== marketFilter) return false;
      if (!q) return true;
      return (
        lead.clinicName.toLowerCase().includes(q) ||
        lead.doctorName.toLowerCase().includes(q) ||
        lead.area.toLowerCase().includes(q) ||
        lead.specialty.toLowerCase().includes(q)
      );
    });
  }, [leads, marketFilter, search]);

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggingId(leadId);
    e.dataTransfer.setData('text/plain', leadId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = async (e: React.DragEvent, targetStage: LeadStage) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverStage(null);
    if (!leadId) return;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.stage === targetStage) return;
    await onMoveStage(leadId, targetStage);
  };

  if (loading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => (
          <div
            key={stage}
            className="w-72 shrink-0 h-96 bg-white border border-[#E2E8F0] rounded-xl p-4 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Pipeline Filter Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter clinics, doctors, or area..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMarketFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              marketFilter === 'ALL'
                ? 'bg-[#0B2545] text-white'
                : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0B2545] border border-[#E2E8F0]'
            }`}
          >
            All Markets
          </button>
          {MARKETS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMarketFilter(m)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                marketFilter === m
                  ? 'bg-[#1D6FD6] text-white'
                  : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0B2545] border border-[#E2E8F0]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal Kanban Columns */}
      <div className="flex gap-4 overflow-x-auto pb-4 crm-scroll items-start">
        {STAGES.map((stage) => {
          const columnLeads = filteredLeads.filter((l) => l.stage === stage);
          const columnValue = columnLeads.reduce(
            (sum, l) => sum + convertAmount(l.dealValue, l.currency, displayCurrency),
            0,
          );
          const isOver = dragOverStage === stage;

          return (
            <div
              key={stage}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStage !== stage) setDragOverStage(stage);
              }}
              onDragLeave={() => {
                if (dragOverStage === stage) setDragOverStage(null);
              }}
              onDrop={(e) => handleDrop(e, stage)}
              className={`w-[280px] shrink-0 rounded-xl border transition-colors flex flex-col max-h-[calc(100vh-220px)] ${
                isOver
                  ? 'bg-[#EFF6FF] border-[#1D6FD6]'
                  : 'bg-slate-100/70 border-[#E2E8F0]'
              }`}
            >
              {/* Column Header */}
              <div className="p-3.5 border-b border-[#E2E8F0] bg-white rounded-t-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-sm shrink-0 ${STAGE_META[stage].headerAccentClass}`}
                    />
                    <h2 className="font-display text-xs font-bold text-[#0B2545] truncate">
                      {stage}
                    </h2>
                  </div>
                  <span className="font-mono-num text-xs font-semibold text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 rounded">
                    {columnLeads.length}
                  </span>
                </div>
                <p className="mt-1 font-mono-num text-[11px] text-[#475569]">
                  {formatCurrency(columnValue, displayCurrency)}
                </p>
              </div>

              {/* Column Cards */}
              <div className="p-2.5 space-y-2.5 overflow-y-auto crm-scroll flex-1">
                {columnLeads.length === 0 ? (
                  <div className="py-8 px-3 text-center">
                    <p className="text-xs text-[#475569]">No clinics here</p>
                    {stage === 'New Lead' && (
                      <button
                        type="button"
                        onClick={onOpenQuickAdd}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1D6FD6] hover:underline cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add lead
                      </button>
                    )}
                  </div>
                ) : (
                  columnLeads.map((lead) => {
                    const followStatus = getFollowUpStatus(lead.nextFollowUpDate);
                    const daysLate = getDaysOverdue(lead.nextFollowUpDate);
                    const isOverdue =
                      followStatus === 'overdue' && lead.stage !== 'Won' && lead.stage !== 'Lost';
                    const isToday =
                      followStatus === 'today' && lead.stage !== 'Won' && lead.stage !== 'Lost';

                    return (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, lead.id)}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDragOverStage(null);
                        }}
                        onClick={() => onSelectLead(lead)}
                        className={`bg-white border rounded-lg p-3.5 cursor-pointer transition-all hover:border-[#3B82F6] ${
                          draggingId === lead.id ? 'opacity-50' : ''
                        } ${
                          isOverdue ? 'border-red-300' : 'border-[#E2E8F0]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#0B2545] leading-snug">
                            {lead.clinicName}
                          </h3>
                        </div>

                        <p className="mt-1 text-xs text-[#475569] truncate">
                          {lead.specialty}
                          {lead.area ? ` · ${lead.area}` : ''}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-[#EFF6FF] text-[#1D6FD6] border border-[#DBEAFE] truncate">
                            {lead.source}
                          </span>
                          <span className="font-mono-num text-xs font-bold text-[#0F172A] shrink-0">
                            {formatCurrency(lead.dealValue, lead.currency)}
                          </span>
                        </div>

                        {(isOverdue || isToday) && (
                          <div
                            className={`mt-2.5 px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 ${
                              isOverdue
                                ? 'bg-red-50 text-[#DC2626] border border-red-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {isOverdue ? (
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                            ) : (
                              <Clock className="w-3 h-3 shrink-0" />
                            )}
                            <span>
                              {isOverdue
                                ? `Overdue · ${daysLate}d (${formatShortDate(lead.nextFollowUpDate)})`
                                : 'Follow-up due today'}
                            </span>
                          </div>
                        )}

                        {/* Quick mobile/touch stage selector */}
                        <div
                          className="mt-2.5 pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-[11px] text-[#475569]">Move:</span>
                          <select
                            aria-label={`Move ${lead.clinicName} stage`}
                            value={lead.stage}
                            onChange={(e) => onMoveStage(lead.id, e.target.value as LeadStage)}
                            className="text-[11px] font-medium text-[#0B2545] bg-[#F8FAFC] border border-[#E2E8F0] rounded px-1.5 py-1 focus:outline-none focus:border-[#1D6FD6] cursor-pointer"
                          >
                            {STAGES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
