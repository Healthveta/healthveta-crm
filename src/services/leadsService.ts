import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, DEFAULT_OWNER_UID, handleFirestoreError, OperationType } from '../lib/firebase';
import { sanitizeLeadPayload } from '../lib/validation';
import { Lead, LeadFormValues, LeadNote, LeadStage, NoteType } from '../types/lead';

const LEADS_COLLECTION = 'leads';

function generateLeadId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '');
  }
  return `lead_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function subscribeToLeads(
  onData: (leads: Lead[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const leadsQuery = query(
    collection(db, LEADS_COLLECTION),
    where('ownerUid', '==', DEFAULT_OWNER_UID),
    limit(500),
  );

  return onSnapshot(
    leadsQuery,
    (snapshot) => {
      const items: Lead[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          clinicName: data.clinicName ?? '',
          doctorName: data.doctorName ?? '',
          specialty: data.specialty ?? 'Other',
          area: data.area ?? '',
          market: data.market ?? 'Mumbai / India',
          phone: data.phone ?? '',
          whatsapp: data.whatsapp ?? '',
          email: data.email ?? '',
          website: data.website ?? '',
          googleMapsUrl: data.googleMapsUrl ?? '',
          source: data.source ?? 'Clinic Walk-In',
          serviceInterest: Array.isArray(data.serviceInterest) ? data.serviceInterest : [],
          stage: data.stage ?? 'New Lead',
          dealValue: typeof data.dealValue === 'number' ? data.dealValue : 0,
          currency: data.currency === 'CAD' ? 'CAD' : 'INR',
          nextFollowUpDate: data.nextFollowUpDate ?? '',
          notes: Array.isArray(data.notes) ? data.notes : [],
          createdAt: (data.createdAt as Timestamp) ?? null,
          updatedAt: (data.updatedAt as Timestamp) ?? null,
          ownerUid: data.ownerUid ?? DEFAULT_OWNER_UID,
        };
      });

      items.sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });

      onData(items);
    },
    (error) => {
      if (onError) {
        try {
          handleFirestoreError(error, OperationType.LIST, LEADS_COLLECTION);
        } catch (wrapped) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      } else {
        handleFirestoreError(error, OperationType.LIST, LEADS_COLLECTION);
      }
    },
  );
}

export async function createLead(values: Partial<LeadFormValues>): Promise<string> {
  const id = generateLeadId();
  const clean = sanitizeLeadPayload(values);
  const ref = doc(db, LEADS_COLLECTION, id);

  try {
    await setDoc(ref, {
      ...clean,
      ownerUid: DEFAULT_OWNER_UID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${LEADS_COLLECTION}/${id}`);
  }
}

export async function updateLead(
  leadId: string,
  values: Partial<LeadFormValues>,
): Promise<void> {
  const clean = sanitizeLeadPayload(values);
  const ref = doc(db, LEADS_COLLECTION, leadId);

  try {
    await updateDoc(ref, {
      clinicName: clean.clinicName,
      doctorName: clean.doctorName,
      specialty: clean.specialty,
      area: clean.area,
      market: clean.market,
      phone: clean.phone,
      whatsapp: clean.whatsapp,
      email: clean.email,
      website: clean.website,
      googleMapsUrl: clean.googleMapsUrl,
      source: clean.source,
      serviceInterest: clean.serviceInterest,
      stage: clean.stage,
      dealValue: clean.dealValue,
      currency: clean.currency,
      nextFollowUpDate: clean.nextFollowUpDate,
      notes: clean.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${LEADS_COLLECTION}/${leadId}`);
  }
}

export async function updateLeadStage(leadId: string, stage: LeadStage): Promise<void> {
  const ref = doc(db, LEADS_COLLECTION, leadId);
  try {
    await updateDoc(ref, {
      stage,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${LEADS_COLLECTION}/${leadId}`);
  }
}

export async function updateLeadFollowUp(
  leadId: string,
  nextFollowUpDate: string,
  existingNotes?: LeadNote[],
  logMessage?: string,
  logType: NoteType = 'note',
): Promise<void> {
  const ref = doc(db, LEADS_COLLECTION, leadId);
  try {
    if (logMessage && existingNotes) {
      const newNote: LeadNote = {
        id: `n_${Date.now()}`,
        text: logMessage.trim().slice(0, 2000),
        createdAt: new Date().toISOString(),
        type: logType,
      };
      const updatedNotes = [newNote, ...existingNotes].slice(0, 50);
      await updateDoc(ref, {
        nextFollowUpDate,
        notes: updatedNotes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        nextFollowUpDate,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${LEADS_COLLECTION}/${leadId}`);
  }
}

export async function addLeadNote(
  leadId: string,
  existingNotes: LeadNote[],
  text: string,
  type: NoteType = 'call',
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;
  const newNote: LeadNote = {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text: trimmed.slice(0, 2000),
    createdAt: new Date().toISOString(),
    type,
  };
  const nextNotes = [newNote, ...existingNotes].slice(0, 50);
  const ref = doc(db, LEADS_COLLECTION, leadId);
  try {
    await updateDoc(ref, {
      notes: nextNotes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${LEADS_COLLECTION}/${leadId}`);
  }
}

export async function deleteLead(leadId: string): Promise<void> {
  const ref = doc(db, LEADS_COLLECTION, leadId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${LEADS_COLLECTION}/${leadId}`);
  }
}

export async function batchImportLeads(items: LeadFormValues[]): Promise<number> {
  if (items.length === 0) return 0;

  const chunkSize = 400;
  let importedCount = 0;

  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const batch = writeBatch(db);

    for (const item of chunk) {
      const id = generateLeadId();
      const clean = sanitizeLeadPayload(item);
      const ref = doc(db, LEADS_COLLECTION, id);
      batch.set(ref, {
        ...clean,
        ownerUid: DEFAULT_OWNER_UID,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      importedCount += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, LEADS_COLLECTION);
    }
  }

  return importedCount;
}
