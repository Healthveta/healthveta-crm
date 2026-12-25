import type { Timestamp } from 'firebase/firestore';

export const SPECIALTIES = [
  'Dentist',
  'Dermatologist',
  'Ophthalmology / LASIK',
  'Fertility / IVF',
  'Orthopedic',
  'Physiotherapy',
  'Hospital Group',
  'Multi-Specialty Clinic',
  'Other',
] as const;

export type Specialty = (typeof SPECIALTIES)[number];

export const MARKETS = [
  'Mumbai / India',
  'Toronto / Canada',
  'Other International',
] as const;

export type Market = (typeof MARKETS)[number];

export const SOURCES = [
  'Cold Call',
  'Clinic Walk-In',
  'Instagram DM',
  'LinkedIn',
  'Email',
  'Website Form',
  'Referral',
] as const;

export type LeadSource = (typeof SOURCES)[number];

export const SERVICE_INTERESTS = [
  'Personal Branding',
  '24/7 AI Receptionist',
  'Local SEO',
  'AI Video Avatars',
  'Website',
] as const;

export type ServiceInterest = (typeof SERVICE_INTERESTS)[number];

export const STAGES = [
  'New Lead',
  'Contacted',
  'Follow-Up Needed',
  'Demo Booked',
  'Proposal Sent',
  'Won',
  'Lost',
] as const;

export type LeadStage = (typeof STAGES)[number];

export const CURRENCIES = ['INR', 'CAD'] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export type NoteType = 'call' | 'visit' | 'whatsapp' | 'email' | 'note';

export interface LeadNote {
  id: string;
  text: string;
  createdAt: string;
  type: NoteType;
}

export interface Lead {
  id: string;
  clinicName: string;
  doctorName: string;
  specialty: Specialty;
  area: string;
  market: Market;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  googleMapsUrl: string;
  source: LeadSource;
  serviceInterest: ServiceInterest[];
  stage: LeadStage;
  dealValue: number;
  currency: CurrencyCode;
  nextFollowUpDate: string; // YYYY-MM-DD or ''
  notes: LeadNote[];
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  ownerUid: string;
}

export interface LeadFormValues {
  clinicName: string;
  doctorName: string;
  specialty: Specialty;
  area: string;
  market: Market;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  googleMapsUrl: string;
  source: LeadSource;
  serviceInterest: ServiceInterest[];
  stage: LeadStage;
  dealValue: number;
  currency: CurrencyCode;
  nextFollowUpDate: string;
  notes: LeadNote[];
}

/**
 * Synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const LEAD_LIMITS = {
  clinicNameMin: 1,
  clinicNameMax: 160,
  doctorNameMax: 120,
  areaMax: 120,
  phoneMax: 40,
  whatsappMax: 40,
  emailMax: 160,
  websiteMax: 300,
  googleMapsUrlMax: 500,
  dealValueMin: 0,
  dealValueMax: 100000000,
  nextFollowUpDatePattern: /^([0-9]{4}-[0-9]{2}-[0-9]{2})?$/,
  maxServiceInterests: 5,
  maxNotes: 50,
  noteTextMax: 2000,
  noteIdMax: 64,
  noteCreatedAtMax: 40,
} as const;
