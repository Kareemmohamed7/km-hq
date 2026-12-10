/* ==========================================================================
   مكوّنات صغيرة بتتكرر في كل الشاشات: الأيقونات، الأفاتار، الحالة، الشيبس...
   ========================================================================== */
import React from 'react'
import { fmtTime } from './format.js'

/* ---------------- ثوابت الحالة والمكان والأقسام ---------------- */

// حالات الموظف: اللون + النص
export const STATUS = {
  working: { label: 'شغال', color: '#10B981', bg: '#ECFDF5' },
  break: { label: 'بريك', color: '#F59E0B', bg: '#FFFBEB' },
  out: { label: 'مش موجود', color: '#94A3B8', bg: '#F1F5F9' },
  leave: { label: 'أجازة', color: '#3B82F6', bg: '#EFF6FF' },
}
export const STATUS_ORDER = ['working', 'break', 'out', 'leave']

// أماكن الموظف في المكتب
export const ROOM = {
  desk: { label: 'مكتبه', note: 'على مكتبه' },
  meet: { label: 'قاعة الاجتماعات', note: 'في اجتماع' },
  break: { label: 'الاستراحة', note: 'بريك' },
  out: { label: 'خارج المقر', note: 'بره المقر' },
}
export const ROOM_ORDER = ['desk', 'meet', 'break', 'out']

// أقسام الشركة
export const DEPT = {
  dev: { label: 'البرمجة', en: 'Dev' },
  design: { label: 'التصميم', en: 'Design' },
  mkt: { label: 'التسويق', en: 'Marketing' },
  ops: { label: 'الإدارة', en: 'Ops' },
  ai: { label: 'مساعد كريم', en: 'Assistant' },   // انستنكت — مساعد مش شخص
}

// أولويات المهام
export const PRIORITY = {
  high: { label: 'عالية', cls: 'hi' },
  med: { label: 'متوسطة', cls: 'mid' },
  low: { label: 'عادية', cls: 'lo' },
}

// أعمدة بورد المهام بالترتيب
export const COLUMNS = [
  { key: 'todo', label: 'مطلوب عملها', color: '#94A3B8' },
  { key: 'doing', label: 'شغال عليها', color: '#6366F1' },
  { key: 'review', label: 'مراجعة', color: '#F59E0B' },
  { key: 'done', label: 'خلصت', color: '#10B981' },
]
export const COLUMN_INDEX = { todo: 0, doing: 1, review: 2, done: 3 }

