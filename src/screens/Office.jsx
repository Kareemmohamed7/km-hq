/* ==========================================================================
   المكتب بشخصيات: مشهد إيزومتري بيتحرك مع الحالة الحقيقية للموظفين
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Icon } from '../ui.jsx'
import OfficeScene from '../office.jsx'
import EmployeeCard from './EmployeeCard.jsx'
import TaskModal from './TaskModal.jsx'
import { sinceText } from '../format.js'

export default function Office() {
  const { employees, taskOf, me, statusCount, events } = useStore()
  const [sel, setSel] = React.useState(me?.id || null)
  const [assignTo, setAssignTo] = React.useState(null)

  return (
    <>
      <div className="plan-strip">
        <span className="pchip"><span className="dot" style={{ background: '#10B981' }} />{statusCount.working} شغالين</span>
        <span className="pchip"><span className="dot" style={{ background: '#F59E0B' }} />{statusCount.break} في الاستراحة</span>
        <span className="pchip"><span className="dot" style={{ background: '#94A3B8' }} />{statusCount.out} مش موجود</span>
        <span className="pchip"><span className="dot" style={{ background: '#3B82F6' }} />{statusCount.leave} أجازة</span>
        <span className="pchip" style={{ marginInlineStart: 'auto' }}>
          <Icon name="wifi" size={13} />لايف
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 336px', gap: 16, alignItems: 'start' }} className="hq-grid">
        {/* المشهد */}
        <div className="card officeroom" style={{ minHeight: 420 }}>
          <OfficeScene
            employees={employees}
            selectedId={sel}
            onSelect={setSel}
            taskOf={taskOf}
          />
        </div>

        {/* الكارت + آخر حركة */}
        <div className="stack">
          {sel ? (
            <EmployeeCard empId={sel} onNewTask={(id) => setAssignTo(id)} />
          ) : (
            <div className="card pad">
              <div className="card-title" style={{ marginBottom: 8 }}>دوس على أي شخصية</div>
              <div className="sm">هتلاقي حالتها ومهمتها، وتقدر تحرّكها من مكان لمكان.</div>
            </div>
          )}

          <div className="card pad">
            <div className="card-title" style={{ marginBottom: 10 }}>آخر حركة في المكتب</div>
            <div className="tl">
              {events.slice(0, 4).map((ev) => (
                <div className="it done" key={ev.id}>
                  <div className="t">{ev.body_ar}</div>
                  <div className="tm">{sinceText(ev.at)}</div>
                </div>
              ))}
              {events.length === 0 && <div className="sm">مفيش حركة لسه.</div>}
            </div>
            <div className="hint">الشخصية بتمشي لوحدها أول ما حالة الموظف تتغيّر — من غير ما تعمل حاجة.</div>
          </div>
        </div>
      </div>

      {assignTo && <TaskModal defaultAssignee={assignTo} onClose={() => setAssignTo(null)} />}
    </>
  )
}
