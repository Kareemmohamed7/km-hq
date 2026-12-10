/* ==========================================================================
   الفريق: جدول بكل الموظفين وحالتهم ومهامهم، وأدوات الأدمن
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Avatar, StatusChip, Icon, Bar, Modal, STATUS, STATUS_ORDER, DEPT } from '../ui.jsx'
import { fmtTime, dayKey } from '../format.js'

/* ---------------- نافذة إضافة موظف ---------------- */
function AddEmployee({ onClose }) {
  const { actions, busy } = useStore()
  const [form, setForm] = React.useState({
    nameAr: '', nameEn: '', roleAr: '', roleEn: '', dept: 'dev', color: '#4F46E5',
  })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    if (!form.nameAr.trim()) return
    const ok = await actions.addEmployee(form)
    if (ok) onClose()
  }

  return (
    <Modal title="موظف جديد" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="row2">
          <div className="field">
            <label>الاسم بالعربي</label>
            <input autoFocus value={form.nameAr} onChange={set('nameAr')} placeholder="مثال: كريم فؤاد" />
          </div>
          <div className="field">
            <label>الاسم بالإنجليزي</label>
            <input value={form.nameEn} onChange={set('nameEn')} placeholder="Kareem Fouad" dir="ltr" />
          </div>
        </div>
        <div className="row2">
          <div className="field">
            <label>المسمى الوظيفي</label>
            <input value={form.roleAr} onChange={set('roleAr')} placeholder="مثال: باك إند" />
          </div>
          <div className="field">
            <label>بالإنجليزي</label>
            <input value={form.roleEn} onChange={set('roleEn')} placeholder="Backend" dir="ltr" />
          </div>
        </div>
        <div className="row2">
          <div className="field">
            <label>القسم</label>
            <select value={form.dept} onChange={set('dept')}>
              {Object.entries(DEPT).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label>لونه في الواجهة</label>
            <input type="color" value={form.color} onChange={set('color')} style={{ height: 42, padding: 4 }} />
          </div>
        </div>
        <div className="btns">
          <button className="btn p" type="submit" disabled={busy}>{busy ? 'بيتضاف…' : 'ضيف الموظف'}</button>
          <button className="btn g" type="button" onClick={onClose}>إلغاء</button>
        </div>
        <div className="hint">هيتعمله إيميل تلقائي على @kmhq.app، وبعدها اعملّه كلمة سر من نفس الجدول.</div>
      </form>
    </Modal>
  )
}

