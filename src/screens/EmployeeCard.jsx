/* ==========================================================================
   كارت الموظف: بيظهر في المقر وفي المكتب
   فيه حالته، مكانه، المهمة الشغال عليها، وأزرار التحريك
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Avatar, StatusChip, Bar, Icon, PriorityTag, STATUS, STATUS_ORDER, ROOM, ROOM_ORDER, DEPT } from '../ui.jsx'
import { fmtTime, dueText, isLate } from '../format.js'

export default function EmployeeCard({ empId, onNewTask }) {
  const { byId, taskOf, tasks, me, isOwner, actions, busy, waiting } = useStore()
  const emp = byId[empId]
  if (!emp) return null

  // انستنكت: حالته ومكانه بيتحددوا من مهامه، مش بأزرار
  const isAgent = !!emp.is_agent

  // مين يقدر يغيّر: الأدمن لأي حد، والموظف لنفسه بس — وانستنكت محدش يغيّره
  const canEdit = !isAgent && (isOwner || me?.id === emp.id)

  // مهام الموظف المفتوحة
  const myTasks = tasks.filter((t) => t.assignee_id === emp.id && t.status !== 'done')
  const current = taskOf[emp.id]

  return (
    <div className="card pad">
      <div className="emp-head">
        <Avatar emp={emp} />
        <div className="grow">
          <div className="emp-name">{emp.name_ar}</div>
          <div className="emp-role">
            {emp.role_ar} <em>{emp.role_en}</em>
          </div>
        </div>
        <StatusChip status={emp.status} />
      </div>

      {/* الحالة: 4 أزرار */}
      <div style={{ marginTop: 14 }}>
        <div className="mini" style={{ marginBottom: 8 }}>
          حالته دلوقتي {isAgent && <span style={{ opacity: .7 }}>· بتتحدد من مهامه لوحده</span>}
        </div>
        <div className="movegrid">
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              className={`movechip ${emp.status === s ? 'on' : ''}`}
              disabled={!canEdit || busy}
              onClick={() => actions.setStatus(emp.id, s)}
            >
              <span className="dot" style={{ background: STATUS[s].color, marginInlineEnd: 5 }} />
              {STATUS[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* المكان */}
      <div style={{ marginTop: 12 }}>
        <div className="mini" style={{ marginBottom: 8 }}>
          حرّكه فين؟ {isAgent && <span style={{ opacity: .7 }}>· مكانه ثابت في مكتب المدير</span>}
        </div>
        <div className="movegrid">
          {ROOM_ORDER.map((r) => (
            <button
              key={r}
              className={`movechip ${emp.room === r ? 'on' : ''}`}
              disabled={!canEdit || busy}
              onClick={() => actions.moveTo(emp.id, r)}
            >
              {ROOM[r].label}
            </button>
          ))}
        </div>
      </div>

      {/* المهمة الحالية */}
      <div className="taskbox">
        <div className="k">شغال على إيه دلوقتي</div>
        <div className="v">{current ? current.title : 'مفيش مهمة مفتوحة'}</div>
        {current && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 9 }}>
              <span className="mini">التقدم</span>
              <span className="mini" style={{ fontWeight: 700, color: '#4F46E5' }}>{current.progress}%</span>
            </div>
            <Bar value={current.progress} style={{ marginTop: 6 }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, gap: 8 }}>
              <span className="mini">{dueText(current.due_at)}</span>
              <PriorityTag priority={current.priority} />
            </div>
          </>
        )}
      </div>

      {/* أرقام سريعة */}
      <div className="stat-grid">
        <div className="stat">
          <div className="k">مكانه دلوقتي</div>
          <div className="v" style={{ fontSize: 12.5 }}>{ROOM[emp.room].label}</div>
        </div>
        {/* انستنكت مالوش "دخل المكتب"؛ الأنسب: الأسئلة اللي مستنية رد كريم */}
        {isAgent ? (
          <div className="stat">
            <div className="k">أسئلة مستنية ردك</div>
            <div className="v">{waiting.length}</div>
          </div>
        ) : (
          <div className="stat">
            <div className="k">دخل المكتب</div>
            <div className="v">{emp.checkin_at ? fmtTime(emp.checkin_at) : '—'}</div>
          </div>
        )}
        <div className="stat">
          <div className="k">مهام مفتوحة</div>
          <div className="v">{myTasks.length}</div>
        </div>
        <div className="stat">
          <div className="k">القسم</div>
          <div className="v" style={{ fontSize: 12.5 }}>{DEPT[emp.dept]?.label || emp.dept}</div>
        </div>
      </div>

      {isOwner && (
        <div className="btns">
          <button className="btn p" onClick={() => onNewTask?.(emp.id)}>كلّفه بمهمة</button>
        </div>
      )}

      {isAgent && <div className="hint">انستنكت بيبان "شغال" طول ما فيه مهمة مفتوحة، وبيقعد في مكتب المدير جانب كريم — مفيش تحكم يدوي.</div>}
      {!canEdit && !isAgent && <div className="hint">تقدر تغيّر حالتك أنت بس. لو محتاج حاجة كلّم كريم.</div>}
    </div>
  )
}
