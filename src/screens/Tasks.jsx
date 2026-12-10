/* ==========================================================================
   مهام اليوم: بورد بأربع أعمدة (مطلوب عملها / شغال عليها / مراجعة / خلصت)
   بتقدر تسحب الكارت بالماوس، أو تستخدم أسهم النقل
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Avatar, Bar, Icon, PriorityTag, COLUMNS, COLUMN_INDEX, PRIORITY } from '../ui.jsx'
import { dueText, isLate } from '../format.js'
import TaskModal from './TaskModal.jsx'

/* ---------------- كارت مهمة ---------------- */
function TaskCard({ task, who, canMove, busy, onMove, onDragStart, onDelete, isOwner }) {
  const idx = COLUMN_INDEX[task.status]
  return (
    <div
      className="tcard"
      draggable={canMove}
      onDragStart={(e) => onDragStart(e, task.id)}
    >
      <div className="tt">{task.title}</div>

      <div className="tags">
        <PriorityTag priority={task.priority} />
        <span className="tag pr">{task.project}</span>
      </div>

      {task.status !== 'todo' && task.status !== 'done' && (
        <div style={{ marginTop: 8 }}><Bar value={task.progress} /></div>
      )}

      <div className="meta">
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Avatar emp={who} small dot={false} />
          <span className="mini">{who ? who.name_ar : 'مش متعينة'}</span>
        </div>
        <span className={`due ${isLate(task.due_at) && task.status !== 'done' ? 'late' : ''}`}>
          <Icon name="clock" size={11} />
          {dueText(task.due_at)}
        </span>
      </div>

      {canMove && (
        <div className="mvbtns">
          <button className="mv" disabled={busy || idx === 0} onClick={() => onMove(task, COLUMNS[idx - 1]?.key)} title="رجّع">
            <Icon name="right" size={12} />
          </button>
          <button className="mv" disabled={busy || idx === 3} onClick={() => onMove(task, COLUMNS[idx + 1]?.key)} title="قدّم">
            <Icon name="left" size={12} />
          </button>
          {isOwner && (
            <button className="mv" style={{ marginInlineStart: 'auto' }} disabled={busy} onClick={() => onDelete(task)} title="حذف">
              <Icon name="x" size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default function Tasks() {
  const { tasks, byId, me, isOwner, actions, busy, query, colCount } = useStore()
  const [adding, setAdding] = React.useState(false)
  const [dragOver, setDragOver] = React.useState(null)

  const q = query.trim()
  const visible = q
    ? tasks.filter((t) => t.title.includes(q) || (t.project || '').includes(q) || (byId[t.assignee_id]?.name_ar || '').includes(q))
    : tasks

  const total = tasks.length
  const done = colCount.done
  const pct = total ? Math.round((done / total) * 100) : 0
  const late = tasks.filter((t) => t.status !== 'done' && isLate(t.due_at)).length

  // مين يقدر يحرك المهمة: الأدمن أي مهمة، والموظف مهامه هو
  const canMove = (t) => isOwner || t.assignee_id === me?.id

  // تحريك مهمة من كارت
  const move = (task, status) => {
    if (!status) return
    actions.moveTask(task.id, status)
  }

  // سحب وإفلات
  function onDragStart(e, id) {
    e.dataTransfer.setData('text/plain', id)
    e.dataTransfer.effectAllowed = 'move'
  }
  function onDrop(e, status) {
    e.preventDefault()
    setDragOver(null)
    const id = e.dataTransfer.getData('text/plain')
    const t = tasks.find((x) => x.id === id)
    if (t && canMove(t) && t.status !== status) actions.moveTask(t.id, status)
  }

  async function del(task) {
    if (window.confirm(`تحذف مهمة "${task.title}"؟`)) actions.deleteTask(task.id)
  }

  return (
    <>
      {/* ملخص اليوم */}
      <div className="card pad" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div className="grow" style={{ minWidth: 220 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div className="nm">خلصت {done} من {total} مهمة النهاردة</div>
            <span className={`chip ${pct >= 50 ? 'up' : 'n'}`}>{pct}%</span>
          </div>
          <Bar value={pct} height={9} style={{ marginTop: 9 }} />
          <div style={{ display: 'flex', gap: 16, marginTop: 9 }} className="mini">
            <span>فاضل {total - done}</span>
            <span style={{ color: late ? '#DC2626' : undefined }}>متأخرة {late}</span>
            <span>مستنية مراجعة {colCount.review}</span>
          </div>
        </div>
        {isOwner && (
          <button className="newbtn" onClick={() => setAdding(true)}>
            <Icon name="plus" size={13} /> مهمة جديدة
          </button>
        )}
      </div>

      {/* الأعمدة */}
      <div className="kb">
        {COLUMNS.map((col) => {
          const items = visible.filter((t) => t.status === col.key)
          return (
            <div
              key={col.key}
              className={`kcol ${dragOver === col.key ? 'over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(col.key) }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => onDrop(e, col.key)}
            >
              <div className="khead">
                <div className="t">
                  <span className="dot" style={{ background: col.color }} />
                  {col.label}
                </div>
                <span className="c">{items.length}</span>
              </div>

              {items.map((t) => (
                <TaskCard
                  key={t.id}
                  task={t}
                  who={byId[t.assignee_id]}
                  canMove={canMove(t)}
                  busy={busy}
                  isOwner={isOwner}
                  onMove={move}
                  onDragStart={onDragStart}
                  onDelete={del}
                />
              ))}

              {items.length === 0 && <div className="mini" style={{ textAlign: 'center', padding: '18px 0' }}>فاضي</div>}
            </div>
          )
        })}
      </div>

      {adding && <TaskModal onClose={() => setAdding(false)} />}
    </>
  )
}