export default function Team() {
  const { employees, tasks, taskOf, isOwner, query, actions, busy } = useStore()
  const [filter, setFilter] = React.useState('all')
  const [adding, setAdding] = React.useState(false)
  const [cred, setCred] = React.useState(null)   // كلمة السر الجديدة (بتظهر مرة واحدة)
  const [copied, setCopied] = React.useState(false)

  // فلترة + بحث
  const q = query.trim()
  const list = employees.filter((e) => {
    const okStatus = filter === 'all' || e.status === filter
    const okQuery = !q || e.name_ar.includes(q) || e.name_en.toLowerCase().includes(q.toLowerCase()) ||
      e.role_ar.includes(q) || e.email.includes(q.toLowerCase())
    return okStatus && okQuery
  })

  // إنجاز الأسبوع لكل موظف: اللي خلص من 7 أيام / إجمالي مهامه
  function weekPct(empId) {
    const mine = tasks.filter((t) => t.assignee_id === empId)
    if (!mine.length) return 0
    const weekAgo = Date.now() - 7 * 86400000
    const doneThisWeek = mine.filter((t) => t.status === 'done' && t.done_at && new Date(t.done_at).getTime() >= weekAgo).length
    return Math.round((doneThisWeek / mine.length) * 100)
  }

  async function newPassword(emp) {
    const res = await actions.setPassword(emp.id)
    if (res.ok) {
      setCred(res)
      setCopied(false)
    }
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="filters">
          <button className={`fchip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>
            الكل <span className="mini" style={{ color: 'inherit' }}>{employees.length}</span>
          </button>
          {STATUS_ORDER.map((s) => (
            <button key={s} className={`fchip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>
              <span className="dot" style={{ background: STATUS[s].color }} />
              {STATUS[s].label}
              <span className="mini" style={{ color: 'inherit' }}>{employees.filter((e) => e.status === s).length}</span>
            </button>
          ))}
        </div>
        {isOwner && (
          <button className="newbtn" onClick={() => setAdding(true)}>
            <Icon name="plus" size={13} /> موظف جديد
          </button>
        )}
      </div>

      <div className="card">
        <div className="tblwrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>الموظف</th>
                <th>الحالة</th>
                <th>المهمة الحالية</th>
                <th>الحضور</th>
                <th>إنجاز الأسبوع</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.map((e) => {
                const t = taskOf[e.id]
                const pct = weekPct(e.id)
                return (
                  <tr key={e.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Avatar emp={e} small />
                        <div>
                          <div className="nm">
                            {e.name_ar}
                            {/* انستنكت: شيب صغير يوضح إنه مساعد مش موظف */}
                            {e.is_agent && <span className="chip n" style={{ marginInlineStart: 6, fontSize: 9 }}>AI</span>}
                          </div>
                          <div className="mini">{e.role_ar} · {DEPT[e.dept]?.label}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {isOwner ? (
                        <select
                          value={e.status}
                          disabled={busy}
                          onChange={(ev) => actions.setStatus(e.id, ev.target.value)}
                          style={{ border: '1px solid #E7EBF3', borderRadius: 9, padding: '5px 7px', fontSize: 11.5, background: '#fff' }}
                        >
                          {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
                        </select>
                      ) : (
                        <StatusChip status={e.status} />
                      )}
                    </td>
                    <td className="ell" style={{ maxWidth: 200 }}>
                      {t ? t.title : <span className="mini">—</span>}
                    </td>
                    <td className="mini">{e.checkin_at ? fmtTime(e.checkin_at) : '—'}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="wk"><i style={{ width: `${pct}%` }} /></div>
                        <span className="mini">{pct}%</span>
                      </div>
                    </td>
                    <td>
                      {/* انستنكت مساعد مش موظف: مالوش إيميل ولا كلمة سر */}
                      {isOwner && !e.is_agent ? (
                        <button
                          className="mv" style={{ width: 'auto', padding: '0 9px', gap: 5, display: 'inline-flex', alignItems: 'center' }}
                          onClick={() => newPassword(e)}
                          title="كلمة سر جديدة"
                        >
                          <Icon name="key" size={12} /> كلمة سر
                        </button>
                      ) : (
                        <span className="mini">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
              {list.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 26 }} className="mini">مفيش نتايج مطابقة</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {adding && <AddEmployee onClose={() => setAdding(false)} />}

      {cred && (
        <Modal title="كلمة سر جديدة" onClose={() => setCred(null)}>
          <div className="sm" style={{ marginBottom: 10 }}>
            ادّي البيانات دي للموظف. كلمة السر مش هتظهر تاني بعد ما تقفل النافذة.
          </div>
          <div className="credbox">
            <div><b>الإيميل:</b> {cred.email}</div>
            <div><b>كلمة السر:</b> {cred.password}</div>
          </div>
          <div className="btns">
            <button
              className="btn p"
              onClick={() => {
                navigator.clipboard?.writeText(`الإيميل: ${cred.email}\nكلمة السر: ${cred.password}`)
                setCopied(true)
              }}
            >
              {copied ? 'اتنسخت ✓' : 'انسخ البيانات'}
            </button>
            <button className="btn g" onClick={() => setCred(null)}>تمام</button>
          </div>
        </Modal>
      )}
    </>
  )
}
