/* ==========================================================================
   الإعدادات: حسابك، تثبيت التطبيق، وخروج
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Avatar, Icon, DEPT } from '../ui.jsx'
import { api, errorText } from '../api.js'

export default function Settings() {
  const { me, employees, isOwner, actions, say } = useStore()
  const [oldPw, setOldPw] = React.useState('')
  const [newPw, setNewPw] = React.useState('')
  const [busy, setBusy] = React.useState(false)

  async function changePassword(e) {
    e.preventDefault()
    if (newPw.length < 6) {
      say('كلمة السر الجديدة قصيرة، خليها 6 حروف على الأقل', true)
      return
    }
    setBusy(true)
    try {
      await api.changePassword(localStorage.getItem('kmhq.token'), oldPw, newPw)
      say('كلمة السر اتغيّرت')
      setOldPw(''); setNewPw('')
    } catch (err) {
      say(errorText(err), true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cols">
      <div className="stack">
        {/* حسابي */}
        <div className="card pad">
          <div className="emp-head">
            <Avatar emp={me} />
            <div className="grow">
              <div className="emp-name">{me?.name_ar}</div>
              <div className="emp-role">{me?.role_ar} · {DEPT[me?.dept]?.label}</div>
            </div>
            {isOwner && <span className="chip up">أدمن</span>}
          </div>

          <div className="stat-grid">
            <div className="stat"><div className="k">الإيميل</div><div className="v" style={{ fontSize: 12, direction: 'ltr', textAlign: 'left' }}>{me?.email}</div></div>
            <div className="stat"><div className="k">الفريق</div><div className="v">{employees.length}</div></div>
          </div>
        </div>

        {/* تغيير كلمة السر */}
        <div className="card pad">
          <div className="card-title" style={{ marginBottom: 12 }}>غيّر كلمة السر</div>
          <form onSubmit={changePassword}>
            <div className="row2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field">
                <label>كلمة السر الحالية</label>
                <input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} dir="ltr" placeholder="••••••••" />
              </div>
              <div className="field">
                <label>كلمة السر الجديدة</label>
                <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} dir="ltr" placeholder="••••••••" />
              </div>
            </div>
            <button className="btn p" type="submit" disabled={busy} style={{ maxWidth: 200 }}>
              {busy ? 'بيتغيّر…' : 'حفظ'}
            </button>
          </form>
        </div>
      </div>

      <div className="stack">
        {/* تثبيت التطبيق */}
        <div className="card pad">
          <div className="card-title" style={{ marginBottom: 10 }}>ثبّت التطبيق</div>
          <div className="row">
            <span className="av av-sm" style={{ background: '#EEF2FF', color: '#4F46E5' }}><Icon name="bld" size={14} /></span>
            <div className="grow">
              <div className="nm">على اللابتوب (ويندوز)</div>
              <div className="sm">افتح الموقع في Chrome ← زرار التثبيت في شريط العنوان ← تثبيت</div>
            </div>
          </div>
          <div className="row">
            <span className="av av-sm" style={{ background: '#ECFDF5', color: '#059669' }}><Icon name="person" size={14} /></span>
            <div className="grow">
              <div className="nm">على الأندرويد</div>
              <div className="sm">من Chrome ← القائمة (⋮) ← إضافة إلى الشاشة الرئيسية</div>
            </div>
          </div>
          <div className="hint">بعد التثبيت بيفتح في نافذة لوحده زي أي برنامج، ومحتاج نت أول مرة بس.</div>
        </div>

        {/* خروج */}
        <div className="card pad">
          <div className="card-title" style={{ marginBottom: 10 }}>الجلسة</div>
          <div className="sm" style={{ marginBottom: 12 }}>لو قافل الجهاز أو داخل من موبايل تاني، سجّل خروج من هنا.</div>
          <button className="btn g" onClick={actions.logout} style={{ display: 'inline-flex', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="logout" size={15} /> خروج
          </button>
        </div>

        {/* عن التطبيق */}
        <div className="card pad">
          <div className="card-title" style={{ marginBottom: 6 }}>عن التطبيق</div>
          <div className="sm" style={{ lineHeight: 1.9 }}>
            K&amp;M — المقر الافتراضي · الإصدار 1.0<br />
            البيانات محفوظة على Supabase، والموقع على Vercel.
          </div>
        </div>
      </div>
    </div>
  )
}
