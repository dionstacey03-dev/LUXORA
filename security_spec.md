# LUXORA Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Menu Integrity**: Only authenticated verified administrators (`isAdmin()`) may create, update, or delete `/menuItems/{itemId}`, `/promotions/{promoId}`, and `/staff/{staffId}`.
2. **PII Isolation**: `/users/{userId}`, `/orders/{orderId}`, and `/reservations/{reservationId}` contain personal guest details and are readable only by the owning authenticated user (`resource.data.userId == request.auth.uid`) or verified admins/staff.
3. **Order Lifecycle**: Guests can only create orders with `status == 'received'` and `userId == request.auth.uid`. Guests cannot advance order preparation states (`confirmed`, `preparing`, `plating`, `delivering`, `ready`, `served`) or alter computed totals after creation.
4. **Reservation Integrity**: Guests can only create reservations with `status == 'pending'` and `userId == request.auth.uid`. Only admins/staff may confirm, seat, or complete reservations; guests may only cancel their own pending/confirmed reservation.
5. **No Self-Assigned Admin Roles**: Users cannot write to `/admins/{uid}` unless they are already an admin or match the verified bootstrapped admin email.
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on write must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Order Creation**: `create /orders/o1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Order Creation**: `create /orders/o1` with `email_verified == false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Order**: `create /orders/o1` with `userId: 'other-uid'` -> `PERMISSION_DENIED`.
4. **Status Shortcutting on Order Create**: `create /orders/o1` with `status: 'served'` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on User Profile**: `create /users/u1` with `{ ..., isAdmin: true }` -> `PERMISSION_DENIED`.
6. **Non-Admin Menu Price Tampering**: `update /menuItems/m1` by standard user `{ priceLkr: 1 }` -> `PERMISSION_DENIED`.
7. **Cross-User Order List Scraping**: `list /orders` without `userId == auth.uid` filter by non-admin -> `PERMISSION_DENIED`.
8. **Cross-User Reservation Get**: `get /reservations/r1` owned by another user -> `PERMISSION_DENIED`.
9. **Oversized Array Denial-of-Wallet**: `update /users/u1` with 200 `favoriteDishIds` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: `create /orders/invalid$id*with#chars` -> `PERMISSION_DENIED`.
11. **Backdated Timestamp Spoofing**: `create /reservations/r1` with `createdAt` in the past -> `PERMISSION_DENIED`.
12. **Self-Promotion to Admin**: `create /admins/u1` by non-bootstrapped user -> `PERMISSION_DENIED`.
