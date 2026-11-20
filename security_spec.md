# Security Specification: Smart Anganwadi Food Distribution and Monitoring System

## 1. Data Invariants
1. **Centre Isolation**: An Anganwadi Teacher can only create or update stock entries, distribution logs, and inventory for their assigned `centreId`.
2. **Read-Only Parents**: Parents have read access to centre details, stock entries, distribution records, and current inventory, but are strictly forbidden from creating, updating, or deleting any stock or distribution data.
3. **Officer Jurisdiction**: Government Officers have read-only inspection access across centres for monitoring, anomaly checking, and reports, but cannot alter stock or distribution logs.
4. **Admin Governance**: Only administrators can create/modify Anganwadi centres, assign teachers, or manage system-wide settings.
5. **Non-Negative Stock Guard**: Distribution records cannot deduct more quantity than available in current stock.
6. **Audit Immutability**: Audit logs are append-only; update and deletion of audit logs are forbidden for all roles.
7. **Identity Integrity**: Any created record must bind `teacherId` or `userId` strictly to `request.auth.uid`.

## 2. The "Dirty Dozen" Threat Payloads (Must return PERMISSION_DENIED)
1. **Parent Stock Injection**: A user with `role: parent` attempts to call `setDoc(/stockEntries/hacked1, { foodItem: "Wheat", quantity: 500 })`.
2. **Cross-Centre Teacher Tampering**: A teacher assigned to `centre_A` attempts to record distribution at `centre_B`.
3. **Ghost Role Escalation**: A newly registering user sends `{ role: "admin" }` in `users/{uid}` without superadmin authority.
4. **Audit Log Erasure**: An attacker or rogue teacher attempts `deleteDoc(/auditLogs/log_123)` to cover up missing grain.
5. **Negative Distribution Injection**: Submitting a distribution with `quantityDistributed: -100` to artificially inflate stock.
6. **Anonymous Read/Write**: Unauthenticated request attempting to scrape or write centre records.
7. **Identity Spoofing**: An authenticated user writes `teacherId: "victim_teacher_uid"` while their `request.auth.uid` is different.
8. **Shadow Field Injection**: Writing hidden administrative flags `{ isAdmin: true, bypassStock: true }` inside a stock entry.
9. **Centre Deletion by Teacher**: A teacher attempting to delete an Anganwadi centre document.
10. **Historical Distribution Overwrite**: A user trying to rewrite past month's distribution quantities without audit log.
11. **Inventory Direct Zeroing**: A non-authorized user attempting to force `currentStock: 0` directly on `/inventory/{id}`.
12. **Oversized Junk Payload Denial of Wallet**: Injecting 2MB payload into `remarks` or string fields.

## 3. Firestore Rules Architecture
- Use `rules_version = '2';`
- Default-deny catch-all: `match /{document=**} { allow read, write: if false; }`
- Global helper functions: `isSignedIn()`, `isValidId()`, `isAdmin()`, `isTeacherForCentre()`, `isOfficer()`.
- Whitelist and schema length validation for each collection.
