/* ==========================================================================
   نظرة عامة: الأرقام الأساسية، شغل الأسبوع، الفريق دلوقتي، آخر الحركة
   كل رقم هنا محسوب من البيانات الحقيقية اللي في الداتابيز
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Icon, Avatar, StatusChip, Bar, PriorityTag } from '../ui.jsx'
import { last7Days, dayKey, sinceText, fmtDate, dueText, isLate } from '../format.js'

export default function Overview({ go }) {
  const { employees, tasks, events, byId, taskOf, statusCount, colCount, waiting = [] } = useStore()

  // شغل آخر 7 أيام: عدد المهام اللي خلصت في كل يوم
  const days = last7Days()
  const doneByDay = {}
  for (const t of tasks) if (t.done_at) doneByDay[dayKey(t.done_at)] = (doneByDay[dayKey(t.done_at)] || 0) + 1
  const maxDay = Math.max(1, ...days.map((d) => doneByDay[d.key] || 0))

  // أرقام الكروت
  const total = tasks.length
  const done = colCount.done
  const pct = total ? Math.round((done / total) * 100) : 0
  const open = tasks.filter((t) => t.status !== 'done')
  const avgProgress = open.length
    ? Math.round(open.reduce((s, t) => s + (t.progress || 0), 0) / open.length)
    : 100
  const reviewTasks = tasks.filter((t) => t.status === 'review')

  // الفريق مرتب: الشغالين الأول
  const order = { working: 0, break: 1, leave: 2, out: 3 }
  const team = [...employees].sort((a, b) => order[a.status] - order[b.status] || a.seat - b.seat).slice(0, 7)

  return (
    <>
      {/* ---------- الأرقام ---------- */}
      <div className="kpis">
        <div className="card kpi">
          <div className="lbl"><span className="dot" style={{ background: '#10B981' }} />شغالين دلوقتي</div>
          <div className="val">{statusCount.working} <small>من {employees.length} موظف</small></div>
          <div className="foot">
            {statusCount.break} بريك · {statusCount.out} مش موجود · {statusCount.leave} أجازة
          </div>
        </div>

        <div className="card kpi">
          <div className="lbl"><span className="dot" style={{ background: '#6366F1' }} />مهام اليوم</div>
          <div className="val">{done} <small>من {total} مهمة</small></div>
          <div className="foot">
            <span className={`chip ${pct >= 50 ? 'up' : 'n'}`}>{pct}% خلصت</span>
          </div>
        </div>

        <div className="card kpi">
          <div className="lbl"><span className="dot" style={{ background: '#F59E0B' }} />مستنية مراجعة</div>
          <div className="val">{colCount.review} <small>مهمة</small></div>
          <div className="foot ell">
            {reviewTasks.length ? reviewTasks.map((t) => byId[t.assignee_id]?.name_ar).filter(Boolean).join(' · ') : 'مفيش حاجة مستنية'}
          </div>
        </div>

        <div className="card kpi">
          <div className="lbl"><span className="dot" style={{ background: '#22D3EE' }} />متوسط الإنجاز</div>
          <div className="val">{avgProgress}<small>%</small></div>
          <div className="foot">{open.length} مهمة لسه شغالين عليها</div>
        </div>
      </div>

      {/* تنبيه: فيه أسئلة مستنية ردك من انستنكت */}
      {waiting.length > 0 && (
        <button className="card pad askbar" onClick={() => go('inbox')}>
          <span className="av av-sm av-agent" style={{ background: '#0F172A', color: '#fff' }}>AI</span>
          <div className="grow" style={{ textAlign: 'start' }}>
            <div className="nm">{waiting.length} أسئلة مستنية ردك</div>
            <div className="sm">انستنكت واقف عليها — افتح ورد في ثانية</div>
          </div>
          <span className="chip up">رد دلوقتي</span>
          <Icon name="left" size={16} />
        </button>
      )}

      {/* ---------- المحتوى ---------- */}
      <div className="cols">
        <div className="stack">
          {/* شغل الأسبوع */}
          <div className="card pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="card-title">مهام خلصت آخر 7 أيام</div>
                <div className="card-note" style={{ marginTop: 3 }}>
                  مجموع {days.reduce((s, d) => s + (doneByDay[d.key] || 0), 0)} مهمة خلصت الأسبوع ده
                </div>
              </div>
              <span className="chip up"><Icon name="check" size={11} />{pct}%</span>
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

          {/* الفريق دلوقتي */}
          <div className="card">
            <div className="card-head">
              <div className="card-title">الفريق دلوقتي</div>
              <button className="link" onClick={() => go('team')}>كل الفريق</button>
            </div>
            <div className="pad" style={{ paddingTop: 6 }}>
              {team.map((e) => {
                const t = taskOf[e.id]
                return (
                  <div className="row" key={e.id}>
                    <Avatar emp={e} />
                    <div className="grow">
                      <div className="nm">{e.name_ar}</div>
                      <div className="sm ell">{t ? t.title : e.role_ar}</div>
                    </div>
                    <StatusChip status={e.status} />
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="stack">
          {/* آخر الحركة */}
          <div className="card pad">
            <div className="card-title" style={{ marginBottom: 12 }}>آخر الحركة</div>
            <div className="tl">
              {events.slice(0, 7).map((ev) => (
                <div className="it done" key={ev.id}>
                  <div className="t">{ev.body_ar}</div>
                  <div className="tm">{sinceText(ev.at)}</div>
                </div>
              ))}
              {events.length === 0 && <div className="sm">مفيش حركة لسه.</div>}
            </div>
          </div>

          {/* محتاج قرار */}
          <div className="card pad">
            <div className="card-title" style={{ marginBottom: 10 }}>محتاج قرار منك</div>
            {reviewTasks.length === 0 && <div className="sm">مفيش حاجة مستنية مراجعتك.</div>}
            {reviewTasks.map((t) => {
              const who = byId[t.assignee_id]
              return (
                <div className="row" key={t.id}>
                  <Avatar emp={who} small />
                  <div className="grow">
                    <div className="nm ell">{t.title}</div>
                    <div className="sm">{who?.name_ar || 'مش متعينة'} · <PriorityTag priority={t.priority} /></div>
                  </div>
                  <button className="mv" onClick={() => go('tasks')} title="افتح البورد">
                    <Icon name="left" size={13} />
                  </button>
                </div>
              )
            })}
          </div>

          {/* ملخص سريع */}
          <div className="card pad" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className="av av-sm" style={{ background: '#EEF2FF', color: '#4F46E5' }}>i</span>
            <div className="sm">
              {fmtDate()} — البورد بيتحدّث لوحده كل 20 ثانية، وكل حاجة بتتحفظ على السيرفر.
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
