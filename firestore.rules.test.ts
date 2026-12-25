import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp } from 'firebase/firestore';

/**
 * Security test suite verifying the "Dirty Dozen" adversarial payloads
 * against firestore.rules for HealthVeta CRM (/leads/{leadId}).
 */
export async function runSecurityAudit(testEnv: any) {
  const ownerCtx = testEnv.authenticatedContext('owner_uid_1', { email: 'healthveta@gmail.com', email_verified: true });
  const attackerCtx = testEnv.authenticatedContext('attacker_uid_2', { email: 'attacker@example.com', email_verified: true });
  const unverifiedCtx = testEnv.authenticatedContext('unverified_uid_3', { email: 'unverified@example.com', email_verified: false });
  const anonCtx = testEnv.unauthenticatedContext();

  const validLead = {
    clinicName: 'Bandra Dental Studio',
    doctorName: 'Dr. Mehta',
    specialty: 'Dentist',
    area: 'Bandra',
    market: 'Mumbai / India',
    phone: '+91 98200 12345',
    whatsapp: '+91 98200 12345',
    email: 'info@bandradental.in',
    website: 'https://bandradental.in',
    googleMapsUrl: 'https://maps.google.com/?q=Bandra+Dental',
    source: 'Clinic Walk-In',
    serviceInterest: ['Local SEO', '24/7 AI Receptionist'],
    stage: 'New Lead',
    dealValue: 45000,
    currency: 'INR',
    nextFollowUpDate: '2026-12-26',
    notes: [{ id: 'n1', text: 'Met receptionist, doctor available tomorrow 4pm.', createdAt: '2026-12-25T10:00:00Z', type: 'visit' }],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ownerUid: 'owner_uid_1',
  };

  // Baseline valid write succeeds
  await assertSucceeds(setDoc(doc(ownerCtx.firestore(), 'leads', 'lead_1'), validLead));

  // 1. Unauthenticated List
  await assertFails(getDocs(collection(anonCtx.firestore(), 'leads')));
  // 2. Unverified Email Create
  await assertFails(setDoc(doc(unverifiedCtx.firestore(), 'leads', 'lead_2'), { ...validLead, ownerUid: 'unverified_uid_3' }));
  // 3. Owner Spoofing on Create
  await assertFails(setDoc(doc(attackerCtx.firestore(), 'leads', 'lead_3'), { ...validLead, ownerUid: 'owner_uid_1' }));
  // 4. Cross-Owner Get
  await assertFails(getDoc(doc(attackerCtx.firestore(), 'leads', 'lead_1')));
  // 5. Cross-Owner List Without Filter
  await assertFails(getDocs(collection(attackerCtx.firestore(), 'leads')));
  // 6. Shadow / Ghost Field Injection
  await assertFails(setDoc(doc(ownerCtx.firestore(), 'leads', 'lead_4'), { ...validLead, isAdmin: true }));
  // 7. ID Poisoning
  await assertFails(setDoc(doc(ownerCtx.firestore(), 'leads', 'bad$id'), validLead));
  // 8. Ownership Hijack on Update
  await assertFails(updateDoc(doc(ownerCtx.firestore(), 'leads', 'lead_1'), { ownerUid: 'attacker_uid_2', updatedAt: serverTimestamp() }));
  // 9. Timestamp Forgery
  await assertFails(setDoc(doc(ownerCtx.firestore(), 'leads', 'lead_5'), { ...validLead, createdAt: new Date('2020-01-01') }));
  // 10. Enum / Service Tag Poisoning
  await assertFails(setDoc(doc(ownerCtx.firestore(), 'leads', 'lead_6'), { ...validLead, stage: 'HackedStage' }));
  await assertFails(setDoc(doc(ownerCtx.firestore(), 'leads', 'lead_7'), { ...validLead, serviceInterest: ['FreeCrypto'] }));
  // 11. Denial-of-Wallet String Bloat
  await assertFails(setDoc(doc(ownerCtx.firestore(), 'leads', 'lead_8'), { ...validLead, clinicName: 'A'.repeat(500) }));
  // 12. Cross-Owner Delete
  await assertFails(deleteDoc(doc(attackerCtx.firestore(), 'leads', 'lead_1')));

  // Scoped Owner List succeeds
  await assertSucceeds(getDocs(query(collection(ownerCtx.firestore(), 'leads'), where('ownerUid', '==', 'owner_uid_1'))));
}
