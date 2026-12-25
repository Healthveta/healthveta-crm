import {
  CurrencyCode,
  Lead,
  LeadFormValues,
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
import { sanitizeLeadPayload } from './validation';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportLeadsToCsv(leads: Lead[]): string {
  const headers = [
    'Clinic Name',
    'Doctor Name',
    'Specialty',
    'Area',
    'Market',
    'Phone',
    'WhatsApp',
    'Email',
    'Website',
    'Google Maps URL',
    'Source',
    'Service Interest',
    'Stage',
    'Deal Value',
    'Currency',
    'Next Follow-Up Date',
    'Latest Note',
  ];

  const rows = leads.map((lead) => [
    lead.clinicName,
    lead.doctorName,
    lead.specialty,
    lead.area,
    lead.market,
    lead.phone,
    lead.whatsapp,
    lead.email,
    lead.website,
    lead.googleMapsUrl,
    lead.source,
    lead.serviceInterest.join('; '),
    lead.stage,
    lead.dealValue,
    lead.currency,
    lead.nextFollowUpDate,
    lead.notes[0]?.text ?? '',
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');
}

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const cleanText = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  row.push(field.trim());
  if (row.some((c) => c.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function matchEnum<T extends string>(raw: string, options: readonly T[], fallback: T): T {
  const lower = raw.trim().toLowerCase();
  if (!lower) return fallback;
  const exact = options.find((opt) => opt.toLowerCase() === lower);
  if (exact) return exact;
  const partial = options.find(
    (opt) => opt.toLowerCase().includes(lower) || lower.includes(opt.toLowerCase()),
  );
  return partial ?? fallback;
}

function inferSpecialty(raw: string): Specialty {
  const lower = raw.trim().toLowerCase();
  if (!lower) return 'Other';
  if (lower.includes('dent')) return 'Dentist';
  if (lower.includes('derm') || lower.includes('skin') || lower.includes('hair')) return 'Dermatologist';
  if (lower.includes('eye') || lower.includes('ophthalm') || lower.includes('lasik')) return 'Ophthalmology / LASIK';
  if (lower.includes('ivf') || lower.includes('fertil')) return 'Fertility / IVF';
  if (lower.includes('ortho')) return 'Orthopedic';
  if (lower.includes('physio')) return 'Physiotherapy';
  if (lower.includes('hospital')) return 'Hospital Group';
  if (lower.includes('multi') || lower.includes('polyclinic')) return 'Multi-Specialty Clinic';
  return matchEnum(raw, SPECIALTIES, 'Other');
}

function inferMarket(rawMarket: string, area: string, phone: string): Market {
  const combined = `${rawMarket} ${area}`.toLowerCase();
  if (combined.includes('toronto') || combined.includes('canada') || combined.includes('ontario')) {
    return 'Toronto / Canada';
  }
  if (
    combined.includes('mumbai') ||
    combined.includes('bandra') ||
    combined.includes('colaba') ||
    combined.includes('panvel') ||
    combined.includes('kharghar') ||
    combined.includes('india') ||
    phone.trim().startsWith('+91')
  ) {
    return 'Mumbai / India';
  }
  return matchEnum(rawMarket, MARKETS, 'Mumbai / India');
}

export function mapCsvToLeadForms(csvText: string): LeadFormValues[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headerMap = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const col = (...candidates: string[]): number => {
    for (const c of candidates) {
      const idx = headerMap.findIndex((h) => h === c || h.includes(c));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const iClinic = col('clinicname', 'businessname', 'title', 'name', 'clinic');
  const iDoctor = col('doctorname', 'doctor', 'owner', 'contactname');
  const iSpecialty = col('specialty', 'category', 'type', 'niche');
  const iArea = col('area', 'neighborhood', 'locality', 'city', 'address');
  const iMarket = col('market', 'region', 'country');
  const iPhone = col('phone', 'phonenumber', 'mobile', 'tel');
  const iWhatsapp = col('whatsapp', 'wa');
  const iEmail = col('email', 'mail');
  const iWebsite = col('website', 'site', 'domain', 'web');
  const iMaps = col('googlemapsurl', 'mapsurl', 'maplink', 'googlemaps', 'placeurl', 'url');
  const iSource = col('source', 'channel');
  const iServices = col('serviceinterest', 'services', 'interest', 'tags');
  const iStage = col('stage', 'status');
  const iDeal = col('dealvalue', 'value', 'retainer', 'amount');
  const iCurrency = col('currency', 'curr');
  const iFollowUp = col('nextfollowupdate', 'followup', 'followupdate');
  const iNote = col('latestnote', 'note', 'notes', 'comments');

  const results: LeadFormValues[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    const get = (idx: number) => (idx >= 0 && idx < cells.length ? cells[idx] : '');

    const clinicName = get(iClinic);
    if (!clinicName) continue;

    const area = get(iArea);
    const phone = get(iPhone);
    const whatsapp = get(iWhatsapp) || phone;
    const market = inferMarket(get(iMarket), area, phone);
    const rawCurrency = get(iCurrency).toUpperCase();
    const currency: CurrencyCode =
      rawCurrency === 'CAD' || rawCurrency === 'INR'
        ? (rawCurrency as CurrencyCode)
        : market === 'Toronto / Canada'
          ? 'CAD'
          : 'INR';

    const rawServices = get(iServices)
      .split(/[;|,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const serviceInterest: ServiceInterest[] = rawServices
      .map((s) => matchEnum(s, SERVICE_INTERESTS, null as unknown as ServiceInterest))
      .filter(Boolean);

    const noteText = get(iNote);
    const notes = noteText
      ? [
          {
            id: `imp_${Date.now()}_${r}`,
            text: noteText,
            createdAt: new Date().toISOString(),
            type: 'note' as const,
          },
        ]
      : [];

    const rawDate = get(iFollowUp);
    const nextFollowUpDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';

    const dealRaw = Number(get(iDeal).replace(/[^0-9.]/g, ''));

    results.push(
      sanitizeLeadPayload({
        clinicName,
        doctorName: get(iDoctor),
        specialty: inferSpecialty(get(iSpecialty)),
        area,
        market,
        phone,
        whatsapp,
        email: get(iEmail),
        website: get(iWebsite),
        googleMapsUrl: get(iMaps),
        source: matchEnum(get(iSource), SOURCES, 'Cold Call' as LeadSource),
        serviceInterest,
        stage: matchEnum(get(iStage), STAGES, 'New Lead' as LeadStage),
        dealValue: Number.isFinite(dealRaw) ? dealRaw : 0,
        currency,
        nextFollowUpDate,
        notes,
      }),
    );
  }

  return results;
}
