/* ==========================================================================
   App: بيختار الشاشة اللي تتعرض، وبيمنع أي شاشة قبل تسجيل الدخول
   ========================================================================== */
import React from 'react'
import { StoreProvider, useStore } from './store.jsx'
import { Shell, todayLine } from './Shell.jsx'
import { Toast } from './ui.jsx'
import { fmtDate } from './format.js'

import Login from './screens/Login.jsx'
import Overview from './screens/Overview.jsx'
import Inbox from './screens/Inbox.jsx'
import HQ from './screens/HQ.jsx'
import Office from './screens/Office.jsx'
import Team from './screens/Team.jsx'
import Tasks from './screens/Tasks.jsx'
import Progress from './screens/Progress.jsx'
import Settings from './screens/Settings.jsx'

/* ---------------- شاشة تحميل ---------------- */
function Loading() {
  return (
    <div className="login">
      <div style={{ color: '#fff', textAlign: 'center' }}>
        <div className="brand-mark" style={{ margin: '0 auto 14px', width: 48, height: 48 }}>
          <span className="brand-mono" dir="ltr">K&amp;M</span>
        </div>
        <div style={{ fontSize: 13, opacity: 0.8 }}>بنجهّز المقر…</div>
      </div>
    </div>
  )
}

/* ---------------- الراوتر ---------------- */
function Router() {
  const { token, me, loading, toast, employees, statusCount, colCount, waiting = [] } = useStore()
  const [screen, setScreen] = React.useState('overview')

  // لسه بيدخل؟
  if (!token) return <Login />
  if (loading && !me) return <Loading />

  // عنوان ووصف كل شاشة
  const meta = {
    overview: {
      title: 'نظرة عامة',
      sub: todayLine(`${statusCount.working} شغالين من ${employees.length} موظف`),
    },
    inbox: { title: 'منتظر ردك', sub: waiting.length ? `${waiting.length} سؤال من انستنكت مستني ردك` : 'مفيش حاجة مستنية ردك' },
    hq: { title: 'المقر الافتراضي', sub: `${employees.length} موظف · دوس على أي حد تشوف حالته وتحرّكه` },
    office: { title: 'المكتب بشخصيات', sub: 'كل شخصية بتتحرك لوحدها مع حالة الموظف الحقيقية' },
    team: { title: 'الفريق', sub: `${employees.length} موظف · ${statusCount.working} شغالين دلوقتي` },
    tasks: { title: 'مهام اليوم', sub: `${fmtDate()} · ${colCount.done} من ${employees.length ? colCount.done + colCount.todo + colCount.doing + colCount.review : 0} مهمة خلصت` },
    progress: { title: 'متابعة الإنجاز', sub: 'أرقام الأسبوع لكل موظف ولكل مشروع' },
    settings: { title: 'الإعدادات', sub: 'حسابك، تثبيت التطبيق، وخروج' },
  }[screen] || { title: 'K&M', sub: '' }

  return (
    <Shell screen={screen} go={setScreen} title={meta.title} sub={meta.sub}>
      {screen === 'overview' && <Overview go={setScreen} />}
      {screen === 'inbox' && <Inbox />}
      {screen === 'hq' && <HQ />}
      {screen === 'office' && <Office />}
      {screen === 'team' && <Team />}
      {screen === 'tasks' && <Tasks />}
      {screen === 'progress' && <Progress />}
      {screen === 'settings' && <Settings />}
      <Toast text={toast?.text} error={toast?.error} />
    </Shell>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Router />
    </StoreProvider>
  )
}
