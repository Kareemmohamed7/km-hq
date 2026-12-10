/* ==========================================================================
   الهيكل: الشريط الجانبي + الشريط العلوي + شريط الموبايل السفلي
   ========================================================================== */
import React from 'react'
import { useStore } from './store.jsx'
import { Icon, Avatar, useClock, fmtTime } from './ui.jsx'
import { fmtDate } from './format.js'

// قائمة الشاشات (الترتيب هو اللي بيظهر في الشريط)
export const NAV = [
  { key: 'overview', label: 'نظرة عامة', icon: 'grid' },
  { key: 'hq', label: 'المقر الافتراضي', icon: 'bld' },
  { key: 'office', label: 'المكتب بشخصيات', icon: 'person' },
  { key: 'team', label: 'الفريق', icon: 'users' },
  { key: 'tasks', label: 'مهام اليوم', icon: 'tasks' },
  { key: 'progress', label: 'متابعة الإنجاز', icon: 'chart' },
]

/* ---------------- شعار الشركة ---------------- */
export function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark">
        <span className="brand-mono" dir="ltr">K&amp;M</span>
      </div>
      <div>
        <div className="brand-name" dir="ltr">K&amp;M</div>
        <div className="brand-sub">SOFTWARE &amp; DIGITAL MEDIA</div>
      </div>
    </div>
  )
}

/* ---------------- الشريط الجانبي ---------------- */
function Sidebar({ screen, go }) {
  const { me, actions, colCount } = useStore()
  const openTasks = colCount.todo + colCount.doing + colCount.review

  return (
    <aside className="sidebar">
      <Brand />
      <div className="nav-label">الشغل اليومي</div>
      {NAV.map((item) => (
        <button
          key={item.key}
          className={`nav-item ${screen === item.key ? 'active' : ''}`}
          onClick={() => go(item.key)}
        >
          <Icon name={item.icon} />
          <span>{item.label}</span>
          {item.key === 'tasks' && openTasks > 0 && <span className="cnt">{openTasks}</span>}
        </button>
      ))}

      <div className="nav-label">إدارة</div>
      <button className={`nav-item ${screen === 'settings' ? 'active' : ''}`} onClick={() => go('settings')}>
        <Icon name="gear" />
        <span>الإعدادات</span>
      </button>

      <div className="side-foot">
        <Avatar emp={me} dot={false} />
        <div>
          <div className="nm">{me?.name_ar || '—'}</div>
          <div className="rl">{me?.role_ar || ''}</div>
        </div>
        <button className="out" onClick={actions.logout} title="خروج">
          <Icon name="logout" size={15} />
        </button>
      </div>
    </aside>
  )
}

/* ---------------- الشريط العلوي ---------------- */
function Topbar({ title, sub }) {
  const { query, setQuery, refresh, colCount } = useStore()
  const now = useClock()
  const review = colCount.review

  return (
    <div className="topbar">
      <div>
        <h1>{title}</h1>
        <div className="sub">{sub}</div>
      </div>
      <div className="tools">
        <div className="search">
          <Icon name="search" size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="دوّر على موظف أو مهمة…"
            aria-label="بحث"
          />
        </div>
        <div className="pchip" style={{ background: '#fff' }} title="الساعة دلوقتي">
          <Icon name="clock" size={14} />
          {fmtTime(now)}
        </div>
        <button className="iconbtn" onClick={() => refresh()} title="تحديث البيانات">
          <Icon name="refresh" size={17} />
        </button>
        <button className="iconbtn" onClick={() => setQuery('')} title={`${review} مهمة مستنية مراجعة`}>
          <Icon name="bell" size={17} />
          {review > 0 && <span className="bdg">{review}</span>}
        </button>
      </div>
    </div>
  )
}

/* ---------------- شريط الموبايل ---------------- */
function MobileNav({ screen, go }) {
  const items = NAV.filter((n) => ['overview', 'hq', 'tasks', 'team', 'progress'].includes(n.key))
  return (
    <nav className="mobilenav">
      {items.map((item) => (
        <button key={item.key} className={screen === item.key ? 'on' : ''} onClick={() => go(item.key)}>
          <Icon name={item.icon} />
          <span>{item.label.split(' ')[0]}</span>
        </button>
      ))}
    </nav>
  )
}

/* ---------------- الغلاف اللي بيلف كل الشاشات ---------------- */
export function Shell({ screen, go, title, sub, children }) {
  return (
    <div className="wrap">
      <Sidebar screen={screen} go={go} />
      <div className="main">
        <Topbar title={title} sub={sub} />
        {children}
      </div>
      <MobileNav screen={screen} go={go} />
    </div>
  )
}

// نص فرعي جاهز فيه التاريخ النهاردة
export const todayLine = (extra) => `${fmtDate()}${extra ? ' · ' + extra : ''}`
