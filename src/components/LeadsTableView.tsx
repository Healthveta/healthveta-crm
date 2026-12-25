import { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Upload,
  Phone,
  MessageCircle,
  MapPin,
  X,
  Plus,
  Filter,
} from 'lucide-react';
import {
  MARKETS,
  SOURCES,
  SPECIALTIES,
  STAGES,
  type Lead,
  type LeadSource,
  type LeadStage,
  type Market,
  type Specialty,
} from '../types/lead';
import {
  buildTelHref,
  buildWhatsAppHref,
  ensureHttpUrl,
  formatCurrency,
  formatShortDate,
  getFollowUpStatus,
} from '../lib/validation';
import { STAGE_META } from './StageStyle';

interface LeadsTableViewProps {
  leads: Lead[];
  loading: boolean;
  onSelectLead: (lead: Lead) => void;
  onExportCsv: (filteredLeads: Lead[]) => void;
  onOpenCsvImport: () => void;
  onOpenQuickAdd: () => void;
}

export function LeadsTableView({
  leads,
  loading,
  onSelectLead,
  onExportCsv,
  onOpenCsvImport,
  onOpenQuickAdd,
}: LeadsTableViewProps) {
  const [search, setSearch] = useState('');
  const [selectedStages, setSelectedStages] = useState<LeadStage[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<Specialty[]>([]);
  const [selectedMarkets, setSelectedMarkets] = useState<Market[]>([]);
  const [selectedSources, setSelectedSources] = useState<LeadSource[]>([]);
  const [showFilters, setShowFilters] = useState(true);

  const toggleItem = <T,>(list: T[], item: T, setter: (next: T[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const hasActiveFilters =
    search.trim().length > 0 ||
    selectedStages.length > 0 ||
    selectedSpecialties.length > 0 ||
    selectedMarkets.length > 0 ||
    selectedSources.length > 0;

  const clearAllFilters = () => {
    setSearch('');
    setSelectedStages([]);
    setSelectedSpecialties([]);
    setSelectedMarkets([]);
    setSelectedSources([]);
  };

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (selectedStages.length > 0 && !selectedStages.includes(lead.stage)) return false;
      if (selectedSpecialties.length > 0 && !selectedSpecialties.includes(lead.specialty))
        return false;
      if (selectedMarkets.length > 0 && !selectedMarkets.includes(lead.market)) return false;
      if (selectedSources.length > 0 && !selectedSources.includes(lead.source)) return false;
      if (!q) return true;
      return (
        lead.clinicName.toLowerCase().includes(q) ||
        lead.doctorName.toLowerCase().includes(q) ||
        lead.area.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.whatsapp.toLowerCase().includes(q)
      );
    });
  }, [leads, search, selectedStages, selectedSpecialties, selectedMarkets, selectedSources]);

  if (loading) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Search + CSV Import/Export */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search clinic, doctor, area, or phone..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                showFilters
                  ? 'bg-[#EFF6FF] text-[#1D6FD6] border-[#DBEAFE]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0B2545]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              Filters
            </button>

            <button
              type="button"
              onClick={onOpenCsvImport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0B2545] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#1D6FD6]" />
              Import CSV
            </button>

            <button
              type="button"
              onClick={() => onExportCsv(filteredLeads)}
              disabled={filteredLeads.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] disabled:opacity-50 text-[#0B2545] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#1D6FD6]" />
              Export CSV ({filteredLeads.length})
            </button>
          </div>
        </div>

        {/* Multi-Filter Chips */}
        {showFilters && (
          <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
            {/* Stage Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#475569] w-16 shrink-0">
                Stage
              </span>
              {STAGES.map((st) => {
                const active = selectedStages.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleItem(selectedStages, st, setSelectedStages)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1D6FD6] text-white border-[#1D6FD6]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#3B82F6]'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>

            {/* Market Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#475569] w-16 shrink-0">
                Market
              </span>
              {MARKETS.map((mk) => {
                const active = selectedMarkets.includes(mk);
                return (
                  <button
                    key={mk}
                    type="button"
                    onClick={() => toggleItem(selectedMarkets, mk, setSelectedMarkets)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#3B82F6]'
                    }`}
                  >
                    {mk}
                  </button>
                );
              })}
            </div>

            {/* Source Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#475569] w-16 shrink-0">
                Source
              </span>
              {SOURCES.map((src) => {
                const active = selectedSources.includes(src);
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => toggleItem(selectedSources, src, setSelectedSources)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1D6FD6] text-white border-[#1D6FD6]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#3B82F6]'
                    }`}
                  >
                    {src}
                  </button>
                );
              })}
            </div>

            {/* Specialty Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#475569] w-16 shrink-0">
                Specialty
              </span>
              {SPECIALTIES.map((sp) => {
                const active = selectedSpecialties.includes(sp);
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => toggleItem(selectedSpecialties, sp, setSelectedSpecialties)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1D6FD6] text-white border-[#1D6FD6]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#3B82F6]'
                    }`}
                  >
                    {sp}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <div className="pt-1 flex items-center justify-between text-xs text-[#475569]">
                <span className="tabular-nums">
                  Showing {filteredLeads.length} of {leads.length} clinics
                </span>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 font-semibold text-[#1D6FD6] hover:underline cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredLeads.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-[#0B2545]">
            {leads.length === 0 ? 'No clinic leads added yet' : 'No clinics match your filters'}
          </p>
          <p className="text-xs text-[#475569] mt-1 mb-5">
            {leads.length === 0
              ? 'Add a clinic manually or import your Google Maps CSV list.'
              : 'Try adjusting your search query or clearing one of the active filters.'}
          </p>
          {leads.length === 0 ? (
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add First Lead
            </button>
          ) : (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#1D6FD6] bg-[#EFF6FF] border border-[#DBEAFE] rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Data Table */}
          <div className="hidden md:block bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto crm-scroll">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#475569]">
                    <th className="py-3 px-4">Clinic & Doctor</th>
                    <th className="py-3 px-4">Specialty · Area</th>
                    <th className="py-3 px-4">Stage</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Follow-Up</th>
                    <th className="py-3 px-4 text-right">Deal Value</th>
                    <th className="py-3 px-4 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {filteredLeads.map((lead) => {
                    const followStatus = getFollowUpStatus(lead.nextFollowUpDate);
                    const telHref = buildTelHref(lead.phone);
                    const waHref = buildWhatsAppHref(lead.whatsapp || lead.phone, lead.clinicName);
                    const mapsHref = ensureHttpUrl(lead.googleMapsUrl);

                    return (
                      <tr
                        key={lead.id}
                        onClick={() => onSelectLead(lead)}
                        className="hover:bg-[#EFF6FF]/40 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#0B2545]">{lead.clinicName}</p>
                          <p className="text-xs text-[#475569]">
                            {lead.doctorName || 'No doctor listed'}
                            {lead.phone ? ` · ${lead.phone}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-xs font-medium text-[#0F172A]">{lead.specialty}</p>
                          <p className="text-xs text-[#475569]">
                            {lead.area || '—'} · {lead.market}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-md border whitespace-nowrap ${STAGE_META[lead.stage].badgeClass}`}
                          >
                            {lead.stage}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#475569] whitespace-nowrap">
                          {lead.source}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-xs whitespace-nowrap">
                          {lead.nextFollowUpDate ? (
                            <span
                              className={
                                followStatus === 'overdue' &&
                                lead.stage !== 'Won' &&
                                lead.stage !== 'Lost'
                                  ? 'text-[#DC2626] font-semibold'
                                  : followStatus === 'today' &&
                                      lead.stage !== 'Won' &&
                                      lead.stage !== 'Lost'
                                    ? 'text-[#1D6FD6] font-semibold'
                                    : 'text-[#475569]'
                              }
                            >
                              {formatShortDate(lead.nextFollowUpDate)}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#0B2545] whitespace-nowrap">
                          {formatCurrency(lead.dealValue, lead.currency)}
                        </td>
                        <td
                          className="py-3 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            {telHref && (
                              <a
                                href={telHref}
                                title={`Call ${lead.phone}`}
                                aria-label={`Call ${lead.clinicName}`}
                                className="p-1.5 rounded-md border border-[#E2E8F0] hover:border-[#1D6FD6] text-[#1D6FD6] bg-white"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open WhatsApp"
                                aria-label={`WhatsApp ${lead.clinicName}`}
                                className="p-1.5 rounded-md border border-emerald-200 hover:bg-emerald-100 text-emerald-700 bg-emerald-50"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {mapsHref && (
                              <a
                                href={mapsHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open Google Maps"
                                aria-label={`Google Maps for ${lead.clinicName}`}
                                className="p-1.5 rounded-md border border-[#E2E8F0] hover:border-[#1D6FD6] text-[#475569] bg-white"
                              >
                                <MapPin className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {filteredLeads.map((lead) => {
              const telHref = buildTelHref(lead.phone);
              const waHref = buildWhatsAppHref(lead.whatsapp || lead.phone, lead.clinicName);
              return (
                <div
                  key={lead.id}
                  onClick={() => onSelectLead(lead)}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0B2545]">
                        {lead.clinicName}
                      </h3>
                      <p className="text-xs text-[#475569]">
                        {lead.specialty}
                        {lead.area ? ` · ${lead.area}` : ''}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border shrink-0 ${STAGE_META[lead.stage].badgeClass}`}
                    >
                      {lead.stage}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#475569]">
                      {lead.source} · {formatShortDate(lead.nextFollowUpDate)}
                    </span>
                    <span className="font-mono-num font-bold text-[#0B2545]">
                      {formatCurrency(lead.dealValue, lead.currency)}
                    </span>
                  </div>

                  <div
                    className="flex items-center gap-2 pt-2 border-t border-[#E2E8F0]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {telHref && (
                      <a
                        href={telHref}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#0B2545]"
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
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
