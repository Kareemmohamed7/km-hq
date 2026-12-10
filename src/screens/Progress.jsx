/* ==========================================================================
   متابعة الإنجاز: نسبة الخلاص، أداء كل موظف، وتوزيع المشاريع
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Avatar, Bar, Donut, Icon, COLUMNS, STATUS, STATUS_ORDER } from '../ui.jsx'
import { last7Days, dayKey } from '../format.js'

export default function Progress() {
  const { employees, tasks, colCount, statusCount } = useStore()

  const total = tasks.length || 1
  const done = colCount.done
  const pct = Math.round((done / total) * 100)

  // مهام كل موظف ونسبة اللي خلص منها
  const perPerson = employees
    .map((e) => {
      const mine = tasks.filter((t) => t.assignee_id === e.id)
      const myDone = mine.filter((t) => t.status === 'done').length
      return { emp: e, total: mine.length, done: myDone, pct: mine.length ? Math.round((myDone / mine.length) * 100) : 0 }
    })
    .sort((a, b) => b.pct - a.pct)

  // توزيع المشاريع
  const projects = {}
  for (const t of tasks) {
    const k = t.project || 'داخلي'
    projects[k] = projects[k] || { total: 0, done: 0 }
    projects[k].total += 1
    if (t.status === 'done') projects[k].done += 1
  }
  const projectList = Object.entries(projects).sort((a, b) => b[1].total - a[1].total)

  // شغل الأسبوع
  const days = last7Days()
  const doneByDay = {}
  for (const t of tasks) if (t.done_at) doneByDay[dayKey(t.done_at)] = (doneByDay[dayKey(t.done_at)] || 0) + 1
  const maxDay = Math.max(1, ...days.map((d) => doneByDay[d.key] || 0))

  return (
    <>
      <div className="cols">
        <div className="stack">
          {/* شغل الأسبوع */}
          <div className="card pad">
            <div className="card-title">شغل آخر 7 أيام</div>
            <div className="card-note" style={{ marginTop: 3, marginBottom: 6 }}>
              {days.reduce((s, d) => s + (doneByDay[d.key] || 0), 0)} مهمة خلصت
            </div>
            <div className="chart">
              {days.map((d) => {
                const v = doneByDay[d.key] || 0
                return (
                  <div key={d.key} className={`b ${d.isToday ? 'today' : ''}`}>
                    <b>{v || ''}</b>
                    <div className="track">
                      <i style={{ height: `${Math.max(5, (v / maxDay) * 100)}%` }} />
                    </div>
                    <span>{d.isToday ? 'النهاردة' : d.label}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* أداء الفريق */}
          <div className="card">
            <div className="card-head">
              <div className="card-title">إنجاز كل موظف</div>
              <span className="card-note">{employees.length} موظف</span>
            </div>
            <div className="pad" style={{ paddingTop: 8 }}>
              {perPerson.map(({ emp, total: t, done: d, pct: p }) => (
                <div className="row" key={emp.id}>
                  <Avatar emp={emp} small />
                  <div className="grow">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span className="nm">{emp.name_ar}</span>
                      <span className="mini">{d}/{t} · {p}%</span>
                    </div>
                    <div className="wk" style={{ width: '100%', marginTop: 6 }}>
                      <i style={{ width: `${p}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack">
          {/* الدونات */}
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <Donut percent={pct} label="من المهام خلصت" />
            <div className="legend">
              {COLUMNS.map((c) => (
                <span key={c.key}>
                  <i style={{ background: c.color }} />
                  {c.label} {colCount[c.key]}
                </span>
              ))}
            </div>
          </div>

          {/* المشاريع */}
          <div className="card pad">
            <div className="card-title" style={{ marginBottom: 10 }}>المشاريع</div>
            {projectList.map(([name, v]) => (
              <div key={name} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="nm">{name}</span>
                  <span className="mini">{v.done}/{v.total}</span>
                </div>
                <Bar value={(v.done / v.total) * 100} />
              </div>
            ))}
            {projectList.length === 0 && <div className="sm">مفيش مهام لسه.</div>}
          </div>

          {/* حالات الفريق */}
          <div className="card pad">
            <div className="card-title" style={{ marginBottom: 10 }}>حالات الفريق</div>
            {STATUS_ORDER.map((s) => (
              <div className="row" key={s}>
                <span className="dot" style={{ background: STATUS[s].color }} />
                <div className="grow"><div className="nm">{STATUS[s].label}</div></div>
                <span className="mini">{statusCount[s] || 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
