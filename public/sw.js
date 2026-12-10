/* ============================================================
   Service Worker — بيخلي التطبيق يفتح بسرعة ويتثبّت كـ PWA
   استراتيجية بسيطة: الشبكة الأول، ولو مفيش نت نرجّع آخر نسخة محفوظة
   ============================================================ */

const CACHE = 'km-hq-v1';            // اسم الكاش (غيّره لو عايز تمسح النسخة القديمة)
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

// التثبيت: بنحفظ ملفات الأساس
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

// التفعيل: بنمسح أي كاش قديم
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// الجلب: الشبكة الأول للصفحات، وكاش للأصول الثابتة والخطوط
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                        // أي طلب كتابة يروح للشبكة مباشرة
  const url = new URL(req.url);

  // طلبات الـ API (Supabase) ممنوع تتكاش — البيانات لازم تكون لايف
  if (url.pathname.startsWith('/rest/') || url.hostname.endsWith('supabase.co')) return;

  if (req.mode === 'navigate') {
    // فتح صفحة: جرّب الشبكة، ولو فشلت ارجع للنسخة المحفوظة
    event.respondWith(
      fetch(req).then((res) => {
        caches.open(CACHE).then((c) => c.put('/index.html', res.clone()));
        return res;
      }).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // أصول (JS/CSS/صور/خطوط): من الكاش الأول وبعدين الشبكة
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && (url.origin === location.origin || url.hostname.includes('fonts.g'))) {
        caches.open(CACHE).then((c) => c.put(req, res.clone()));
      }
      return res;
    }).catch(() => hit))
  );
});