/* ---------------- الأيقونات (SVG خفيف) ---------------- */
const P = {
  grid: (<><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>),
  bld: (<><path d="M4 21V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15" /><path d="M15 10h3a2 2 0 0 1 2 2v9" /><path d="M2 21h20" /><path d="M8 8h3M8 12h3M8 16h3" /></>),
  users: (<><circle cx="9" cy="8" r="3.2" /><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0" /><path d="M16 5.2a3.2 3.2 0 0 1 0 6.1" /><path d="M17.6 14.6A6.2 6.2 0 0 1 21.2 20" /></>),
  tasks: (<><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M8 3v3M16 3v3" /><path d="M8 11.5l2 2 4-4" /><path d="M8 17h8" /></>),
  chart: (<><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></>),
  gear: (<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.2A1.6 1.6 0 0 0 7 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3 15H3a2 2 0 1 1 0-4h.2A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 9 4.6V4a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1z" /></>),
  bell: (<><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></>),
  search: (<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>),
  plus: (<><path d="M12 5v14M5 12h14" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7.5V12l3 2" /></>),
  check: (<path d="M20 6L9 17l-5-5" />),
  msg: (<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-4.9A8.4 8.4 0 0 1 4 11.5a8.4 8.4 0 0 1 8.5-8.4A8.4 8.4 0 0 1 21 11.5z" />),
  flag: (<path d="M4 21V4h9l-1 4h8l-2 5 2 5h-8l-1-4H4" />),
  coffee: (<><path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8z" /><path d="M17 9h2.5a2.5 2.5 0 0 1 0 5H17" /><path d="M3 22h15" /></>),
  person: (<><circle cx="12" cy="8" r="3.4" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></>),
  x: (<><path d="M18 6L6 18M6 6l12 12" /></>),
  right: (<path d="M15 6l-6 6 6 6" />),
  left: (<path d="M9 6l6 6-6 6" />),
  logout: (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></>),
  lock: (<><rect x="4" y="10" width="16" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>),
  refresh: (<><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" /></>),
  key: (<><circle cx="8" cy="15" r="4" /><path d="M10.8 12.2L20 3l1 1-2 2 1 1-2 2-1-1-1.5 1.5" /></>),
  menu: (<><path d="M4 7h16M4 12h16M4 17h16" /></>),
  wifi: (<><path d="M5 12.5a10 10 0 0 1 14 0" /><path d="M8.5 16a5.5 5.5 0 0 1 7 0" /><circle cx="12" cy="19.5" r="1" /></>),
}

// أيقونة واحدة بالحجم اللي تحبه
export function Icon({ name, size = 18, style }) {
  return (
    <svg
      className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
      style={{ width: size, height: size, ...style }} aria-hidden="true"
    >
      {P[name] || null}
    </svg>
  )
}

/* ---------------- أفاتار الموظف ---------------- */
export function Avatar({ emp, small = false, dot = true, className = '' }) {
  if (!emp) {
    return <span className={`av av-sm ${className}`} style={{ background: '#EEF2FF', color: '#4F46E5' }}>+</span>
  }
  const st = STATUS[emp.status] || STATUS.out
  return (
    <span
      className={`av ${small ? 'av-sm' : ''} ${emp.is_agent ? 'av-agent' : ''} ${className}`}
      style={{ background: emp.color }}
      title={emp.is_agent ? `${emp.name_ar} · مساعد كريم` : emp.name_ar}
    >
      {emp.initials}
      {dot && <span className="st" style={{ background: st.color }} />}
    </span>
  )
}

/* ---------------- شيب الحالة ---------------- */
export function StatusChip({ status, size = 10.5 }) {
  const st = STATUS[status] || STATUS.out
  return (
    <span className="chip" style={{ background: st.bg, color: st.color, fontSize: size }}>
      <span className="dot" style={{ background: st.color }} />
      {st.label}
    </span>
  )
}

/* ---------------- شيب الأولوية ---------------- */
export function PriorityTag({ priority }) {
  const p = PRIORITY[priority] || PRIORITY.med
  return <span className={`tag ${p.cls}`}>{p.label}</span>
}

/* ---------------- شريط تقدم ---------------- */
export function Bar({ value = 0, height = 6, style }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <div className="bar" style={{ height, ...style }}>
      <i style={{ width: `${v}%` }} />
    </div>
  )
}

/* ---------------- دونات الحالات ---------------- */
export function Donut({ percent = 0, label = 'خلصت' }) {
  const p = Math.max(0, Math.min(100, percent))
  return (
    <div className="donut" style={{ background: `conic-gradient(#6366F1 0 ${p}%, #E8ECF6 ${p}% 100%)` }}>
      <div className="in">
        <b>{Math.round(p)}%</b>
        <span>{label}</span>
      </div>
    </div>
  )
}

/* ---------------- نافذة منبثقة ---------------- */
export function Modal({ title, children, onClose }) {
  return (
    <div className="overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3>{title}</h3>
          <button onClick={onClose} aria-label="إغلاق" style={{ color: '#94A3B8' }}>
            <Icon name="x" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ---------------- رسالة قصيرة أسفل الشاشة ---------------- */
export function Toast({ text, error }) {
  if (!text) return null
  return <div className={`toast ${error ? 'err' : ''}`}>{text}</div>
}

/* ---------------- ساعة حية ---------------- */
export function useClock() {
  const [now, setNow] = React.useState(new Date())
  React.useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])
  return now
}

export { fmtTime }
