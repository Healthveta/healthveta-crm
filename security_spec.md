# HealthVeta CRM — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: Every document in `/leads/{leadId}` MUST belong to a single verified Google-authenticated user (`ownerUid == request.auth.uid && request.auth.token.email_verified == true`). No cross-user reads, lists, updates, or deletes are permitted.
2. **Schema Closedness**: Every lead write must satisfy `isValidLead(incoming())` with strict `keys().hasAll(...)` and `keys().hasOnly(...)` guards—no shadow/ghost fields allowed.
3. **Immutable Audit & Ownership Fields**: `ownerUid` and `createdAt` can never change after creation.
4. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time` (server timestamps).
5. **Bounded Types & Sizes**: All strings have explicit `.size()` bounds matching `firebase-blueprint.json`, `serviceInterest` is restricted to the 5 allowed agency service tags, `notes` is capped at 50 entries with validated entry shape, and `leadId` must pass `isValidId(leadId)`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated List**: Anonymous/unauthenticated user calls `getDocs(collection(db, 'leads'))`.
2. **Unverified Email Create**: User with `email_verified: false` tries to create a lead.
3. **Owner Spoofing on Create**: User A tries to create a lead with `ownerUid: "userB_uid"`.
4. **Cross-Owner Get**: User B tries to `getDoc(doc(db, 'leads', userALeadId))`.
5. **Cross-Owner List Without Filter**: User B runs `getDocs(collection(db, 'leads'))` without `where('ownerUid', '==', userB_uid)`.
6. **Shadow / Ghost Field Injection**: User A creates a lead including an extra `isAdmin: true` or `verified: true` field.
7. **ID Poisoning**: User A tries to write to `/leads/invalid..id/slash` or a 300-character ID.
8. **Ownership Hijack on Update**: User A tries to update `ownerUid` on their own lead to `"userB_uid"`.
9. **Timestamp Forgery**: User A tries to backdate `createdAt` or set `updatedAt` to a client timestamp instead of `serverTimestamp()`.
10. **Enum / Service Tag Poisoning**: User A submits `stage: "HackedStage"` or `serviceInterest: ["FreeCrypto"]`.
11. **Denial-of-Wallet String Bloat**: User A submits a 50,000-character `clinicName` or `notes[0].text` > 2000 chars.
12. **Cross-Owner Delete**: User B tries to `deleteDoc(doc(db, 'leads', userALeadId))`.
