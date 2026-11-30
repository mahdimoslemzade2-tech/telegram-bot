# راهنمای توسعه با گوشی اندرویدی (بدون کامپیوتر)

> هدف: کل مسیر توسعه G95 فقط با گوشی اندروید، مرورگر و ابزارهای ابری قابل انجام باشد.

## مسیر اصلی: GitHub Codespaces (پیشنهاد)

1. در مرورگر کروم اندروید وارد [github.com/codespaces](https://github.com/codespaces) شوید.
2. ریپوی `telegram-bot` (G95) را انتخاب و یک Codespace بسازید.
3. در ترمینال Codespace:
   ```bash
   npm install
   npm test          # اجرای تست‌ها
   npm run dev:api   # اجرای API (پورت 3000)
   ```
4. پورت 3000 را Forward کنید تا از همان گوشی تست بگیرید.

**سهمیه رایگان Codespaces:** ۶۰ ساعت در ماه برای حساب رایگان (در زمان نگارش). کافی برای توسعه مرحله‌ای است.

## مسیر جایگزین: Termux (روی خود گوشی)

1. Termux را از F-Droid نصب کنید (نه Play Store — نسخه قدیمی است).
2. ```bash
   pkg install nodejs git
   git clone <repo-url>
   cd telegram-bot
   npm install
   npm test
   ```
3. محدودیت: اجرای PostgreSQL/Redis روی Termux دشوار است؛ برای تست‌های واحد کافی است، برای تست یکپارچه از Codespaces استفاده کنید.

## مسیر جایگزین: محیط‌های ابری دیگر

- Gitpod، StackBlitz، CodeSandbox — همه از مرورگر موبایل قابل استفاده‌اند.
- برای استقرار نهایی: Docker روی VPS (با اجازه مالک).

## تست روی گوشی

- API را در Codespace اجرا و پورت را Forward کنید؛ سپس از کروم گوشی با آدرس Forwardشده تست بگیرید.
- PWA نهایی (فاز ۱۷) از طریق «Add to Home Screen» بدون APK نصب می‌شود.

## قوانین هزینه

- هیچ سرویس پولی بدون اجازه صریح مالک خریداری/ایجاد نمی‌شود.
- توسعه با هزینه صفر انجام می‌شود؛ هزینه‌های تولید در `docs/TECHNICAL_REPORT.md` بخش ۱۴ آمده است.
