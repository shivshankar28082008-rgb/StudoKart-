# StudoKart Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Public profiles (`/users/{userId}`) never store email, phone, or student ID. PII lives exclusively under `/users/{userId}/private/{docId}` readable only by the owner or verified admin.
2. **Admin Role Integrity**: Admin privileges require either a verified Firebase Auth token matching the bootstrapped admin email (`shivshankarsuriyavlogs@gmail.com` with `email_verified == true`) or an existing `/admins/{uid}` marker document. Clients can never write to `/admins`.
3. **Listing Integrity**: Every product requires `sellerId == request.auth.uid`, valid enum values, positive bounded price, bounded strings, no raw base64 blobs, and server `request.time` timestamps.
4. **Purchase Request Lifecycle**: A buyer cannot send a purchase request for their own listing or an inactive listing. Status transitions are action-gated and locked once reaching a terminal state (`completed`, `rejected`, `cancelled`).
5. **Verified Reviews**: Reviews may only be created by the buyer of an existing `completed` purchase request and are immutable after creation (admin-deletable only).
6. **Master Gate Chat Security**: Messages inside `/conversations/{conversationId}/messages/{messageId}` require reading the parent conversation and confirming the caller is `buyerId` or `sellerId`.
7. **Scoped Queries**: Collection `list` rules evaluate `resource.data` against caller identity or `status == 'active'` and never delegate filtering solely to the client.
8. **ID Poisoning Guard**: Every single-document `get`, `create`, `update`, and `delete` checks `isValidId(id)` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Product**: `{ "sellerId": "victim_uid", "name": "Laptop", ... }` submitted by `attacker_uid` → `PERMISSION_DENIED`.
2. **Self-Assigned Admin**: Create `/admins/attacker_uid` with `{ "uid": "attacker_uid", "createdAt": "<SERVER_TIME>" }` → `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile**: Update `/users/alice` with `{ "name": "Alice", "isBlocked": false, "role": "admin" }` → `PERMISSION_DENIED`.
4. **Email Spoofing Admin Read**: Read `/users/bob/private/info` with `email: "shivshankarsuriyavlogs@gmail.com"` and `email_verified: false` → `PERMISSION_DENIED`.
5. **PII Cross-User Read**: Read `/users/bob/private/info` as verified `alice` → `PERMISSION_DENIED`.
6. **Resource Poisoning ID**: Create `/products/` + `"a".repeat(200)` with valid body → `PERMISSION_DENIED`.
7. **Client Timestamp Forgery**: Create `/products/p1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` → `PERMISSION_DENIED`.
8. **Terminal State Bypass**: Update `/purchaseRequests/r1` (currently `completed`) to `pending` as buyer → `PERMISSION_DENIED`.
9. **State Shortcutting on Request**: Create `/purchaseRequests/r2` with `status: "completed"` → `PERMISSION_DENIED`.
10. **Self-Buy Request**: Create `/purchaseRequests/r3` where `buyerId == product.sellerId` → `PERMISSION_DENIED`.
11. **Chat Intrusion**: Create `/conversations/c1/messages/m1` as `charlie` when conversation participants are `alice` and `bob` → `PERMISSION_DENIED`.
12. **Value Poisoning on Update**: Update `/products/p1` with `{ "price": "free", "updatedAt": "<SERVER_TIME>" }` → `PERMISSION_DENIED`.
