# Security Specification — رحلة نحو الإتقان

## 1. Data Invariants
1. Every document in `/students/{studentId}` and `/leaderboard/{studentId}` must have a valid ASCII document ID matching `^[a-zA-Z0-9_\-]+$` (length <= 128).
2. Every write requires an authenticated user with a verified email (`request.auth != null && request.auth.token.email_verified == true`).
3. `ownerId` must match `request.auth.uid` on create and remain strictly immutable on update.
4. `createdAt` must equal `request.time` on create and remain strictly immutable on update; `updatedAt` must equal `request.time` on create and update.
5. No shadow/ghost fields are allowed on create (`hasAll` + `hasOnly`) or update (`affectedKeys().hasOnly(...)`).
6. `/students/{studentId}` is strictly isolated to `ownerId == request.auth.uid` or the verified admin email (`rttrfdgh@gmail.com`).
7. `/leaderboard/{studentId}` contains zero PII (no email, phone, notes, or raw answer maps) and requires `isPublic == true` on `list` queries so rules enforce visibility server-side.
8. Creating a `/leaderboard/{studentId}` entry requires `existsAfter(/databases/$(database)/documents/students/$(studentId))` to guarantee atomic sync with the parent student document.
9. All string fields enforce explicit min/max lengths matching `firebase-blueprint.json` verbatim.
10. Arrays (`mk`) are strictly bounded (`<= 20`) and maps (`ans`, `pr`, `po`, `kn`, `er`, `notes`) are strictly size-bounded.
11. Numeric stats (`visits`, `answeredCount`, `correctCount`, `masteryPct`, `completionPct`) enforce explicit range bounds.
12. Default catch-all denies all unspecified paths (`allow read, write: if false`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write**: Creating `/students/s_1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Admin Spoof**: Calling admin read/delete with `email: "rttrfdgh@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing**: Creating `/students/s_1` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"` -> `PERMISSION_DENIED`.
4. **Shadow/Ghost Field Injection**: Creating `/students/s_1` with extra key `"isAdmin": true` -> `PERMISSION_DENIED`.
5. **Owner Mutation**: Updating `/students/s_1` to change `ownerId` -> `PERMISSION_DENIED`.
6. **Timestamp Forgery**: Creating `/students/s_1` with client-provided `createdAt: "2020-01-01"` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Immutable Timestamp Alteration**: Updating `/students/s_1` to modify `createdAt` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/students/../../../bad$id` or a 200-char document ID -> `PERMISSION_DENIED`.
9. **Value Poisoning (String Overflow)**: Updating `school` with a 500-character string -> `PERMISSION_DENIED`.
10. **Unbounded Array Bomb**: Updating `mk` with 500 mock exam items -> `PERMISSION_DENIED`.
11. **Orphan Leaderboard Entry**: Creating `/leaderboard/s_orphan` without atomically creating `/students/s_orphan` -> `PERMISSION_DENIED`.
12. **Blanket Private Read / Query Scraping**: Listing `/students` as a non-admin without filtering `ownerId == request.auth.uid` -> `PERMISSION_DENIED`.
