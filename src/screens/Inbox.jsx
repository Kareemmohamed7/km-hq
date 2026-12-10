/* ==========================================================================
   منتظر ردك: كل سؤال أو قرار من انستنكت مستني رد كريم
   الرد بيحصل من هنا في خطوة واحدة: دوس على الاختيار، أو اكتب وابعت
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Icon, Modal } from '../ui.jsx'
import { sinceText, fmtTime, fmtDate } from '../format.js'

/* ---------------- كارت سؤال واحد ---------------- */
function WaitingCard({ item, busy, onAnswer }) {
  const [text, setText] = React.useState('')

  // الرد: إما بضغطة على اختيار، أو بالنص اللي كتبه
  const send = (value) => {
    const v = (value || '').trim()
    if (!v) return
    onAnswer(item, v)
  }

  return (
    <div className="wcard">
      <div className="whead">
        <span className="wsrc">
          <span className="av av-sm av-agent" style={{ width: 22, height: 22, fontSize: 8 }}>AI</span>
          انستنكت بيسأل
        </span>
        <span className="mini">{sinceText(item.created_at)}</span>
      </div>

      <div className="wq">{item.title}</div>
      {item.context && <div className="wctx">{item.context}</div>}

      {/* اختيارات: ضغطة واحدة وبس */}
      {item.kind === 'choice' && Array.isArray(item.options) && item.options.length > 0 && (
        <div className="wopts">
          {item.options.map((o) => (
            <button key={o} className="wopt" disabled={busy} onClick={() => send(o)}>
              {o}
            </button>
          ))}
        </div>
      )}

      {/* أو اكتب ردك بنفسك */}
      <div className="wreply">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') send(text) }}
          placeholder={item.kind === 'choice' ? 'أو اكتب ردك بكلامك…' : 'اكتب ردك هنا…'}
          aria-label="ردك"
        />
        <button className="btn p" style={{ flex: '0 0 auto', padding: '10px 18px' }} disabled={busy || !text.trim()} onClick={() => send(text)}>
          ابعت
        </button>
      </div>
    </div>
  )
}

export default function Inbox() {
  const { waiting = [], waitingDone = [], actions, busy } = useStore()
  const [showDone, setShowDone] = React.useState(false)

  // الرد: بنبعت للسيرفر، والشاشة بتتحدّث لوحدها
  const answer = (item, value) => actions.answerWaiting(item.id, value)

  return (
    <div className="stack">
      {/* ملخص */}
      <div className="card pad" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="av av-agent" style={{ width: 42, height: 42, fontSize: 13 }}>AI</span>
        <div className="grow">
          <div className="card-title">
            {waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'سؤال' : 'أسئلة'} مستنية ردك` : 'مفيش حاجة مستنية ردك'}
          </div>
          <div className="card-note" style={{ marginTop: 3 }}>
            {waiting.length
              ? 'دوس على الاختيار على طول، أو اكتب ردك وابعته — انستنكت بيستلمه فوراً.'
              : 'كل اللي سألته عليك اتجاوب عليه. أي سؤال جديد هيظهر هنا.'}
          </div>
        </div>
      </div>

      {/* الأسئلة المفتوحة */}
      {waiting.map((item) => (
        <WaitingCard key={item.id} item={item} busy={busy} onAnswer={answer} />
      ))}

      {/* اللي اتجاوب */}
      {waitingDone.length > 0 && (
        <div className="card pad">
          <button
            className="whead"
            style={{ width: '100%', cursor: 'pointer' }}
            onClick={() => setShowDone(!showDone)}
          >
            <span className="card-title">اتجاوب عليها ({waitingDone.length})</span>
            <span className="mini">{showDone ? 'اقفل' : 'اعرض'}</span>
          </button>
          {showDone && waitingDone.map((d) => (
            <div className="row" key={d.id}>
              <span className="dot" style={{ background: '#10B981' }} />
              <div className="grow">
                <div className="nm ell">{d.title}</div>
                <div className="sm">ردك: {d.answer} · {fmtTime(d.answered_at)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
