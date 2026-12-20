# دليل الإعداد والنشر الشامل — منصة KRH (`SETUP_GUIDE.md`)

مرحباً بك في **KRH** — منصة احترافية ومؤمّنة بالكامل لتوزيع التطبيقات والألعاب والأدوات بصيغ (`.apk` و `.exe` و `.msi`)، مبنية للعمل مباشرة مع **Supabase** (قاعدة البيانات، المصادقة، التخزين السحابي، التحديث اللحظي Realtime) والنشر الفوري على **Netlify**.

اتبع هذه الخطوات البسيطة لتشغيل منصتك بالكامل خلال دقائق:

---

## الخطوة 1 — تهيئة قاعدة البيانات والتخزين في Supabase (`supabase/schema.sql`)

1. سجّل الدخول إلى [لوحة تحكم Supabase](https://supabase.com/dashboard) واضغط **New Project** لإنشاء مشروع جديد.
2. بعد اكتمال إنشاء المشروع، افتح **SQL Editor** من القائمة الجانبية واضغط **New Query**.
3. افتح الملف [`supabase/schema.sql`](./supabase/schema.sql) من هذا المشروع، وانسخ محتواه بالكامل، ثم الصقه داخل محرر SQL واضغط **Run**.
   - سيقوم هذا السكربت تلقائياً بإنشاء وتفعيل:
     - **8 جداول محمية بسياسات RLS**: (`profiles`, `apps`, `app_versions`, `reviews`, `favorites`, `login_logs`, `bug_reports`, `site_settings`).
     - **دوال الأمان ومشغلات الحماية (Triggers)**: دالة التحقق `public.is_admin()`، ومشغل منع تصعيد الصلاحيات (`prevent_profile_privilege_escalation`) لمنع أي مستخدم غير مدير من تعديل حقل `role` أو `is_banned`، وحساب متوسط التقييم تلقائياً، ودوال RPC الآمنة (`increment_download` و `record_user_login`).
     - **سلات التخزين السحابي (Storage Buckets)**: سلة `krh-files` (تسمح برفع `.apk`, `.exe`, `.msi` للمدير فقط) وسلة `krh-media` (تسمح برفع الصور `.png`, `.jpg`, `.jpeg`, `.webp` للمدير فقط).
     - **التزامن اللحظي (Realtime)** على جدول `site_settings` لتطبيق الثيمات والتخطيطات فوراً لدى جميع الزوار.
4. انسخ بيانات الربط العامة من **Project Settings → API**:
   - رابط المشروع: **Project URL** (`https://<your-project-ref>.supabase.co`)
   - المفتاح العام: **Project API Keys → `anon` `public`**
   - > **تنبيه أمني هام:** لا تضع مفتاح `service_role` السري أبداً في Netlify أو في ملف `.env`. المنصة مصممة لتعمل بأمان تام باستخدام `VITE_SUPABASE_URL` و `VITE_SUPABASE_ANON_KEY` فقط مع حماية RLS في قاعدة البيانات.

---

## الخطوة 2 — التشغيل المحلي للتجربة (اختياري)

1. انسخ ملف `.env.example` إلى ملف جديد باسم `.env` في المجلد الرئيسي للمشروع:
   ```bash
   cp .env.example .env
   ```
2. ضع رابط مشروع Supabase والمفتاح العام `anon`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key-here
   ```
3. شغّل خادم التطوير المحلي:
   ```bash
   npm install
   npm run dev
   ```

---

## الخطوة 3 — النشر المباشر على Netlify

1. ارفع المشروع إلى مستودع على GitHub أو GitLab أو Bitbucket.
2. سجّل الدخول إلى [لوحة تحكم Netlify](https://app.netlify.com/) واضغط **Add new site → Import an existing project**.
3. اختر المستودع الخاص بك؛ سيتعرف Netlify تلقائياً على إعدادات [`netlify.toml`](./netlify.toml):
   - **أمر البناء (Build command):** `npm run build`
   - **مجلد النشر (Publish directory):** `dist`
   - **التوجيه وترويسات الأمان:** مجهزة تلقائياً (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).
4. قبل الضغط على Deploy (أو من خلال **Site configuration → Environment variables**)، أضف المتغيرين التاليين:
   - `VITE_SUPABASE_URL` = `https://your-project-ref.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `your-public-anon-key-here`
5. اضغط **Deploy**. بعد نشر الموقع، انسخ رابط موقعك على Netlify (مثل `https://krh-store.netlify.app`) وضعه في **Supabase Dashboard → Authentication → URL Configuration → Site URL**.

---

## الخطوة 4 — ترقية حسابك الأول إلى مدير النظام (Admin)

1. افتح موقعك المنشور على Netlify (أو محلياً)، واضغط **إنشاء حساب** وسجّل ببريدك الإلكتروني.
   - *(ملاحظة: إذا كان خيار تأكيد البريد مفعّلاً في Supabase Auth → Providers → Email، اضغط رابط التفعيل المرسل لبريدك أو عطّل خيار "Confirm email" مؤقتاً).*
2. اذهب إلى **Supabase Dashboard → SQL Editor**، والصق هذا الاستعلام الواحد (مع استبدال البريد ببريدك المسجل) ثم اضغط **Run**:

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
```

3. حدّث صفحة موقع KRH في متصفحك — سيظهر لك فوراً زر **لوحة تحكم الإدارة** في الشريط العلوي!

---

## الخطوة 5 — نصائح سريعة لإدارة المنصة (`/admin`)

- **رفع التطبيقات والألعاب (`/admin?tab=apps`)**:
  - **الرفع المباشر (`krh-files`)**: مخصص لملفات `.apk` و `.exe` و `.msi` مع حساب تلقائي لبصمة **SHA-256** وحجم الملف داخل المتصفح ومؤشر تقدم رفع حي (0% – 100%).
  - **الرابط الخارجي المباشر (`https://`)**: مخصص للألعاب الضخمة (أكبر من 50 ميجابايت) المرفوعة على GitHub Releases أو Cloudflare R2، مع زر **فحص ملف محلي** لاستخراج بصمة SHA-256 وحجم الملف تلقائياً بضغطة واحدة دون الحاجة لرفع الملف الضخم مرتين.
- **استوديو المظهر الحي (`/admin?tab=appearance`)**:
  - يمكنك معاينة **4 تخطيطات للمتجر** (`grid`, `bento`, `compact`, `showcase`) و**6 ثيمات لونية** (`cyber-emerald`, `royal-violet`, `crimson-forge`, `ocean-frost`, `midnight-gold`, `clean-slate`) بشكل حي، ثم الضغط على **نشر لجميع الزوار** لتطبيقها على مستوى المنصة بالكامل فوراً.

---
---

# English Quick Reference (`SETUP_GUIDE.md`)

1. **Supabase SQL Setup**: Copy the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) into **Supabase Dashboard → SQL Editor** and click **Run**.
2. **Netlify Deployment**: Import your Git repo into Netlify (`netlify.toml` auto-configures `npm run build`, `dist`, SPA rewrites, and strict security headers). Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Site configuration → Environment variables** (never expose `service_role`).
3. **Promote First Admin**: Register an account on the site, then run this single query in **Supabase SQL Editor**:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```
