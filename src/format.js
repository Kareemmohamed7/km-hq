/* ==========================================================================
   أدوات التنسيق: التاريخ والوقت والأرقام بالعربي
   التوقيت ثابت على القاهرة عشان الشاشة تبان صح على أي جهاز
   ========================================================================== */

export const TZ = 'Africa/Cairo'

// أسماء الأيام والشهور بالعربي (بالترتيب اللي بنستخدمه في الشاشات)
export const WEEKDAYS = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const WEEKDAYS_SHORT = ['أحد', 'اتنين', 'ثلاثاء', 'أربع', 'خميس', 'جمعة', 'سبت']
export const MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
]

// ناريخ في توقيت القاهرة كأجزاء منفصلة
function parts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short',
  })
  const out = {}
  for (const p of fmt.formatToParts(date)) out[p.type] = p.value
  return out
}

// "الخميس 10 ديسمبر 2026"
export function fmtDate(date = new Date()) {
  const p = parts(date)
  const d = new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`)
  return `${WEEKDAYS[d.getUTCDay()]} ${Number(p.day)} ${MONTHS[Number(p.month) - 1]} ${p.year}`
}

// "3:25 م" — الوقت بصيغة 12 ساعة زي التصميم
export function fmtTime(date = new Date()) {
  if (!date) return '—'
  const p = parts(new Date(date))
  let h = Number(p.hour)
  const suffix = h >= 12 ? 'م' : 'ص'
  h = h % 12 || 12
  return `${h}:${p.minute} ${suffix}`
}

// الساعة الحية في الشريط العلوي "3:25 م"
export const fmtClock = fmtTime

// مفتاح اليوم (2026-12-10) — بنستخدمه في تجميع الإحصائيات
export function dayKey(date) {
  const p = parts(new Date(date))
  return `${p.year}-${p.month}-${p.day}`
}

// مفتاح النهاردة
export const todayKey = () => dayKey(new Date())

// آخر 7 أيام (من الأقدم للأحدث) بأسماء الأيام
export function last7Days() {
  const out = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000)
    const p = parts(d)
    const dt = new Date(`${p.year}-${p.month}-${p.day}T12:00:00Z`)
    out.push({ key: dayKey(d), label: WEEKDAYS_SHORT[dt.getUTCDay()], isToday: i === 0 })
  }
  return out
}

// "منذ 12 دقيقة" / "منذ ساعتين"
export function sinceText(iso) {
  if (!iso) return ''
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 1) return 'دلوقتي'
  if (mins < 60) return `منذ ${mins} دقيقة`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `منذ ${hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتين' : hours + ' ساعات'}`
  const days = Math.round(hours / 24)
  return `منذ ${days === 1 ? 'يوم' : days === 2 ? 'يومين' : days + ' أيام'}`
}

// وقت التسليم بشكل قصير: "النهاردة 5:00 م" / "بكرة" / "متأخرة"
export function dueText(iso) {
  if (!iso) return 'من غير ميعاد'
  const d = new Date(iso)
  const key = dayKey(d)
  const today = todayKey()
  const tomorrow = dayKey(new Date(Date.now() + 86400000))
  const time = fmtTime(d)
  if (key === today) return `النهاردة ${time}`
  if (key === tomorrow) return `بكرة ${time}`
  if (d.getTime() < Date.now()) return `متأخرة · ${time}`
  const p = parts(d)
  return `${Number(p.day)} ${MONTHS[Number(p.month) - 1]} · ${time}`
}

// هل الميعاد فات؟
export const isLate = (iso) => !!iso && new Date(iso).getTime() < Date.now()
