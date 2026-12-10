/* ==========================================================================
   المكتب الإيزومتري: كل موظف بيظهر كشخصية في المكان اللي حالته بتحدده
   - الشكل والمقاسات منقولة من تصميم المعاينة اللي كريم وافق عليه
   - الشخصيات بتتحرك بحركة ناعمة (CSS transition) لما الحالة تتغيّر
   ========================================================================== */
import React from 'react'
import { STATUS, ROOM } from './ui.jsx'

/* ---------------- إسقاط إيزومتري: (x, y, z) في الأرض -> نقطة على الشاشة ---------------- */
const S = 25.0            // حجم البلاطة
const K = 0.866 * S       // معامل العرض
const V = 0.5 * S         // معامل العمق
const OX = 400.0          // نقطة البداية أفقياً
const OY = 130.0          // نقطة البداية رأسياً
const W = 22.0            // عرض الأرض
const H = 15.0            // عمق الأرض

const P = (x, y, z = 0) => [OX + (x - y) * K, OY + (x + y) * V - z * S]

// مضلع
function Poly({ pts, fill, stroke = 'none', sw = 0, ...rest }) {
  return (
    <polygon
      points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}
      fill={fill}
      stroke={stroke}
      strokeWidth={sw || undefined}
      {...rest}
    />
  )
}

// صندوق إيزومتري (وش علوي + وشّين قدام) — ده اللي بنبني بيه المكاتب والقاعات
function Box({ x, y, w, d, h, top, left, right, z0 = 0 }) {
  return (
    <>
      <Poly pts={[P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z0 + h), P(x, y + d, z0 + h)]} fill={left} stroke="#D9E2F2" sw={0.8} />
      <Poly pts={[P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z0 + h), P(x + w, y, z0 + h)]} fill={right} stroke="#D9E2F2" sw={0.8} />
      <Poly pts={[P(x, y, z0 + h), P(x + w, y, z0 + h), P(x + w, y + d, z0 + h), P(x, y + d, z0 + h)]} fill={top} stroke="#D9E2F2" sw={0.8} />
    </>
  )
}

/* ---------------- أماكن الجلوس في كل منطقة ----------------
   كل منطقة ليها نقاط، والموظفين بيتوزعوا عليها بالترتيب */
const SLOTS = {
  desk_dev: [[3.0, 3.75], [6.0, 3.75], [3.0, 6.15], [6.0, 6.15]],
  desk_design: [[10.8, 3.75], [13.1, 3.75], [10.8, 6.15], [13.1, 6.15]],
  desk_mkt: [[17.1, 3.75], [19.8, 3.75], [17.1, 6.15], [19.8, 6.15]],
  desk_ops: [[18.6, 12.05], [20.2, 12.05]],
  break: [[3.4, 13.3], [6.2, 13.3], [3.4, 11.4], [6.2, 11.4]],
  meet: [[10.8, 12.7], [12.6, 12.7], [14.3, 12.7], [10.2, 9.4], [12.4, 9.4]],
  out: [[23.6, 16.6], [25.6, 16.6], [24.6, 17.9]],
}

// الموظف فين؟ (الغرفة + القسم لو قاعد على مكتبه)
function zoneOf(emp) {
  // انستنكت بيقعد جنب كريم في مكتب المدير
  if (emp.room === 'desk') return emp.dept === 'ai' ? 'desk_ops' : `desk_${emp.dept === 'ops' ? 'ops' : emp.dept}`
  if (emp.room === 'meet') return 'meet'
  if (emp.room === 'break') return 'break'
  return 'out'
}

