import React, { useMemo, useState } from 'react';
import { X, Plus, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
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
  type ServiceInterest,
  type Specialty,
} from '../types/lead';
import {
  addDaysToIsoDate,
  findDuplicateLeads,
  getTodayIsoDate,
} from '../lib/validation';

interface QuickAddModalProps {
  open: boolean;
  allLeads: Lead[];
  defaultCurrency: CurrencyCode;
  onClose: () => void;
  onCreate: (values: Partial<LeadFormValues>) => Promise<void>;
  onOpenExistingLead: (lead: Lead) => void;
}

export function QuickAddModal({
  open,
  allLeads,
  defaultCurrency,
  onClose,
  onCreate,
  onOpenExistingLead,
}: QuickAddModalProps) {
  const today = getTodayIsoDate();
  const [clinicName, setClinicName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [specialty, setSpecialty] = useState<Specialty>('Dentist');
  const [area, setArea] = useState('');
  const [market, setMarket] = useState<Market>(
    defaultCurrency === 'CAD' ? 'Toronto / Canada' : 'Mumbai / India',
  );
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [source, setSource] = useState<LeadSource>('Clinic Walk-In');
  const [stage, setStage] = useState<LeadStage>('New Lead');
  const [dealValue, setDealValue] = useState('35000');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [nextFollowUpDate, setNextFollowUpDate] = useState(addDaysToIsoDate(today, 1));
  const [serviceInterest, setServiceInterest] = useState<ServiceInterest[]>([
    '24/7 AI Receptionist',
  ]);
  const [initialNote, setInitialNote] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [showMore, setShowMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const duplicates = useMemo(() => {
    if (!phone.trim() && !whatsapp.trim() && !website.trim()) return [];
    return findDuplicateLeads(allLeads, {
      phone,
      whatsapp: whatsapp || phone,
      website,
    });
  }, [allLeads, phone, whatsapp, website]);

  if (!open) return null;

  const toggleService = (srv: ServiceInterest) => {
    setServiceInterest((prev) =>
      prev.includes(srv) ? prev.filter((x) => x !== srv) : [...prev, srv],
    );
  };

  const resetForm = () => {
    setClinicName('');
    setDoctorName('');
    setArea('');
    setPhone('');
    setWhatsapp('');
    setInitialNote('');
    setEmail('');
    setWebsite('');
    setGoogleMapsUrl('');
    setShowMore(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinicName.trim()) return;
    setSubmitting(true);
    try {
      const notes = initialNote.trim()
        ? [
            {
              id: `n_${Date.now()}`,
              text: initialNote.trim(),
              createdAt: new Date().toISOString(),
              type: source === 'Clinic Walk-In' ? ('visit' as const) : ('call' as const),
            },
          ]
        : [];

      await onCreate({
        clinicName,
        doctorName,
        specialty,
        area,
        market,
        phone,
        whatsapp: whatsapp || phone,
        email,
        website,
        googleMapsUrl,
        source,
        serviceInterest,
        stage,
        dealValue: Number(dealValue) || 0,
        currency,
        nextFollowUpDate,
        notes,
      });
      resetForm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#0B2545]/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-add-title"
        className="relative z-10 w-full max-w-lg bg-white border border-[#E2E8F0] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#0B2545] text-white flex items-center justify-between">
          <div>
            <h2 id="quick-add-title" className="font-display text-base font-bold">
              Quick-Add Clinic Lead
            </h2>
            <p className="text-xs text-slate-300">
              Log a walk-in clinic or outreach prospect in seconds
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto crm-scroll">
          {/* Duplicate Warning Banner */}
          {duplicates.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
                <span>Duplicate phone or website found in CRM</span>
              </div>
              {duplicates.map((dup) => (
                <div key={dup.lead.id} className="flex items-center justify-between gap-2 pl-5">
                  <span>
                    <strong>{dup.lead.clinicName}</strong> ({dup.reason} · {dup.lead.stage})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenExistingLead(dup.lead);
                    }}
                    className="font-semibold text-[#1D6FD6] hover:underline cursor-pointer"
                  >
                    View existing
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                Clinic Name *
              </label>
              <input
                type="text"
                required
                autoFocus
                maxLength={LEAD_LIMITS.clinicNameMax}
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g. Bandra Smiles Dental Studio"
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                Phone / Mobile
              </label>
              <input
                type="tel"
                maxLength={LEAD_LIMITS.phoneMax}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 12345"
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                Area
              </label>
              <input
                type="text"
                maxLength={LEAD_LIMITS.areaMax}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Bandra, Colaba, Toronto..."
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                Specialty
              </label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value as Specialty)}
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
                Market
              </label>
              <select
                value={market}
                onChange={(e) => {
                  const nextMarket = e.target.value as Market;
                  setMarket(nextMarket);
                  if (nextMarket === 'Toronto / Canada') setCurrency('CAD');
                  if (nextMarket === 'Mumbai / India') setCurrency('INR');
                }}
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
                Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as LeadSource)}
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
                Next Follow-Up
              </label>
              <input
                type="date"
                value={nextFollowUpDate}
                onChange={(e) => setNextFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                Est. Deal Value
              </label>
              <div className="flex gap-1.5">
                <select
                  aria-label="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="px-2 py-2 text-xs font-semibold border border-[#E2E8F0] rounded-lg bg-[#F8FAFC]"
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
                  value={dealValue}
                  onChange={(e) => setDealValue(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                Stage
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as LeadStage)}
                className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg bg-white focus:outline-none focus:border-[#1D6FD6]"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Service Interest
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SERVICE_INTERESTS.map((srv) => {
                const active = serviceInterest.includes(srv);
                return (
                  <button
                    key={srv}
                    type="button"
                    onClick={() => toggleService(srv)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D6FD6] text-white border-[#1D6FD6]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]'
                    }`}
                  >
                    {srv}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0B2545] mb-1">
              Quick Visit / Call Note
            </label>
            <input
              type="text"
              maxLength={LEAD_LIMITS.noteTextMax}
              value={initialNote}
              onChange={(e) => setInitialNote(e.target.value)}
              placeholder="e.g. Left brochure with front desk, call Dr. Rao at 5 PM"
              className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D6FD6]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D6FD6] hover:underline cursor-pointer"
          >
            {showMore ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {showMore ? 'Hide optional fields' : 'Add Doctor, WhatsApp, Email, Website, or Maps URL'}
          </button>

          {showMore && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Doctor Name
                </label>
                <input
                  type="text"
                  maxLength={LEAD_LIMITS.doctorNameMax}
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  WhatsApp (if different)
                </label>
                <input
                  type="tel"
                  maxLength={LEAD_LIMITS.whatsappMax}
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  maxLength={LEAD_LIMITS.emailMax}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Website
                </label>
                <input
                  type="text"
                  maxLength={LEAD_LIMITS.websiteMax}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0B2545] mb-1">
                  Google Maps URL
                </label>
                <input
                  type="text"
                  maxLength={LEAD_LIMITS.googleMapsUrlMax}
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0B2545] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !clinicName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Adding...' : 'Save Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
