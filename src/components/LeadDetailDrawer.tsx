import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Phone,
  MessageCircle,
  Mail,
  Globe,
  MapPin,
  Trash2,
  Save,
  Plus,
  AlertTriangle,
  Calendar,
  FileText,
  ChevronDown,
} from 'lucide-react';
import {
  CURRENCIES,
  LEAD_LIMITS,
  MARKETS,
  SERVICE_INTERESTS,
  SOURCES,
  SPECIALTIES,
  STAGES,
  type CurrencyCode,
  type Lead,
  type LeadFormValues,
  type LeadSource,
  type LeadStage,
  type Market,
  type NoteType,
  type ServiceInterest,
  type Specialty,
} from '../types/lead';
import {
  addDaysToIsoDate,
  buildTelHref,
  buildWhatsAppCustomHref,
  buildWhatsAppHref,
  ensureHttpUrl,
  findDuplicateLeads,
  formatTimestampLabel,
  getTodayIsoDate,
} from '../lib/validation';
import { STAGE_META } from './StageStyle';

interface LeadDetailDrawerProps {
  lead: Lead | null;
  allLeads: Lead[];
  onClose: () => void;
  onSave: (leadId: string, values: Partial<LeadFormValues>) => Promise<void>;
  onAddNote: (lead: Lead, text: string, type: NoteType) => Promise<void>;
  onDelete: (leadId: string) => Promise<void>;
  onSelectLead: (lead: Lead) => void;
  onOpenProposal: (leadSnapshot: Lead) => void;
}

