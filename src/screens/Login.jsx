/* ==========================================================================
   شاشة تسجيل الدخول: كل موظف بيدخل بإيميله وكلمة السر بتاعته
   ========================================================================== */
import React from 'react'
import { useStore } from '../store.jsx'
import { Brand } from '../Shell.jsx'
import { Icon } from '../ui.jsx'

export default function Login() {
  const { actions, busy } = useStore()
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [err, setErr] = React.useState('')
  const [show, setShow] = React.useState(false)

  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (!email.trim() || !password) {
      setErr('اكتب الإيميل وكلمة السر')
      return
    }
    const res = await actions.login(email.trim(), password)
    if (!res.ok) setErr(res.message)
  }

  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <div className="brand-mark" style={{ width: 44, height: 44 }}>
            <span className="brand-mono" dir="ltr">K&amp;M</span>
          </div>
          <div>
            <div className="brand-name" dir="ltr" style={{ fontSize: 17 }}>K&amp;M</div>
            <div className="brand-sub">SOFTWARE &amp; DIGITAL MEDIA</div>
          </div>
        </div>

        <div className="login-title">ادخل على المقر</div>
        <div className="login-sub">بإيميل الشغل وكلمة السر اللي الأدمن عملك</div>

        {err && <div className="err">{err}</div>}

        <div className="field">
          <label htmlFor="email">الإيميل</label>
          <input
            id="email" type="email" inputMode="email" autoComplete="username" dir="ltr"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@kmhq.app"
          />
        </div>

        <div className="field">
          <label htmlFor="password">كلمة السر</label>
          <div style={{ position: 'relative' }}>
            <input
              id="password" type={show ? 'text' : 'password'} autoComplete="current-password" dir="ltr"
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••"
              style={{ paddingInlineEnd: 40 }}
            />
            <button
              type="button" onClick={() => setShow(!show)} aria-label="إظهار كلمة السر"
              style={{ position: 'absolute', insetInlineEnd: 10, top: 11, color: '#94A3B8' }}
            >
              <Icon name={show ? 'x' : 'lock'} size={16} />
            </button>
          </div>
        </div>

        <button className="btn p" type="submit" disabled={busy} style={{ width: '100%', marginTop: 6 }}>
          {busy ? 'بيدخل…' : 'دخول'}
        </button>

        <div className="login-foot">
          نسيت كلمة السر؟ كلّم كريم وهو يعملك واحدة جديدة من شاشة الفريق.
        </div>
      </form>
    </div>
  )
}
