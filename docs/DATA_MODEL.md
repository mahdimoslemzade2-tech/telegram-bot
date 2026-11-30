# مدل داده G95 — PostgreSQL + Prisma

> مرجع پیاده‌سازی: `apps/api/prisma/schema.prisma`

## اصول

1. **متن خوانای پیام خصوصی هرگز در سرور ذخیره نمی‌شود.** فقط `ciphertext` + متادیتای مسیریابی.
2. فایل‌های رسانه در Object Storage؛ دیتابیس فقط متادیتا نگه می‌دارد (نه Blob).
3. همه اقدامات حساس در `AuditLog` ثبت می‌شوند.
4. وضعیت‌های ثبت‌نام: `PENDING` / `APPROVED` / `REJECTED`.
5. وضعیت سلامت گره: `HEALTHY` / `DEGRADED` / `SUSPECTED` / `OFFLINE` / `RECOVERING` / `FENCED`.

## موجودیت‌ها

### AccessCode
کد دسترسی دعوت. استفاده یک‌بار، قابل ابطال، انقضادار.
- `codeHash` (هش، نه متن خام)، `usedAt`، `revokedAt`، `expiresAt`

### User
- `phone` (یکتا، فرمت E.164 ایران: `+98...`)
- `firstName`, `lastName`
- `status`: PENDING | APPROVED | REJECTED
- `role`: USER | ADMIN
- `storageQuotaBytes` (سهمیه قابل تنظیم توسط مدیر)
- `storageUsedBytes` (مصرف واقعی — جداگانه محاسبه می‌شود)

### OtpChallenge
- `phone`, `codeHash` (bcrypt)، `expiresAt`، `attempts`، `maxAttempts`
- `consumedAt` (پس از تأیید موفق)

### Session
- `userId`, `tokenHash` (SHA-256 از توکن خام)، `deviceInfo`، `expiresAt`، `revokedAt`

### AuditLog
- `actorId` (nullable برای رویدادهای سیستمی)، `action`، `targetType`، `targetId`، `metadata` (JSON)، `createdAt`

### NodeRegistry (Community Cloud + MESH)
- `nodeId` (یکتا)، `ownerId`، `type` (DATACENTER | VPS | SERVER | PHONE | BOOTSTRAP)
- `cpuCores`, `ramMb`, `storageMb`, `bandwidthMbps`
- `region` (محل تقریبی)، `health` (وضعیت سلامت)، `trustLevel` (۰–۱۰۰)
- `softwareVersion`, `permissionStatus` (PENDING | APPROVED | REVOKED)
- `lastSeenAt`

### MessageEnvelope
- `id` (UUID — برای جلوگیری از تحویل تکراری)، `senderId`، `recipientId` (یا `groupId`)
- `ciphertext`, `nonce`, `keyVersion`
- `ttlSeconds`, `expiresAt`, `deliveredAt`

### MediaObject
- `id`, `ownerId`, `objectKey` (کلید در Object Storage)، `mimeType`، `sizeBytes`
- `quality` (ORIGINAL | HD | STANDARD | COMPRESSED)، `width`، `height`، `durationSec`

### Report
- `reporterId`, `targetType` (USER | MESSAGE | GROUP | CHANNEL)، `targetId`
- `category` (HARASSMENT | IMPERSONATION | SPAM | THREAT | INAPPROPRIATE | OTHER)
- `status` (OPEN | REVIEWED | ACTIONED | DISMISSED)، `adminNotes`

### StorageQuota
- `userId`, `allocatedBytes`, `usedBytes`, `updatedAt`

## RPO/RTO (مرتبط با فاز ۱۰)

| داده | RPO | RTO |
|---|---|---|
| کاربران/احراز هویت | ۰ | ≤ ۶۰s |
| پاکت پیام | ≤ ۵s | ≤ ۵m |
| متادیتای رسانه | ≤ ۵m | ≤ ۱۵m |
| فایل رسانه | ≤ ۱h | ≤ ۱h |
| Audit Log | ≤ ۱m | ≤ ۱۵m |