const NOTE_TYPES: { value: NoteType; label: string }[] = [
  { value: 'call', label: 'Call' },
  { value: 'visit', label: 'Clinic Visit' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
  { value: 'note', label: 'Note' },
];

export function LeadDetailDrawer({
  lead,
  allLeads,
  onClose,
  onSave,
  onAddNote,
  onDelete,
  onSelectLead,
  onOpenProposal,
}: LeadDetailDrawerProps) {
  const [form, setForm] = useState<LeadFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState<NoteType>('call');
  const [addingNote, setAddingNote] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [waMenuOpen, setWaMenuOpen] = useState(false);

  useEffect(() => {
    if (!lead) {
      setForm(null);
      setConfirmDelete(false);
      setNoteText('');
      return;
    }
    setForm({
      clinicName: lead.clinicName,
      doctorName: lead.doctorName,
      specialty: lead.specialty,
      area: lead.area,
      market: lead.market,
      phone: lead.phone,
      whatsapp: lead.whatsapp,
      email: lead.email,
      website: lead.website,
      googleMapsUrl: lead.googleMapsUrl,
      source: lead.source,
      serviceInterest: [...lead.serviceInterest],
      stage: lead.stage,
      dealValue: lead.dealValue,
      currency: lead.currency,
      nextFollowUpDate: lead.nextFollowUpDate,
      notes: [...lead.notes],
    });
    setConfirmDelete(false);
    setNoteText('');
    setWaMenuOpen(false);
  }, [lead]);

  const duplicates = useMemo(() => {
    if (!lead || !form) return [];
    return findDuplicateLeads(
      allLeads,
      { phone: form.phone, whatsapp: form.whatsapp, website: form.website },
      lead.id,
    );
  }, [allLeads, form, lead]);

  if (!lead || !form) return null;

  const toggleService = (service: ServiceInterest) => {
    setForm((prev) => {
      if (!prev) return prev;
      const exists = prev.serviceInterest.includes(service);
      return {
        ...prev,
        serviceInterest: exists
          ? prev.serviceInterest.filter((s) => s !== service)
          : [...prev.serviceInterest, service],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clinicName.trim()) return;
    setSaving(true);
    try {
      await onSave(lead.id, form);
    } finally {
      setSaving(false);
    }
  };

  const handleLogNote = async () => {
    if (!noteText.trim()) return;
    setAddingNote(true);
    try {
      await onAddNote(lead, noteText, noteType);
      setNoteText('');
    } finally {
      setAddingNote(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(lead.id);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  const today = getTodayIsoDate();
  const telHref = buildTelHref(form.phone);
  const waTarget = form.whatsapp || form.phone;
  const waHref = buildWhatsAppHref(waTarget, form.clinicName);
  const mailHref = form.email.trim() ? `mailto:${form.email.trim()}` : '';
  const webHref = ensureHttpUrl(form.website);
  const mapsHref = ensureHttpUrl(form.googleMapsUrl);

  const greetingName = form.doctorName.trim() || `${form.clinicName.trim()} team`;
  const clinicTitle = form.clinicName.trim() || 'your clinic';
  const waTemplates = [
    {
      id: 'cold-intro',
      label: 'Cold Intro (AI Receptionist + Local SEO)',
      preview: 'After-hours inquiry capture & Google Maps ranking',
      href: buildWhatsAppCustomHref(
        waTarget,
        `Hi ${greetingName}, reaching out from HealthVeta. Many ${form.specialty} clinics in ${form.area.trim() || 'your area'} miss evening and weekend patient inquiries. We help ${clinicTitle} capture every after-hours booking with a 24/7 AI Receptionist and Local SEO. Would you be open to a quick 10-minute walkthrough this week?`,
      ),
    },
    {
      id: 'post-visit',
      label: 'Post-Visit / Post-Call Follow-Up',
      preview: 'Recap discussion and confirm next step',
      href: buildWhatsAppCustomHref(
        waTarget,
        `Hi ${greetingName}, great speaking with you regarding ${clinicTitle}! As discussed, I am following up so we can map out the best plan to increase patient bookings for ${clinicTitle}. What time works tomorrow for a brief follow-up?`,
      ),
    },
    {
      id: 'proposal-nudge',
      label: 'Proposal Follow-Up Nudge',
      preview: 'Gentle check-in on sent HealthVeta proposal',
      href: buildWhatsAppCustomHref(
        waTarget,
        `Hi ${greetingName}, just checking in on the HealthVeta growth proposal we shared for ${clinicTitle}. Happy to answer any questions or adjust the deliverables whenever you have 5 minutes.`,
      ),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0B2545]/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="Lead details"
        className="relative z-10 w-full max-w-xl bg-white h-full flex flex-col border-l border-[#E2E8F0] shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-3 bg-[#F8FAFC]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-[#0B2545] truncate">
                {lead.clinicName}
              </h2>
              <span
                className={`px-2 py-0.5 text-xs font-semibold rounded-md border ${STAGE_META[form.stage].badgeClass}`}
              >
                {form.stage}
              </span>
            </div>
            <p className="text-xs text-[#475569] mt-0.5">
              {form.specialty}
              {form.area ? ` · ${form.area}` : ''} · {form.market}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                title="Delete lead"
                aria-label="Delete lead"
                className="p-2 rounded-lg text-[#475569] hover:text-[#DC2626] hover:bg-red-50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-1 bg-red-50 border border-red-200 rounded-lg px-2 py-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                >
                  {deleting ? 'Deleting...' : 'Confirm'}
                </button>
                <span className="text-red-300">|</span>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs font-medium text-[#475569] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="p-2 rounded-lg text-[#475569] hover:text-[#0B2545] hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 1-Click Outreach & Proposal Action Strip */}
        <div className="px-5 py-3 border-b border-[#E2E8F0] flex flex-wrap items-center gap-2 bg-white">
          <button
            type="button"
            onClick={() =>
              onOpenProposal({
                ...lead,
                ...form,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#1D6FD6] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            Generate Proposal
          </button>

          <div className="relative">
            <button
              type="button"
              disabled={!waHref}
              onClick={() => setWaMenuOpen((v) => !v)}
              title={
                waHref
                  ? 'Choose a personalized WhatsApp template'
                  : 'Add a phone or WhatsApp number below to send templates'
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-xs font-semibold text-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp Message
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {waMenuOpen && waHref && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white border border-[#E2E8F0] rounded-xl shadow-xl z-30 py-1.5">
                <div className="px-3 py-1.5 border-b border-[#E2E8F0] text-[11px] font-semibold text-[#475569]">
                  Send personalized template
                </div>
                {waTemplates.map((tpl) => (
                  <a
                    key={tpl.id}
                    href={tpl.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setWaMenuOpen(false)}
                    className="block px-3 py-2 hover:bg-[#EFF6FF] transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#0B2545]">{tpl.label}</p>
                    <p className="text-[11px] text-[#475569] truncate">{tpl.preview}</p>
                  </a>
                ))}
              </div>
            )}
          </div>

          {telHref && (
            <a
              href={telHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-[#1D6FD6] text-xs font-semibold text-[#0B2545]"
            >
              <Phone className="w-3.5 h-3.5 text-[#1D6FD6]" />
              Call
            </a>
          )}
          {mailHref && (
            <a
              href={mailHref}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-[#1D6FD6] text-xs font-semibold text-[#0B2545]"
            >
              <Mail className="w-3.5 h-3.5 text-[#1D6FD6]" />
              Email
            </a>
          )}
          {webHref && (
            <a
              href={webHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-[#1D6FD6] text-xs font-semibold text-[#0B2545]"
            >
              <Globe className="w-3.5 h-3.5 text-[#1D6FD6]" />
              Website
            </a>
          )}
          {mapsHref && (
            <a
              href={mapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-[#1D6FD6] text-xs font-semibold text-[#0B2545]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1D6FD6]" />
              Google Maps
            </a>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto crm-scroll p-5 space-y-6">
          {/* Duplicate Warning */}
          {duplicates.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                <span>Possible duplicate clinic detected</span>
              </div>
              {duplicates.map((dup) => (
                <div key={dup.lead.id} className="flex items-center justify-between gap-2 pl-5">
                  <span>
                    Matches <strong>{dup.lead.clinicName}</strong> ({dup.reason})
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectLead(dup.lead)}
                    className="font-semibold text-[#1D6FD6] hover:underline cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Call / Visit Log Composer & Timeline */}
          <section className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs font-bold text-[#0B2545]">
                Call & Visit Activity Log
              </h3>
              <span className="font-mono-num text-[11px] text-[#475569]">
                {lead.notes.length} {lead.notes.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {NOTE_TYPES.map((nt) => (
                <button
                  key={nt.value}
                  type="button"
                  onClick={() => setNoteType(nt.value)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                    noteType === nt.value
                      ? 'bg-[#0B2545] text-white border-[#0B2545]'
                      : 'bg-white text-[#475569] border-[#E2E8F0]'
                  }`}
                >
                  {nt.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <textarea
                rows={2}
                maxLength={LEAD_LIMITS.noteTextMax}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log receptionist feedback, doctor availability, or follow-up details..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={addingNote || !noteText.trim()}
                  onClick={handleLogNote}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D6FD6] hover:bg-[#1557B0] disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {addingNote ? 'Logging...' : 'Log Timestamped Note'}
                </button>
              </div>
            </div>

            {lead.notes.length > 0 && (
              <div className="pt-2 border-t border-[#E2E8F0] space-y-2.5 max-h-52 overflow-y-auto crm-scroll">
                {lead.notes.map((n) => (
                  <div key={n.id} className="bg-white border border-[#E2E8F0] rounded-lg p-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#475569] mb-1">
                      <span className="font-semibold text-[#1D6FD6] capitalize">
                        {n.type}
                      </span>
                      <span className="font-mono-num">{formatTimestampLabel(n.createdAt)}</span>
                    </div>
                    <p className="text-xs text-[#0F172A] whitespace-pre-wrap leading-relaxed">
                      {n.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Editable Lead Profile Form */}
          <form id="lead-detail-form" onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Clinic Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={LEAD_LIMITS.clinicNameMax}
                  value={form.clinicName}
                  onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Doctor / Decision Maker
                </label>
                <input
                  type="text"
                  maxLength={LEAD_LIMITS.doctorNameMax}
                  value={form.doctorName}
                  onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                  placeholder="Dr. Sharma"
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Specialty
                </label>
                <select
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value as Specialty })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:border-[#1D6FD6]"
                >
                  {SPECIALTIES.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Pipeline Stage
                </label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value as LeadStage })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:border-[#1D6FD6]"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Source
                </label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:border-[#1D6FD6]"
                >
                  {SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Area / Neighborhood
                </label>
                <input
                  type="text"
                  maxLength={LEAD_LIMITS.areaMax}
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="Bandra, Kharghar, Toronto..."
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Market
                </label>
                <select
                  value={form.market}
                  onChange={(e) => setForm({ ...form, market: e.target.value as Market })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:border-[#1D6FD6]"
                >
                  {MARKETS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Deal Value
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Deal currency"
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}
                    className="px-2.5 py-2 text-sm font-semibold border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] focus:outline-none focus:border-[#1D6FD6]"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    max={LEAD_LIMITS.dealValueMax}
                    value={form.dealValue}
                    onChange={(e) => setForm({ ...form, dealValue: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Next Follow-Up Date
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Calendar className="w-3.5 h-3.5 text-[#475569] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={form.nextFollowUpDate}
                      onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
                      className="w-full pl-8 pr-2 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, nextFollowUpDate: addDaysToIsoDate(today, 2) })
                    }
                    className="px-2 py-2 text-[11px] font-semibold border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] hover:bg-[#EFF6FF] text-[#1D6FD6] cursor-pointer whitespace-nowrap"
                  >
                    +2d
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  maxLength={LEAD_LIMITS.phoneMax}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  WhatsApp
                </label>
                <input
                  type="tel"
                  maxLength={LEAD_LIMITS.whatsappMax}
                  value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  maxLength={LEAD_LIMITS.emailMax}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Website
                </label>
                <input
                  type="text"
                  maxLength={LEAD_LIMITS.websiteMax}
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Google Maps URL
                </label>
                <input
                  type="text"
                  maxLength={LEAD_LIMITS.googleMapsUrlMax}
                  value={form.googleMapsUrl}
                  onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                  Service Interest
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICE_INTERESTS.map((srv) => {
                    const active = form.serviceInterest.includes(srv);
                    return (
                      <button
                        key={srv}
                        type="button"
                        onClick={() => toggleService(srv)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D6FD6] text-white border-[#1D6FD6]'
                            : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#3B82F6]'
                        }`}
                      >
                        {srv}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Sticky Drawer Footer */}
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0B2545] rounded-lg cursor-pointer"
          >
            Close
          </button>
          <button
            type="submit"
            form="lead-detail-form"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </aside>
    </div>
  );
}
