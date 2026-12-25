import { useEffect, useState } from 'react';
import { X, Printer, Plus, Trash2, FileText } from 'lucide-react';
import { CURRENCIES, type CurrencyCode, type Lead, type ServiceInterest } from '../types/lead';
import { formatCurrency, formatShortDate, getTodayIsoDate } from '../lib/validation';

interface ProposalModalProps {
  lead: Lead | null;
  onClose: () => void;
}

interface ProposalLineItem {
  id: string;
  title: string;
  deliverable: string;
  price: number;
}

const SERVICE_DEFAULT_DESCRIPTIONS: Record<ServiceInterest, string> = {
  '24/7 AI Receptionist':
    'Instant AI call & WhatsApp triage, appointment booking, and after-hours patient capture',
  'Local SEO':
    'Google Business Profile optimization, local map pack ranking, and patient review velocity',
  'Personal Branding':
    'Doctor authority positioning, clinical content calendar, and patient trust reels',
  'AI Video Avatars':
    'Multilingual doctor-clone educational videos for clinic social channels and waiting rooms',
  Website:
    'High-converting clinical landing experience with online booking and mobile speed tuning',
};

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Discovery Call',
    detail: 'Audit current patient inquiry flow, missed calls, and clinic growth targets.',
  },
  {
    step: '02',
    title: 'Strategy & Setup',
    detail: 'Configure custom clinic workflows, brand voice, local SEO, and booking integrations.',
  },
  {
    step: '03',
    title: 'Launch',
    detail: 'Go live with monitored patient routing, creative assets, and tracking dashboards.',
  },
  {
    step: '04',
    title: 'Ongoing Growth',
    detail: 'Weekly conversion tuning, reporting, and continuous ROI optimization.',
  },
];

function buildInitialLineItems(lead: Lead): ProposalLineItem[] {
  const services =
    lead.serviceInterest.length > 0 ? lead.serviceInterest : (['24/7 AI Receptionist', 'Local SEO'] as ServiceInterest[]);

  const baseTotal = lead.dealValue > 0 ? lead.dealValue : lead.currency === 'CAD' ? 1500 : 45000;
  const perItem = Math.floor(baseTotal / services.length);
  const remainder = baseTotal - perItem * services.length;

  return services.map((srv, idx) => ({
    id: `item_${idx}_${Date.now()}`,
    title: srv,
    deliverable: SERVICE_DEFAULT_DESCRIPTIONS[srv] || 'Dedicated healthcare growth execution',
    price: idx === 0 ? perItem + remainder : perItem,
  }));
}