/* ---------------- شخصية واحدة ---------------- */
function Person({ emp, at, selected, onSelect, task }) {
  const [x, y] = at
  const [px, py] = P(x, y)
  const color = emp.color
  const st = STATUS[emp.status] || STATUS.out
  const faded = emp.room === 'out'
  const note = emp.room === 'break' ? 'بريك' : emp.room === 'meet' ? 'اجتماع' : faded ? st.label : null

  return (
    <g
      className="person"
      style={{ transform: `translate(${px}px, ${py}px)` }}
      onClick={() => onSelect(emp.id)}
      opacity={faded ? 0.45 : 1}
    >
      {/* ظل أو دايرة اختيار */}
      {selected ? (
        <>
          <ellipse cx="0" cy="1" rx="17" ry="8" fill="#6366F1" opacity=".13" />
          <ellipse cx="0" cy="1" rx="15" ry="7" fill="none" stroke="#4F46E5" strokeWidth="2" strokeDasharray="5 4" />
        </>
      ) : (
        <ellipse cx="0" cy="0" rx="10" ry="4.6" fill="#0F172A" opacity=".10" />
      )}

      {/* الجسم */}
      <rect className="body" x="-8" y="-21" width="16" height="19" rx="6.5" fill={color} />
      <rect x="-8" y="-8" width="16" height="6" rx="3" fill="#0F172A" opacity=".08" />
      {/* الراس والشعر */}
      <circle cx="0" cy="-26" r="6.6" fill="#F1C9A5" />
      <path d="M-6.6 -27.4 a6.6 6.6 0 0 1 13.2 0 z" fill="#2B3245" />
      {/* نقطة الحالة */}
      <circle cx="8.5" cy="-30" r="4.4" fill={st.color} stroke="#fff" strokeWidth="1.6" />

      {/* الاسم + ملاحظة المكان */}
      <text className="pname" x="0" y="13" textAnchor="middle">{emp.name_ar.split(' ')[0]}</text>
      {note && <text className="pnote" x="0" y="23" textAnchor="middle">{note}</text>}

      {/* كارت المهمة فوق الشخص المختار */}
      {selected && (
        <g>
          <rect x="-184" y="-46" width="168" height="40" rx="10" fill="#fff" stroke="#C7D2FE" strokeWidth="1.4" />
          <path d="M-17 -30 l11 8 -11 8 z" fill="#fff" stroke="#C7D2FE" strokeWidth="1.4" />
          <rect x="-24" y="-31" width="9" height="16" fill="#fff" />
          <text className="bname" x="-100" y="-29" textAnchor="middle">{emp.name_ar}</text>
          <text className="btask" x="-100" y="-15" textAnchor="middle">
            {task ? `${task.title} · ${task.progress}%` : ROOM[emp.room]?.note || 'من غير مهمة'}
          </text>
        </g>
      )}
    </g>
  )
}

