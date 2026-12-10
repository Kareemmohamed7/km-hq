/* ==========================================================================
   المقر الافتراضي: خريطة المكتب بالقاعات، وكل موظف في مكانه الحقيقي
   الضغط على أي حد بيفتح كارت الموظف على اليمين
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Avatar, Icon, StatusChip, ROOM, DEPT } from '../ui.jsx'
import EmployeeCard from './EmployeeCard.jsx'
import TaskModal from './TaskModal.jsx'

/* ---------------- كارت صغير لموظف على مكتبه ---------------- */
function Desk({ emp, task, selected, onClick }) {
  return (
    <button className={`desk ${selected ? 'sel' : ''}`} onClick={onClick}>
      <Avatar emp={emp} />
      <span className="nm">{emp.name_ar}</span>
      {task ? <span className="tk">{task.title}</span> : <span className="tk">{ROOM[emp.room].note}</span>}
    </button>
  )
}

/* ---------------- قاعة ---------------- */
function Room({ area, label, en, people, taskOf, sel, onSelect, foot, children }) {
  return (
    <div className="room" style={{ gridArea: area }}>
      <div className="room-label">
        {label} {en && <em>{en}</em>}
      </div>
      {children || (
        <div className="desks">
          {people.map((p) => (
            <Desk
              key={p.id}
              emp={p}
              task={taskOf[p.id]}
              selected={sel === p.id}
              onClick={() => onSelect(p.id)}
            />
          ))}
          {people.length === 0 && <span className="room-foot">مفيش حد هنا دلوقتي</span>}
        </div>
      )}
      {foot && <div className="room-foot">{foot}</div>}
    </div>
  )
}

export default function HQ() {
  const { employees, byId, taskOf, statusCount, me } = useStore()
  const [sel, setSel] = React.useState(me?.id || null)
  const [assignTo, setAssignTo] = React.useState(null)

  // توزيع الموظفين على القاعات حسب القسم والمكان
  const atDesk = (dept) => employees.filter((e) => e.dept === dept && e.room === 'desk')
  const inRoom = (room) => employees.filter((e) => e.room === room)
  // مكتب المدير: كريم + انستنكت (مساعده)
  const managerDesks = employees.filter((e) => (e.dept === 'ops' || e.is_agent) && e.room === 'desk')
  const outside = employees.filter((e) => e.room === 'out')

  return (
    <>
      {/* شريط الحالة السريع */}
      <div className="plan-strip">
        <span className="pchip"><span className="dot" style={{ background: '#10B981' }} />{statusCount.working} شغالين</span>
        <span className="pchip"><span className="dot" style={{ background: '#F59E0B' }} />{statusCount.break} في الاستراحة</span>
        <span className="pchip"><span className="dot" style={{ background: '#94A3B8' }} />{statusCount.out} مش موجود</span>
        <span className="pchip"><span className="dot" style={{ background: '#3B82F6' }} />{statusCount.leave} أجازة</span>
        <span className="pchip" style={{ marginInlineStart: 'auto', background: '#0F172A', borderColor: '#0F172A', color: '#fff' }}>
          <span className="dot" style={{ background: '#22D3EE' }} />مكتب حي
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 336px', gap: 16, alignItems: 'start' }} className="hq-grid">
        {/* الخريطة */}
        <div className="plan">
          <div className="rooms">
            <Room area="dev" label="قاعة البرمجة" en="DEV" people={atDesk('dev')} taskOf={taskOf} sel={sel} onSelect={setSel} />
            <Room area="design" label="قاعة التصميم" en="DESIGN" people={atDesk('design')} taskOf={taskOf} sel={sel} onSelect={setSel} />
            <Room area="manager" label="مكتب المدير" en="OWNER" people={managerDesks} taskOf={taskOf} sel={sel} onSelect={setSel} />
            <Room area="mkt" label="قاعة التسويق" en="MARKETING" people={atDesk('mkt')} taskOf={taskOf} sel={sel} onSelect={setSel} />
            <Room area="meet" label="قاعة الاجتماعات" en="MEETING">
              <div className="meet">
                <div className="table">
                  {inRoom('meet').length ? 'اجتماع شغال' : 'فاضية دلوقتي'}
                </div>
                <div className="desks">
                  {inRoom('meet').map((p) => (
                    <Desk key={p.id} emp={p} task={taskOf[p.id]} selected={sel === p.id} onClick={() => setSel(p.id)} />
                  ))}
                </div>
              </div>
            </Room>
            <Room area="break" label="الاستراحة" en="BREAK" people={inRoom('break')} taskOf={taskOf} sel={sel} onSelect={setSel} />
          </div>
        </div>

        {/* كارت الموظف أو ملخص */}
        <div className="stack">
          {sel && byId[sel] ? (
            <EmployeeCard empId={sel} onNewTask={(id) => setAssignTo(id)} />
          ) : (
            <div className="card pad">
              <div className="card-title" style={{ marginBottom: 4 }}>المكتب دلوقتي</div>
              <div className="mini" style={{ marginBottom: 12 }}>{employees.length} موظف · دوس على أي حد تشوف حالته</div>
              {employees.slice(0, 8).map((e) => (
                <div className="row" key={e.id} style={{ cursor: 'pointer' }} onClick={() => setSel(e.id)}>
                  <Avatar emp={e} small />
                  <div className="grow">
                    <div className="nm">{e.name_ar}</div>
                    <div className="sm">{ROOM[e.room].note}</div>
                  </div>
                  <StatusChip status={e.status} />
                </div>
              ))}
            </div>
          )}

          {/* اللي بره المقر */}
          <div className="card pad">
            <div className="card-title" style={{ marginBottom: 10 }}>بره المقر</div>
            {outside.length === 0 && <div className="sm">كل الفريق جوه.</div>}
            {outside.map((e) => (
              <div className="row" key={e.id} style={{ cursor: 'pointer' }} onClick={() => setSel(e.id)}>
                <Avatar emp={e} small />
                <div className="grow">
                  <div className="nm">{e.name_ar}</div>
                  <div className="sm">{DEPT[e.dept]?.label}</div>
                </div>
                <StatusChip status={e.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {assignTo && <TaskModal defaultAssignee={assignTo} onClose={() => setAssignTo(null)} />}
    </>
  )
}
