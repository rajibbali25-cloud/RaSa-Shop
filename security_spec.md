# Security Specification: RaSa Shop E-Commerce Platform

## 1. Data Invariants & Access Control Matrix
1. **Default-Deny Safety Net**: Unmatched paths (`/{document=**}`) deny all reads and writes.
2. **Valid Document IDs**: All single-document operations (`get`, `create`, `update`, `delete`) validate document IDs with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `1..128` characters).
3. **Trusted Admin Authorization (`isAdmin()`)**: Admin privilege is granted ONLY when `request.auth != null` AND one of:
   - Custom claim `request.auth.token.admin == true`, OR
   - `isVerifiedUser()` AND exact bootstrapped administrator UID (`vR7qUXU42pQZh1j4AJuaHUOzByr2`) matching `rajibbali25@gmail.com`, OR
   - `isVerifiedUser() && exists(/databases/$(database)/documents/admins/$(request.auth.uid))` (`/admins` denies all client writes).
   - Customer profiles in `/users/{userId}` never store `role` or `isAdmin`.
4. **Customer Profile Isolation (`/users/{userId}`)**:
   - `get`, `create`, `update`: Owner (`request.auth.uid == userId`) or `isAdmin()` (`get` only).
   - `list` & `delete`: Strictly `isAdmin()`.
   - `emailVerified` cannot be forged (must match `request.auth.token.email_verified`).
5. **Shopping Cart & Wishlist (`/carts/{userId}`, `/wishlists/{userId}`)**:
   - Strictly private to owner (`get`, `create`, `update`, `delete` when `request.auth.uid == userId`; `list` denied).
6. **Public Catalog & Settings (`/products`, `/categories`, `/topCategoryProducts`, `/coupons`, `/settings`)**:
   - Public `get` and `list` allowed for storefront browsing.
   - All mutations strictly restricted to `isAdmin()`, except verified buyers atomically decrementing `stock`, `inStock`, `sizeVariants`, `colors`, `soldCount`, and `updatedAt` on `/products/{productId}` during checkout (`isVerifiedUser() && isValidStockOrderDecrement(...)`, `incoming().stock >= 0 && incoming().stock < existing().stock`, `incoming().inStock == (incoming().stock > 0)`).
   - Category updates allow `sortOrder` alongside editable catalog metadata.
7. **Orders & Checkout Integrity (`/orders/{orderId}`)**:
   - `get` & `list`: Restricted to `isAdmin()` OR the authenticated owner (`resource.data.userId == request.auth.uid`).
   - `create`: `isVerifiedUser() || isAdmin()`, `userId == request.auth.uid`, `status == 'Pending'`, `paymentStatus in ['Due on Delivery', 'Pending Verification']`, `subtotal > 0`, `totalAmount == subtotal - discount + deliveryCharge` (±0.01 rounding tolerance), atomic stock decrement on `items[0].productId` via `get()`/`getAfter()`, and server timestamps (`request.time`).
   - `update`: Admins may update `status`, `paymentStatus`, `courierDetails`, and `updatedAt`. Verified owners may only transition `Pending`/`Confirmed`/`Processing` orders to `Cancelled` within 3 hours of creation (immutable totals, items, `userId`, and `createdAt`).
   - `delete`: Strictly `isAdmin()`.
8. **Customer Reviews (`/reviews/{reviewId}`)**:
   - Public `get` and `list`.
   - Verified `create` requires `userId == request.auth.uid`, `rating` in `[1..5]`, `helpfulCount == 0`, and `request.time`.
   - Verified owners may edit their own review content/photos or delete their review; other verified users may only increment `helpfulCount` by `1`. Admins retain moderation overrides.
9. **Notifications & Support Chats (`/notifications/{notificationId}`, `/chats/{chatId}`)**:
   - `get` & `list`: Owner (`userId` / `customerId` == `request.auth.uid`) or `isAdmin()`.
   - Owners can only mark notifications as `read`, and cannot alter `customerId`, `ordersCount`, or `totalSpent` on chat threads.
   - `delete`: Admins for chats; owner or admin for notifications.
10. **Admin-Only Private Financial & Internal Records (`/orderInternalNotes`, `/productCosts`, `/businessExpenses`)**:
    - Completely hidden (`get`, `list`, `create`, `update`, `delete` strictly `isAdmin()`).
    - Requires `updatedByUid == request.auth.uid`, `updatedByEmail == request.auth.token.email`, bounded amounts/lengths, and server timestamps.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/users/{uid}`, `/orders/{orderId}`, `/productCosts`, or `/businessExpenses`**: `request.auth == null` -> denied.
2. **Self-promotion via `/users/{uid}`**: Customer sends `{ uid, name, role: 'admin' }` -> denied by `keys().hasOnly(...)`.
3. **Self-promotion via `/admins/{uid}`**: Customer attempts to create `/admins/{myUid}` -> denied (`allow write: if false`).
4. **Cross-user order read/edit**: Customer A attempts `get` or `update` on `/orders/{orderB}` -> denied.
5. **Client-side price/total or zero-subtotal tampering on `/orders/{orderId}`**: Customer submits `subtotal: 0` or mismatched `totalAmount` -> denied.
6. **Client-side status/payment forgery on order create**: Customer submits `status: 'Delivered'` or `paymentStatus: 'Paid'` -> denied.
7. **Customer modifying product price/name/increasing stock**: Customer attempts `update` on `/products/{productId}` altering `discountPrice` or setting `stock >= existing.stock` -> denied.
8. **Customer reading admin internal notes, product costs, or business expenses**: Verified customer queries `/orderInternalNotes`, `/productCosts`, or `/businessExpenses` -> denied (`isAdmin()`).
9. **Email spoof from non-admin UID**: Different UID claims admin email with `email_verified: false` -> denied (UID check + `isVerifiedUser()` on `/admins`).
10. **Review rating out-of-bounds or helpful-count manipulation**: Rating `99` or `helpfulCount: +100` -> denied.
11. **Backdated/forged server timestamps**: Client timestamp instead of `serverTimestamp()` -> denied (`== request.time`).
12. **Oversized or malformed document ID / payload DoS**: Invalid chars in doc ID or `> 50` order/cart items -> denied.