/* ---------------- المشهد الكامل ---------------- */
export default function OfficeScene({ employees, selectedId, onSelect, taskOf }) {
  // توزيع الموظفين على المناطق: كل منطقة بتاخد الموظفين اللي فيها بالترتيب
  const zones = {}
  const sorted = [...employees].sort((a, b) => a.seat - b.seat)
  for (const e of sorted) {
    const z = zoneOf(e)
    ;(zones[z] = zones[z] || []).push(e)
  }

  // مكاتب ثابتة في المشهد (شكل بس)
  const desks = [
    [1.9, 2.1], [4.9, 2.1], [1.9, 4.5], [4.9, 4.5],
    [9.7, 2.1], [12.0, 2.1], [9.7, 4.5], [12.0, 4.5],
    [16.0, 2.1], [18.7, 2.1], [16.0, 4.5], [18.7, 4.5],
    [17.5, 10.4],
  ]

  const gridLines = []
  for (let i = 2; i < W; i += 2) gridLines.push([P(i, 0), P(i, H)])
  for (let j = 2; j < H; j += 2) gridLines.push([P(0, j), P(W, j)])

  return (
    <svg className="office" viewBox="40 40 880 670" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
      {/* الأرض */}
      <Poly pts={[P(0, H, -0.45), P(W, H, -0.45), P(W, H, 0), P(0, H, 0)]} fill="#D7E0F1" />
      <Poly pts={[P(W, 0, -0.45), P(W, H, -0.45), P(W, H, 0), P(W, 0, 0)]} fill="#C9D4EA" />
      <Poly pts={[P(0, 0), P(W, 0), P(W, H), P(0, H)]} fill="#FAFBFE" stroke="#E3E9F4" sw={1} />

      {/* شبكة الأرض */}
      {gridLines.map(([a, b], i) => (
        <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#EDF1F8" strokeWidth="1" />
      ))}

      {/* مناطق المكاتب */}
      <Poly pts={[P(0.7, 0.7), P(8.3, 0.7), P(8.3, 6.4), P(0.7, 6.4)]} fill="#EEF2FF" />
      <Poly pts={[P(9.0, 0.7), P(14.5, 0.7), P(14.5, 6.4), P(9.0, 6.4)]} fill="#FDF2F8" />
      <Poly pts={[P(15.2, 0.7), P(21.3, 0.7), P(21.3, 6.4), P(15.2, 6.4)]} fill="#ECFDF5" />
      <Poly pts={[P(0.7, 8.6), P(7.3, 8.6), P(7.3, 14.3), P(0.7, 14.3)]} fill="#FFFBEB" />
      <Poly pts={[P(8.6, 8.2), P(14.5, 8.2), P(14.5, 14.3), P(8.6, 14.3)]} fill="#F5F3FF" />
      <Poly pts={[P(15.2, 8.6), P(21.3, 8.6), P(21.3, 14.3), P(15.2, 14.3)]} fill="#EFF6FF" />

      {/* أسامي المناطق */}
      {[
        ['قسم البرمجة', 0.75, 0.95],
        ['قسم التصميم', 9.05, 0.95],
        ['التسويق', 15.25, 0.95],
        ['الاستراحة', 0.75, 8.85],
        ['قاعة الاجتماعات', 8.65, 8.45],
        ['مكتب المدير', 15.25, 8.85],
      ].map(([label, x, y]) => {
        const [lx, ly] = P(x, y)
        const w = label.length * 5.4 + 18
        return (
          <g key={label}>
            <rect x={lx} y={ly - 13} width={w} height="19" rx="6" fill="#fff" opacity=".92" stroke="#E3E9F4" strokeWidth="1" />
            <text className="zlabel" x={lx + w / 2} y={ly} textAnchor="middle">{label}</text>
          </g>
        )
      })}

      {/* الحيطة الخلفية + النوافذ */}
      <Poly pts={[P(0, 0, 2.9), P(W, 0, 2.9), P(W, 0, 0), P(0, 0, 0)]} fill="#1B2A5B" />
      <Poly pts={[P(0, 0, 2.9), P(0, H, 2.9), P(0, H, 0), P(0, 0, 0)]} fill="#233266" />
      <Poly pts={[P(0, 0, 2.9), P(W, 0, 2.9), P(W, 0, 3.05), P(0, 0, 3.05)]} fill="#33447F" />
      <Poly pts={[P(0, 0, 2.9), P(0, H, 2.9), P(0, H, 3.05), P(0, 0, 3.05)]} fill="#3B4D8C" />
      {[1.4, 4.4, 7.4, 10.4, 13.4, 16.4, 19.0].map((wx) => (
        <Poly key={`w${wx}`} pts={[P(wx, 0, 1.35), P(wx + 2.1, 0, 1.35), P(wx + 2.1, 0, 2.35), P(wx, 0, 2.35)]} fill="#6E8AD6" opacity=".45" />
      ))}
      {[1.4, 4.6, 7.8, 11.0].map((wy) => (
        <Poly key={`v${wy}`} pts={[P(0, wy, 1.35), P(0, wy + 2.1, 1.35), P(0, wy + 2.1, 2.35), P(0, wy, 2.35)]} fill="#7C95DC" opacity=".38" />
      ))}
      {/* اسم الشركة على الحيطة */}
      <text className="wallsign" x={P(7.2, 0, 2.35)[0]} y={P(7.2, 0, 2.35)[1]} textAnchor="middle" direction="ltr">K&amp;M</text>

      {/* خارج المقر (المنطقة الرمادية المتقطعة) */}
      <Poly pts={[P(22.6, 15.4), P(27.2, 15.4), P(27.2, 18.2), P(22.6, 18.2)]} fill="#FFFFFF" stroke="#CBD5E1" sw={1.2} strokeDasharray="6 5" opacity=".9" />
      <text className="zlabel" x={P(23.4, 17.4)[0]} y={P(23.4, 17.4)[1] - 46} fill="#94A3B8">خارج المقر</text>

      {/* المكاتب والكراسي والشاشات */}
      {desks.map(([dx, dy], i) => (
        <React.Fragment key={`d${i}`}>
          <Box x={dx} y={dy} w={2.2} d={1.1} h={0.78} top="#FFFFFF" left="#E7EDF8" right="#D6DFF0" />
          <Box x={dx + 0.72} y={dy - 0.95} w={0.8} d={0.75} h={0.42} top="#DFE5F5" left="#C9D2EA" right="#BAC5E2" />
          <Box x={dx + 0.75} y={dy + 0.18} w={0.72} d={0.12} h={0.55} top="#CBD5E1" left="#94A3B8" right="#8FA0B8" z0={0.78} />
        </React.Fragment>
      ))}

      {/* الاستراحة: كنبة وترابيزة */}
      <Box x={1.4} y={12.4} w={2.8} d={1.0} h={0.5} top="#E2E8F6" left="#CBD4E9" right="#BCC7E0" />
      <Box x={1.4} y={11.85} w={2.8} d={0.45} h={0.95} top="#DDE4F4" left="#C6D0E8" right="#B7C2DD" />
      <Box x={5.0} y={12.4} w={1.8} d={1.0} h={0.42} top="#F3E9DC" left="#E8D9C6" right="#DCC9B2" />

      {/* قاعة الاجتماعات: الترابيزة والكراسي */}
      <Box x={9.6} y={10.6} w={4.0} d={1.7} h={0.74} top="#F3F5FE" left="#DCE2F8" right="#CBD4F2" />
      {[10.0, 11.6, 13.2].map((cx) => (
        <Box key={`c${cx}`} x={cx} y={9.9} w={0.8} d={0.7} h={0.42} top="#E4E9F8" left="#CBD4EA" right="#BCC7E0" />
      ))}

      {/* زرع في الأركان */}
      {[[0.35, 7.2], [21.5, 7.4], [0.35, 0.35]].map(([px_, py_], i) => {
        const [gx, gy] = P(px_, py_)
        return (
          <g key={`p${i}`}>
            <Box x={px_} y={py_} w={0.55} d={0.55} h={0.45} top="#F4E3D0" left="#EAD2B8" right="#DCC0A2" />
            <circle cx={gx + 6.9} cy={gy - 14} r="7" fill="#34D399" />
            <circle cx={gx + 0.9} cy={gy - 8} r="6" fill="#10B981" />
            <circle cx={gx + 12.9} cy={gy - 8} r="6" fill="#6EE7B7" />
          </g>
        )
      })}

      {/* الشخصيات — بتتحرك لوحدها لما الحالة أو المكان يتغيّر */}
      {Object.entries(zones).map(([zone, people]) =>
        people.map((emp, i) => {
          const slots = SLOTS[zone] || SLOTS.desk_dev
          return (
            <Person
              key={emp.id}
              emp={emp}
              at={slots[i % slots.length]}
              selected={emp.id === selectedId}
              onSelect={onSelect}
              task={taskOf[emp.id]}
            />
          )
        })
      )}
    </svg>
  )
}
