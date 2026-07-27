# پرسشنامه ممیزی کارآفرینی سازمانی

وب‌اپ فارسی و موبایل‌محور برای اجرای پرسشنامه ۱۲۵ سؤالی ممیزی کارآفرینی سازمانی.

## اجرا

```bash
cp .env.example .env.local
npm install
npm run dev
```

در فایل `.env.local` آدرس نمونه اصلی MongoDB را در `MONGODB_URI` و نام پایگاه داده را در `MONGODB_DB` قرار دهید. پاسخ‌ها در کالکشن `questionnaire_submissions` ذخیره می‌شوند. این متغیرها فقط در سرور خوانده می‌شوند و به مرورگر ارسال نخواهند شد.

## استقرار در Coolify

پروژه یک Dockerfile چندمرحله‌ای و خروجی standalone دارد و نیازی به Docker Compose یا MongoDB داخلی ندارد.

در Coolify، پروژه را از طریق Dockerfile موجود در ریشه مخزن deploy کنید، پورت برنامه را `3000` قرار دهید و متغیرهای runtime زیر را تعریف کنید:

```bash
MONGODB_URI=mongodb+srv://USER:PASSWORD@HOST/DATABASE
MONGODB_DB=corporate_entrepreneurship_audit
```

مسیر health check کانتینر `/` است. مسیر `/api/health` علاوه بر برنامه، اتصال MongoDB را نیز بررسی می‌کند.

## رفتار ذخیره‌سازی

- پیشرفت و پاسخ‌های موقت در `localStorage` مرورگر نگهداری می‌شوند.
- پس از ثبت موفق، یک رسید تکمیل در `IndexedDB` همان دستگاه ثبت می‌شود.
- پاسخ نهایی، مشخصات پاسخ‌دهنده و امتیازهای محاسبه‌شده سمت سرور در MongoDB ذخیره می‌شوند.

## بررسی

```bash
npm test
npm run lint
npm run build
```
