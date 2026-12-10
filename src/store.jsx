/* ==========================================================================
   المخزن المركزي (Context)
   بيحمل: التوكن، بيانات الفريق والمهام والأحداث، وكل الأفعال (تغيير حالة، مهمة...)
   وبيعمل تحديث تلقائي كل 20 ثانية عشان الشاشات تفضل "لايف"
   ========================================================================== */
import React from 'react'
import { api, errorText } from './api.js'

const TOKEN_KEY = 'kmhq.token'
const Ctx = React.createContext(null)

// أي مكوّن عايز يقرا البيانات أو يعمل فعل: useStore()
export const useStore = () => React.useContext(Ctx)

export function StoreProvider({ children }) {
  const [token, setToken] = React.useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [data, setData] = React.useState(null)     // { me, employees, tasks, events }
  const [loading, setLoading] = React.useState(!!localStorage.getItem(TOKEN_KEY))
  const [busy, setBusy] = React.useState(false)     // فيه عملية شغالة دلوقتي
  const [toast, setToast] = React.useState(null)    // { text, error }
  const [query, setQuery] = React.useState('')      // نص البحث في الشريط العلوي

  // رسالة قصيرة تظهر تحت الشاشة
  const say = React.useCallback((text, error = false) => {
    setToast({ text, error })
    window.clearTimeout(say._t)
    say._t = window.setTimeout(() => setToast(null), 3400)
  }, [])

  // خروج من الجلسة (توكن بايظ أو المستخدم داس خروج)
  const clearSession = React.useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
    setData(null)
    setLoading(false)
  }, [])

  // قراءة كل البيانات من السيرفر
  const refresh = React.useCallback(
    async (silent = false) => {
      if (!token) return
      try {
        if (!silent) setLoading(true)
        const next = await api.state(token)
        setData(next)
      } catch (err) {
        if (err.code === 'AUTH') {
          clearSession()
          say('الجلسة انتهت، سجّل الدخول من تاني', true)
        } else if (!silent) {
          say(errorText(err), true)
        }
      } finally {
        setLoading(false)
      }
    },
    [token, clearSession, say]
  )

  // أول تحميل + تحديث تلقائي كل 20 ثانية + تحديث لما ترجع للتاب
  React.useEffect(() => {
    if (!token) return
    refresh()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh(true)
    }, 20000)
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(true) }
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible) }
  }, [token, refresh])

  // تنفيذ فعل: بنقفل الزرار، بننادي السيرفر، وبنحدّث البيانات
  const run = React.useCallback(
    async (fn, successText) => {
      setBusy(true)
      try {
        await fn()
        await refresh(true)
        if (successText) say(successText)
        return true
      } catch (err) {
        say(errorText(err), true)
        return false
      } finally {
        setBusy(false)
      }
    },
    [refresh, say]
  )

  /* ---------------- الأفعال ---------------- */
  const actions = React.useMemo(
    () => ({
      // تسجيل الدخول
      async login(email, password) {
        setBusy(true)
        try {
          const res = await api.login(email, password)
          localStorage.setItem(TOKEN_KEY, res.token)
          setToken(res.token)
          setLoading(true)
          return { ok: true }
        } catch (err) {
          return { ok: false, message: errorText(err) }
        } finally {
          setBusy(false)
        }
      },

      // خروج
      async logout() {
        try { await api.logout(token) } catch { /* حتى لو فشل، بنخرج محلياً */ }
        clearSession()
      },

      // تغيير حالة موظف (الأدمن لأي حد، والموظف لنفسه)
      setStatus: (empId, status, room = null) =>
        run(() => api.setStatus(token, empId, status, room), 'الحالة اتغيّرت'),

      // تحريك موظف مكان في المكتب
      moveTo: (empId, room) => {
        const status = room === 'break' ? 'break' : room === 'out' ? 'out' : 'working'
        return run(() => api.setStatus(token, empId, status, room), 'الموظف اتحرّك')
      },

      // رد على سؤال مستني
      answerWaiting: (id, answer) => run(() => api.answerWaiting(token, id, answer), 'الرد وصل لانستنكت'),

      // مهمة جديدة
      createTask: (task) => run(() => api.createTask(token, task), 'المهمة اتضافت'),

      // تحريك مهمة بين الأعمدة
      moveTask: (taskId, status, progress = null) =>
        run(() => api.moveTask(token, taskId, status, progress)),

      // تغيير نسبة الإنجاز
      setProgress: (taskId, progress) =>
        run(() => api.moveTask(token, taskId, null, progress)),

      // إسناد مهمة لموظف
      assignTask: (taskId, empId) => run(() => api.assignTask(token, taskId, empId), 'المهمة اتسندت'),

      // حذف مهمة
      deleteTask: (taskId) => run(() => api.deleteTask(token, taskId), 'المهمة اتحذفت'),

      // إضافة موظف
      addEmployee: (emp) => run(() => api.addEmployee(token, emp), 'الموظف اتضاف'),

      // كلمة سر جديدة لموظف — بترجع الباسورد للأدمن مرة واحدة
      async setPassword(empId) {
        setBusy(true)
        try {
          const res = await api.setPassword(token, empId)
          await refresh(true)
          return { ok: true, email: res.email, password: res.password }
        } catch (err) {
          say(errorText(err), true)
          return { ok: false, message: errorText(err) }
        } finally {
          setBusy(false)
        }
      },
    }),
    [token, run, refresh, clearSession, say]
  )

  /* ---------------- حسابات مشتقة من البيانات ---------------- */
  const derived = React.useMemo(() => {
    const rawEmployees = data?.employees || []
    const tasks = data?.tasks || []
    const events = data?.events || []
    const waiting = data?.waiting || []            // أسئلة انستنكت المستنية رد
    const waitingDone = data?.waiting_done || []   // اللي اتجاوب عليها

    // انستنكت: بيبان "شغال" طول ما فيه مهمة شغّال عليها فعلاً
    const agentIds = new Set(rawEmployees.filter((e) => e.is_agent).map((e) => e.id))
    const agentBusy = tasks.some((t) => agentIds.has(t.assignee_id) && (t.status === 'doing' || t.status === 'review'))
    const employees = rawEmployees.map((e) => (e.is_agent && agentBusy ? { ...e, status: 'working' } : e))
    const byId = Object.fromEntries(employees.map((e) => [e.id, e]))

    // المهمة الشغال عليها كل موظف (أول مهمة doing وبعدها review)
    const taskOf = {}
    for (const t of tasks) {
      if (!t.assignee_id) continue
      if (t.status === 'doing' && !taskOf[t.assignee_id]) taskOf[t.assignee_id] = t
    }
    for (const t of tasks) {
      if (!t.assignee_id) continue
      if (t.status === 'review' && !taskOf[t.assignee_id]) taskOf[t.assignee_id] = t
    }

    // عدد الموظفين في كل حالة
    const statusCount = { working: 0, break: 0, out: 0, leave: 0 }
    for (const e of employees) statusCount[e.status] = (statusCount[e.status] || 0) + 1

    // عدد المهام في كل عمود
    const colCount = { todo: 0, doing: 0, review: 0, done: 0 }
    for (const t of tasks) colCount[t.status] = (colCount[t.status] || 0) + 1

    return { employees, tasks, events, byId, taskOf, statusCount, colCount, waiting, waitingDone }
  }, [data])

  const value = {
    token,
    me: data?.me || null,
    ...derived,
    loading,
    busy,
    toast,
    query,
    setQuery,
    actions,
    refresh,
    say,
    isOwner: !!data?.me?.is_owner,
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