export function ProposalModal({ lead, onClose }: ProposalModalProps) {
  const [clinicName, setClinicName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [area, setArea] = useState('');
  const [market, setMarket] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [billingLabel, setBillingLabel] = useState('Monthly Retainer');
  const [lineItems, setLineItems] = useState<ProposalLineItem[]>([]);
  const [summaryNote, setSummaryNote] = useState('');

  useEffect(() => {
    if (!lead) return;
    setClinicName(lead.clinicName);
    setDoctorName(lead.doctorName);
    setSpecialty(lead.specialty);
    setArea(lead.area);
    setMarket(lead.market);
    setCurrency(lead.currency);
    setBillingLabel('Monthly Retainer');
    setLineItems(buildInitialLineItems(lead));
    setSummaryNote(
      `Prepared exclusively for ${lead.doctorName ? `${lead.doctorName} & ` : ''}${lead.clinicName} to capture missed patient inquiries, elevate local visibility, and automate clinic bookings.`,
    );
  }, [lead]);

  if (!lead) return null;

  const totalValue = lineItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const proposalDate = formatShortDate(getTodayIsoDate());

  const updateLine = (id: string, patch: Partial<ProposalLineItem>) => {
    setLineItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const addLine = () => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `item_new_${Date.now()}`,
        title: 'Custom Clinical Deliverable',
        deliverable: 'Tailored campaign setup and monthly optimization',
        price: 0,
      },
    ]);
  };

  const removeLine = (id: string) => {
    setLineItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#0B2545]/60 backdrop-blur-[1px] p-4 md:p-8 print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
      <div className="w-full max-w-[820px] space-y-4 print:max-w-none print:space-y-0">
        {/* Top Control Bar (hidden in PDF print) */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg print:hidden">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#1D6FD6]" />
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B2545]">
                Proposal Preview & Editor
              </h2>
              <p className="text-xs text-[#475569]">
                Edit deliverables or pricing directly below, then download as an A4 PDF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Proposal currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="px-2.5 py-2 text-xs font-semibold border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] text-[#0B2545]"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'INR' ? 'INR (₹)' : 'CAD ($)'}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D6FD6] hover:bg-[#1557B0] rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Download / Print PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close proposal preview"
              className="p-2 rounded-lg text-[#475569] hover:text-[#0B2545] hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Branded Proposal Sheet */}
        <article
          id="proposal-document"
          className="bg-white border border-[#E2E8F0] rounded-xl shadow-xl overflow-hidden print:border-0 print:rounded-none print:shadow-none"
        >
          {/* Navy Header Banner */}
          <header className="bg-[#0B2545] text-white px-8 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-7 h-7 rounded-md bg-[#1D6FD6] flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                  </svg>
                </div>
                <span className="font-display text-lg font-bold tracking-tight">
                  HealthVeta
                </span>
              </div>
              <p className="text-xs text-blue-100">
                Healthcare Growth & AI Patient Acquisition Partner
              </p>
            </div>

            <div className="sm:text-right text-xs text-slate-200 space-y-0.5 font-mono-num">
              <p className="font-semibold text-white">Growth Partnership Proposal</p>
              <p>Date: {proposalDate}</p>
              <p>+91 81044 68397 · healthveta.online</p>
            </div>
          </header>

          <div className="p-8 space-y-7">
            {/* Prepared For Block */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 pb-6 border-b border-[#E2E8F0]">
              <div className="sm:col-span-2 space-y-2">
                <p className="text-[11px] font-semibold text-[#1D6FD6]">Prepared For</p>
                <input
                  type="text"
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  aria-label="Clinic Name"
                  className="w-full font-display text-xl font-bold text-[#0B2545] bg-transparent border border-transparent hover:border-[#E2E8F0] focus:border-[#1D6FD6] rounded px-1 -mx-1 py-0.5 focus:outline-none print:border-0"
                />
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569]">
                  {doctorName && <span className="font-semibold text-[#0F172A]">{doctorName}</span>}
                  {doctorName && <span aria-hidden="true">·</span>}
                  <span>{specialty}</span>
                  {area && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{area}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{market}</span>
                </div>
                <textarea
                  rows={2}
                  value={summaryNote}
                  onChange={(e) => setSummaryNote(e.target.value)}
                  aria-label="Proposal executive summary"
                  className="w-full text-xs text-[#475569] leading-relaxed bg-transparent border border-transparent hover:border-[#E2E8F0] focus:border-[#1D6FD6] rounded px-1 -mx-1 py-1 focus:outline-none resize-none print:border-0"
                />
              </div>

              <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-[#1D6FD6]">Proposed Investment</p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-[#0B2545]">
                    {formatCurrency(totalValue, currency)}
                  </p>
                </div>
                <input
                  type="text"
                  value={billingLabel}
                  onChange={(e) => setBillingLabel(e.target.value)}
                  aria-label="Billing cadence"
                  className="mt-2 text-xs font-medium text-[#1D6FD6] bg-transparent border-b border-transparent hover:border-[#3B82F6] focus:border-[#1D6FD6] focus:outline-none print:border-0"
                />
              </div>
            </section>

            {/* Selected Scope & Editable Pricing / Deliverables */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#0B2545]">
                    Scope of Services & Investment Breakdown
                  </h3>
                  <p className="text-xs text-[#475569]">
                    Tailored deliverables aligned with your clinic&apos;s growth priorities
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addLine}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#1D6FD6] bg-[#EFF6FF] border border-[#DBEAFE] rounded-lg hover:bg-blue-100 cursor-pointer print:hidden"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Line
                </button>
              </div>

              <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#475569]">
                      <th className="py-2.5 px-4">Service & Deliverable</th>
                      <th className="py-2.5 px-4 text-right w-36">Investment</th>
                      <th className="py-2.5 px-2 w-10 print:hidden" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {lineItems.map((item) => (
                      <tr key={item.id} className="align-top">
                        <td className="py-3 px-4 space-y-1">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => updateLine(item.id, { title: e.target.value })}
                            aria-label="Service title"
                            className="w-full text-sm font-semibold text-[#0B2545] bg-transparent border border-transparent hover:border-[#E2E8F0] focus:border-[#1D6FD6] rounded px-1 -mx-1 focus:outline-none print:border-0"
                          />
                          <input
                            type="text"
                            value={item.deliverable}
                            onChange={(e) => updateLine(item.id, { deliverable: e.target.value })}
                            aria-label="Deliverable description"
                            className="w-full text-xs text-[#475569] bg-transparent border border-transparent hover:border-[#E2E8F0] focus:border-[#1D6FD6] rounded px-1 -mx-1 focus:outline-none print:border-0"
                          />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <input
                            type="number"
                            min={0}
                            value={item.price}
                            onChange={(e) =>
                              updateLine(item.id, { price: Number(e.target.value) || 0 })
                            }
                            aria-label="Line item price"
                            className="w-28 text-right font-mono-num text-sm font-semibold text-[#0B2545] bg-transparent border border-[#E2E8F0] focus:border-[#1D6FD6] rounded px-2 py-1 focus:outline-none print:border-0 print:px-0"
                          />
                        </td>
                        <td className="py-3 px-2 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => removeLine(item.id)}
                            disabled={lineItems.length <= 1}
                            title="Remove line item"
                            className="p-1.5 rounded text-[#475569] hover:text-[#DC2626] disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#F8FAFC] border-t border-[#E2E8F0]">
                      <td className="py-3 px-4 text-xs font-bold text-[#0B2545]">
                        Total Investment ({billingLabel})
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-base font-bold text-[#1D6FD6]">
                        {formatCurrency(totalValue, currency)}
                      </td>
                      <td className="print:hidden" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            {/* 4-Step Delivery Workflow */}
            <section className="space-y-3" style={{ breakInside: 'avoid' }}>
              <h3 className="font-display text-sm font-bold text-[#0B2545]">
                HealthVeta 4-Step Implementation Workflow
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-3">
                {WORKFLOW_STEPS.map((wf) => (
                  <div
                    key={wf.step}
                    className="p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]"
                  >
                    <p className="font-mono-num text-xs font-bold text-[#1D6FD6] mb-1">
                      {wf.step}. {wf.title}
                    </p>
                    <p className="text-[11px] text-[#475569] leading-relaxed">{wf.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Branded Contact Footer */}
            <footer className="pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#475569]">
              <p className="font-semibold text-[#0B2545]">
                Ready to get started? Reply to confirm onboarding dates.
              </p>
              <p className="font-mono-num text-[#0B2545]">
                +91 81044 68397 | healthveta.online | info@healthveta.online
              </p>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );
}
