/* ==========================================================================
   نافذة إنشاء مهمة جديدة (بتستخدم في البورد وفي كارت الموظف)
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Modal, PRIORITY } from '../ui.jsx'

// المشاريع المعتادة — تقدر تكتب أي اسم تاني
const PROJECTS = ['موقع السفير', 'رعاية', 'سوشيال', 'مبيعات', 'جرافيك', 'داخلي']

export default function TaskModal({ onClose, defaultAssignee = '' }) {
  const { employees, actions, busy } = useStore()
  const today = new Date()
  const iso = (d) => d.toISOString().slice(0, 10)

  const [title, setTitle] = React.useState('')
  const [assignee, setAssignee] = React.useState(defaultAssignee)
  const [project, setProject] = React.useState('موقع السفير')
  const [priority, setPriority] = React.useState('med')
  const [date, setDate] = React.useState(iso(today))
  const [time, setTime] = React.useState('17:00')
  const [err, setErr] = React.useState('')

  async function submit(e) {
    e.preventDefault()
    if (!title.trim()) {
      setErr('اكتب عنوان المهمة')
      return
    }
    // الميعاد بالتاريخ والوقت المحلي للجهاز
    const due = date && time ? new Date(`${date}T${time}`).toISOString() : null
    const ok = await actions.createTask({
      title: title.trim(),
      assignee: assignee || null,
      project,
      priority,
      due,
    })
    if (ok) onClose()
  }

  return (
    <Modal title="مهمة جديدة" onClose={onClose}>
      <form onSubmit={submit}>
        {err && <div className="err">{err}</div>}

        <div className="field">
          <label>عنوان المهمة</label>
          <input
            autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: مراجعة صفحة الأسعار"
          />
        </div>

        <div className="row2">
          <div className="field">
            <label>الموظف المسؤول</label>
            <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">مش متعينة</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name_ar}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>المشروع</label>
            <select value={project} onChange={(e) => setProject(e.target.value)}>
              {PROJECTS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div className="row2">
          <div className="field">
            <label>الأولوية</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              {Object.entries(PRIORITY).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>التسليم</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="btns">
          <button className="btn p" type="submit" disabled={busy}>
            {busy ? 'بيتحفظ…' : 'ضيف المهمة'}
          </button>
          <button className="btn g" type="button" onClick={onClose}>إلغاء</button>
        </div>
      </form>
    </Modal>
  )
}
