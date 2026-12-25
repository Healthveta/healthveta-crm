import {
  CURRENCIES,
  CurrencyCode,
  LEAD_LIMITS,
  Lead,
  LeadFormValues,
  LeadNote,
  LeadSource,
  LeadStage,
  MARKETS,
  Market,
  SERVICE_INTERESTS,
  SPECIALTIES,
  SOURCES,
  STAGES,
  ServiceInterest,
  Specialty,
} from '../types/lead';

// Approximate agency planning conversion: 1 CAD = 62 INR (adjustable via UI display preference)
export const DEFAULT_CAD_TO_INR = 62;

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const base = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
    ? new Date(`${isoDate}T00:00:00`)
    : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getFollowUpStatus(nextFollowUpDate: string): 'overdue' | 'today' | 'upcoming' | 'none' {
  if (!nextFollowUpDate) return 'none';
  const today = getTodayIsoDate();
  if (nextFollowUpDate < today) return 'overdue';
  if (nextFollowUpDate === today) return 'today';
  return 'upcoming';
}

export function getDaysOverdue(nextFollowUpDate: string): number {
  if (!nextFollowUpDate) return 0;
  const today = new Date(`${getTodayIsoDate()}T00:00:00`);
  const target = new Date(`${nextFollowUpDate}T00:00:00`);
  const diffMs = today.getTime() - target.getTime();
  return Math.max(0, Math.round(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTimestampLabel(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function convertAmount(amount: number, from: CurrencyCode, to: CurrencyCode, cadToInr = DEFAULT_CAD_TO_INR): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  if (from === to) return amount;
  if (from === 'CAD' && to === 'INR') return Math.round(amount * cadToInr);
  return Math.round(amount / cadToInr);
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(safe);
  }
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function buildTelHref(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return '';
  const clean = trimmed.replace(/[^\d+]/g, '');
  return clean ? `tel:${clean}` : '';
}

export function buildWhatsAppHref(whatsappOrPhone: string, clinicName?: string): string {
  const message = clinicName ? `Hi, reaching out regarding ${clinicName}` : '';
  return buildWhatsAppCustomHref(whatsappOrPhone, message);
}

export function buildWhatsAppCustomHref(whatsappOrPhone: string, message: string): string {
  const digits = normalizePhoneDigits(whatsappOrPhone);
  if (!digits) return '';
  // If 10-digit Indian local number without country code, prepend 91 when clearly 10 digits starting 6-9
  const finalDigits = digits.length === 10 && /^[6-9]/.test(digits) ? `91${digits}` : digits;
  const text = message.trim() ? `?text=${encodeURIComponent(message.trim())}` : '';
  return `https://wa.me/${finalDigits}${text}`;
}

export function normalizeWebsiteUrl(url: string): string {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return '';
  return trimmed
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
}

export function ensureHttpUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export interface DuplicateMatch {
  lead: Lead;
  reason: 'Phone' | 'WhatsApp' | 'Website';
}

export function findDuplicateLeads(
  leads: Lead[],
  candidate: { phone?: string; whatsapp?: string; website?: string },
  excludeLeadId?: string,
): DuplicateMatch[] {
  const candPhone = normalizePhoneDigits(candidate.phone || '');
  const candWa = normalizePhoneDigits(candidate.whatsapp || '');
  const candWeb = normalizeWebsiteUrl(candidate.website || '');

  const matches: DuplicateMatch[] = [];

  for (const existing of leads) {
    if (excludeLeadId && existing.id === excludeLeadId) continue;

    const exPhone = normalizePhoneDigits(existing.phone || '');
    const exWa = normalizePhoneDigits(existing.whatsapp || '');
    const exWeb = normalizeWebsiteUrl(existing.website || '');

    // Compare last 10 digits for phone matching if >= 7 digits
    const phoneMatch =
      (candPhone.length >= 7 && exPhone.length >= 7 && candPhone.slice(-10) === exPhone.slice(-10)) ||
      (candPhone.length >= 7 && exWa.length >= 7 && candPhone.slice(-10) === exWa.slice(-10));

    const waMatch =
      (candWa.length >= 7 && exWa.length >= 7 && candWa.slice(-10) === exWa.slice(-10)) ||
      (candWa.length >= 7 && exPhone.length >= 7 && candWa.slice(-10) === exPhone.slice(-10));

    const webMatch = Boolean(candWeb && exWeb && candWeb === exWeb);

    if (phoneMatch) {
      matches.push({ lead: existing, reason: 'Phone' });
    } else if (waMatch) {
      matches.push({ lead: existing, reason: 'WhatsApp' });
    } else if (webMatch) {
      matches.push({ lead: existing, reason: 'Website' });
    }
  }

  return matches;
}

function clampString(val: unknown, max: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, max);
}

export function sanitizeLeadPayload(input: Partial<LeadFormValues>): LeadFormValues {
  const clinicName = clampString(input.clinicName, LEAD_LIMITS.clinicNameMax) || 'Unnamed Clinic';
  const doctorName = clampString(input.doctorName, LEAD_LIMITS.doctorNameMax);
  const specialty: Specialty = SPECIALTIES.includes(input.specialty as Specialty)
    ? (input.specialty as Specialty)
    : 'Other';
  const area = clampString(input.area, LEAD_LIMITS.areaMax);
  const market: Market = MARKETS.includes(input.market as Market)
    ? (input.market as Market)
    : 'Mumbai / India';
  const phone = clampString(input.phone, LEAD_LIMITS.phoneMax);
  const whatsapp = clampString(input.whatsapp, LEAD_LIMITS.whatsappMax);
  const email = clampString(input.email, LEAD_LIMITS.emailMax);
  const website = clampString(input.website, LEAD_LIMITS.websiteMax);
  const googleMapsUrl = clampString(input.googleMapsUrl, LEAD_LIMITS.googleMapsUrlMax);
  const source: LeadSource = SOURCES.includes(input.source as LeadSource)
    ? (input.source as LeadSource)
    : 'Clinic Walk-In';
  const serviceInterest: ServiceInterest[] = Array.isArray(input.serviceInterest)
    ? Array.from(
        new Set(
          input.serviceInterest.filter((tag): tag is ServiceInterest =>
            SERVICE_INTERESTS.includes(tag as ServiceInterest),
          ),
        ),
      ).slice(0, LEAD_LIMITS.maxServiceInterests)
    : [];
  const stage: LeadStage = STAGES.includes(input.stage as LeadStage)
    ? (input.stage as LeadStage)
    : 'New Lead';
  const rawDeal = Number(input.dealValue);
  const dealValue = Number.isFinite(rawDeal)
    ? Math.min(LEAD_LIMITS.dealValueMax, Math.max(LEAD_LIMITS.dealValueMin, Math.round(rawDeal)))
    : 0;
  const currency: CurrencyCode = CURRENCIES.includes(input.currency as CurrencyCode)
    ? (input.currency as CurrencyCode)
    : market === 'Toronto / Canada'
      ? 'CAD'
      : 'INR';

  const rawDate = clampString(input.nextFollowUpDate, 10);
  const nextFollowUpDate = LEAD_LIMITS.nextFollowUpDatePattern.test(rawDate) ? rawDate : '';

  const notes: LeadNote[] = Array.isArray(input.notes)
    ? input.notes
        .filter((n) => n && typeof n.text === 'string' && n.text.trim().length > 0)
        .slice(0, LEAD_LIMITS.maxNotes)
        .map((n) => ({
          id: clampString(n.id, LEAD_LIMITS.noteIdMax) || `note_${Date.now()}`,
          text: clampString(n.text, LEAD_LIMITS.noteTextMax),
          createdAt: clampString(n.createdAt, LEAD_LIMITS.noteCreatedAtMax) || new Date().toISOString(),
          type: ['call', 'visit', 'whatsapp', 'email', 'note'].includes(n.type) ? n.type : 'note',
        }))
    : [];

  return {
    clinicName,
    doctorName,
    specialty,
    area,
    market,
    phone,
    whatsapp,
    email,
    website,
    googleMapsUrl,
    source,
    serviceInterest,
    stage,
    dealValue,
    currency,
    nextFollowUpDate,
    notes,
  };
}
