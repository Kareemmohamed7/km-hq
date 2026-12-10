/* ==========================================================================
   الاتصال بقاعدة البيانات
   التطبيق بيتكلم مع Supabase عن طريق دوال RPC بس (مفيش وصول مباشر للجداول)
   ========================================================================== */

// عنوان المشروع والمفتاح العام (المفتاح ده آمن إنه يبان، هو مفتاح الواجهة)
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://miaqhxmgclxiomurxomo.supabase.co'

export const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_LFyBtU1ZYSyu09g5fnrK-w_jTXo9zAE'

// خطأ جاي من السيرفر ومعاه كود (زي AUTH أو OWNER_ONLY) عشان نترجمه للعربي
export class ApiError extends Error {
  constructor(code, status) {
    super(code)
    this.code = code
    this.status = status
  }
}

// ترجمة أكواد الأخطاء اللي بترجع من الدوال في الداتابيز
export const ERROR_TEXT = {
  AUTH: 'الجلسة انتهت، سجّل الدخول من جديد',
  BAD_CREDENTIALS: 'الإيميل أو كلمة السر غلط',
  OWNER_ONLY: 'الحاجة دي لصاحب الشركة بس',
  FORBIDDEN: 'مش مسموح لك تعمل ده',
  BAD_STATUS: 'الحالة غير معروفة',
  BAD_TITLE: 'اكتب عنوان للمهمة',
  BAD_NAME: 'اكتب اسم الموظف',
  NOT_FOUND: 'الحاجة دي مش موجودة',
  WEAK_PASSWORD: 'كلمة السر قصيرة، خليها 6 حروف على الأقل',
  NETWORK: 'مفيش اتصال بالإنترنت، جرّب تاني',
}

// تحويل أي خطأ لنص عربي مفهوم
export function errorText(err) {
  if (!err) return ''
  if (err instanceof ApiError && ERROR_TEXT[err.code]) return ERROR_TEXT[err.code]
  return err.message || ERROR_TEXT.NETWORK
}

// استدعاء دالة RPC واحدة — دي الطريقة الوحيدة للكلام مع الداتابيز
export async function rpc(name, args = {}) {
  let res
  try {
    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
      body: JSON.stringify(args),
    })
  } catch {
    throw new ApiError('NETWORK', 0)
  }

  const raw = await res.text()
  let data = null
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    data = null
  }

  if (!res.ok) {
    // PostgREST بيرجّع رسالة الخطأ في message
    const code = (data && data.message ? String(data.message) : 'NETWORK').trim()
    throw new ApiError(code, res.status)
  }
  return data
}

/* ---------- دوال التطبيق (كل واحدة بتنادي دالة في الداتابيز) ---------- */
export const api = {
  login: (email, password) => rpc('km_login', { p_email: email, p_password: password }),
  state: (token) => rpc('km_state', { p_token: token }),
  setStatus: (token, employeeId, status, room = null) =>
    rpc('km_set_status', { p_token: token, p_employee: employeeId, p_status: status, p_room: room }),
  // رد كريم على سؤال مستني (من شاشة منتظر ردك)
  answerWaiting: (token, id, answer) =>
    rpc('km_answer_waiting', { p_token: token, p_id: id, p_answer: answer }),
  createTask: (token, task) =>
    rpc('km_create_task', {
      p_token: token,
      p_title: task.title,
      p_assignee: task.assignee || null,
      p_project: task.project || 'داخلي',
      p_priority: task.priority || 'med',
      p_due: task.due || null,
    }),
  moveTask: (token, taskId, status, progress = null) =>
    rpc('km_move_task', { p_token: token, p_task: taskId, p_status: status, p_progress: progress }),
  assignTask: (token, taskId, employeeId) =>
    rpc('km_assign_task', { p_token: token, p_task: taskId, p_assignee: employeeId }),
  deleteTask: (token, taskId) => rpc('km_delete_task', { p_token: token, p_task: taskId }),
  addEmployee: (token, emp) =>
    rpc('km_add_employee', {
      p_token: token,
      p_name_ar: emp.nameAr,
      p_name_en: emp.nameEn || emp.nameAr,
      p_role_ar: emp.roleAr,
      p_role_en: emp.roleEn || '',
      p_dept: emp.dept || 'dev',
      p_color: emp.color || '#4F46E5',
    }),
  setPassword: (token, employeeId) =>
    rpc('km_set_password', { p_token: token, p_employee: employeeId }),
  changePassword: (token, oldPw, newPw) =>
    rpc('km_change_password', { p_token: token, p_old: oldPw, p_new: newPw }),
  logout: (token) => rpc('km_logout', { p_token: token }),
}
