-- ============================================================================
-- K&M HQ - بيانات البداية (الفريق + مهام اليوم + سجل النشاط)
-- نفس الفريق اللي في التصميم اللي كريم وافق عليه، بس كبيانات حقيقية في الداتابيز
-- ============================================================================

-- 1) الفريق: 12 موظف (كريم صاحب الشركة والأدمن)
insert into kmhq.employees
  (name_ar, name_en, role_ar, role_en, dept, initials, color, email, is_owner, status, room, seat, checkin_at, pw_hash)
values
  ('كريم محمد',   'Kareem Mohamed',  'مدير الشركة',    'Founder',   'ops',    'ك', '#4F46E5', 'kareem@kmhq.app',  true,  'working', 'desk',   0, current_date + interval '8 hours',    kmhq.hash_pw('__OWNER_PW__')),
  ('محمود سيد',   'Mahmoud Sayed',   'باك إند',        'Backend',   'dev',    'م', '#0EA5E9', 'mahmoud@kmhq.app', false, 'working', 'desk',   1, current_date + interval '8.25 hours', null),
  ('أحمد فتحي',   'Ahmed Fathy',     'فرونت إند',      'Frontend',  'dev',    'أ', '#8B5CF6', 'ahmed@kmhq.app',   false, 'break',   'break',  2, current_date + interval '8.66 hours', null),
  ('يوسف إبراهيم','Youssef Ibrahim', 'باك إند',        'Backend',   'dev',    'ي', '#14B8A6', 'youssef@kmhq.app', false, 'working', 'desk',   3, current_date + interval '8.16 hours', null),
  ('نور الدين',   'Nour Eldin',      'اختبار',         'QA',        'dev',    'ن', '#F97316', 'nour@kmhq.app',    false, 'working', 'desk',   4, current_date + interval '8.41 hours', null),
  ('سارة عبد الله','Sara Abdullah',  'تصميم واجهات',   'UI/UX',     'design', 'س', '#EC4899', 'sara@kmhq.app',    false, 'working', 'desk',   5, current_date + interval '8.08 hours', null),
  ('هبة مصطفى',   'Heba Mostafa',    'جرافيك',         'Graphic',   'design', 'ه', '#64748B', 'heba@kmhq.app',    false, 'out',     'out',    6, null, null),
  ('عمر خالد',    'Omar Khaled',     'مونتاج',         'Video',     'design', 'ع', '#F43F5E', 'omar@kmhq.app',    false, 'working', 'desk',   7, current_date + interval '8.33 hours', null),
  ('مريم حسن',    'Mariam Hassan',   'سوشيال ميديا',   'Social',    'mkt',    'م', '#22C55E', 'mariam@kmhq.app',  false, 'working', 'desk',   8, current_date + interval '8.13 hours', null),
  ('دينا سمير',   'Dina Samir',      'محتوى وكتابة',   'Copy',      'mkt',    'د', '#A855F7', 'dina@kmhq.app',    false, 'break',   'break',  9, current_date + interval '9 hours',    null),
  ('طارق منصور',  'Tarek Mansour',   'مبيعات',         'Sales',     'mkt',    'ط', '#0891B2', 'tarek@kmhq.app',   false, 'working', 'desk',  10, current_date + interval '8.03 hours', null),
  ('سلمى فؤاد',   'Salma Fouad',     'تسويق',          'Marketing', 'mkt',    'س', '#3B82F6', 'salma@kmhq.app',   false, 'leave',   'out',   11, null, null)
on conflict (email) do nothing;

-- 2) المهام: 3 مطلوب عملها + 4 شغال عليها + 2 مراجعة + 15 خلصت = 24
--    (نفس توزيع التصميم، و"خلصت" موزّعة على آخر 7 أيام عشان الشارت يبان حقيقي)
insert into kmhq.tasks (title, project, priority, status, progress, assignee_id, due_at, created_at, done_at, created_by)
select v.title, v.project, v.priority, v.status, v.progress,
       (select id from kmhq.employees where name_ar = v.who),
       v.due, v.created, v.done_at,
       (select id from kmhq.employees where is_owner limit 1)
from (values
  -- مطلوب عملها
  ('كتابة كوبي صفحة الهبوط',        'موقع السفير', 'high', 'todo',   0,  'دينا سمير',    current_date + interval '15 hours', current_date + interval '9 hours',  null::timestamptz),
  ('تجهيز عرض سعر لعميل النخبة',    'مبيعات',      'med',  'todo',   0,  'طارق منصور',   current_date + interval '16.5 hours', current_date + interval '10 hours', null),
  ('مراجعة تصميم تطبيق رعاية',      'رعاية',       'high', 'todo',   0,  'سارة عبد الله',current_date + interval '17 hours', current_date + interval '10.5 hours', null),
  -- شغال عليها
  ('API صفحة الطلبات',              'موقع السفير', 'high', 'doing',  70, 'محمود سيد',    current_date + interval '17 hours', current_date + interval '8 hours',  null),
  ('تصميم صفحة الأسعار',            'موقع السفير', 'high', 'doing',  45, 'سارة عبد الله',current_date + interval '18 hours', current_date + interval '9.5 hours', null),
  ('ريلز حملة السفير',              'سوشيال',      'med',  'doing',  60, 'عمر خالد',     current_date + interval '19 hours', current_date + interval '9 hours',  null),
  ('خطة محتوى ديسمبر',              'سوشيال',      'low',  'doing',  30, 'مريم حسن',     current_date + interval '26 hours', current_date + interval '10 hours', null),
  -- مراجعة
  ('تقرير أداء الأسبوع',            'داخلي',       'med',  'review', 90, 'نور الدين',    current_date + interval '14 hours', current_date + interval '8 hours',  null),
  ('بانر عرض الشتاء',               'جرافيك',      'high', 'review', 85, 'هبة مصطفى',    current_date - interval '1 day' + interval '17 hours', current_date - interval '1 day' + interval '9 hours', null),
  -- خلصت (النهاردة)
  ('رفع موقع السفير على السيرفر',   'موقع السفير', 'high', 'done',  100, 'يوسف إبراهيم', current_date + interval '13 hours', current_date + interval '7 hours', current_date + interval '11.33 hours'),
  ('إعلان وظيفة مونتير',            'سوشيال',      'med',  'done',  100, 'مريم حسن',     current_date + interval '12 hours', current_date + interval '8 hours', current_date + interval '10.75 hours'),
  ('تعديل لوجو السفير',             'جرافيك',      'high', 'done',  100, 'سارة عبد الله',current_date + interval '12 hours', current_date + interval '8 hours', current_date + interval '9.83 hours'),
  -- خلصت (أمس)
  ('مراجعة كود صفحة الطلبات',       'موقع السفير', 'med',  'done',  100, 'محمود سيد',    current_date + interval '12 hours', current_date - interval '1 day' + interval '9 hours', current_date - interval '1 day' + interval '12 hours'),
  ('اختبار رفع الصور',              'رعاية',       'med',  'done',  100, 'نور الدين',    current_date + interval '14 hours', current_date - interval '1 day' + interval '9 hours', current_date - interval '1 day' + interval '13 hours'),
  -- خلصت (قبل يومين)
  ('تصميم بانر صفحة الهبوط',        'موقع السفير', 'med',  'done',  100, 'هبة مصطفى',    current_date + interval '15 hours', current_date - interval '2 days' + interval '9 hours', current_date - interval '2 days' + interval '14 hours'),
  ('تجهيز بروفايل الشركة',          'داخلي',       'low',  'done',  100, 'دينا سمير',    current_date + interval '16 hours', current_date - interval '2 days' + interval '9 hours', current_date - interval '2 days' + interval '15 hours'),
  -- خلصت (قبل 3 أيام)
  ('رد على عميل النخبة',            'مبيعات',      'high', 'done',  100, 'طارق منصور',   current_date + interval '13 hours', current_date - interval '3 days' + interval '9 hours', current_date - interval '3 days' + interval '12 hours'),
  ('تحديث نسخة السيرفر',            'داخلي',       'med',  'done',  100, 'يوسف إبراهيم', current_date + interval '17 hours', current_date - interval '3 days' + interval '9 hours', current_date - interval '3 days' + interval '16 hours'),
  -- خلصت (قبل 4 أيام)
  ('كتابة سكربت ريلز رعاية',        'رعاية',       'med',  'done',  100, 'عمر خالد',     current_date + interval '18 hours', current_date - interval '4 days' + interval '9 hours', current_date - interval '4 days' + interval '17 hours'),
  ('تحليل أرقام الحملة',            'سوشيال',      'med',  'done',  100, 'مريم حسن',     current_date + interval '16 hours', current_date - interval '4 days' + interval '9 hours', current_date - interval '4 days' + interval '15 hours'),
  -- خلصت (قبل 5 أيام)
  ('تصميم أيقونات التطبيق',         'رعاية',       'high', 'done',  100, 'سارة عبد الله',current_date + interval '15 hours', current_date - interval '5 days' + interval '9 hours', current_date - interval '5 days' + interval '14 hours'),
  ('تجهيز عرض تقديمي للعميل',       'مبيعات',      'high', 'done',  100, 'كريم محمد',    current_date + interval '12 hours', current_date - interval '5 days' + interval '9 hours', current_date - interval '5 days' + interval '11 hours'),
  -- خلصت (قبل 6 أيام)
  ('مراجعة خطة ديسمبر',             'داخلي',       'med',  'done',  100, 'كريم محمد',    current_date + interval '14 hours', current_date - interval '6 days' + interval '9 hours', current_date - interval '6 days' + interval '13 hours'),
  ('اختبار تسجيل الدخول',           'رعاية',       'high', 'done',  100, 'نور الدين',    current_date + interval '15 hours', current_date - interval '6 days' + interval '9 hours', current_date - interval '6 days' + interval '14 hours')
) as v(title, project, priority, status, progress, who, due, created, done_at)
where not exists (select 1 from kmhq.tasks);

-- 3) سجل النشاط: آخر الحركة اللي بتظهر في نظرة عامة
insert into kmhq.events (at, employee_id, kind, body_ar)
select v.at, (select id from kmhq.employees where name_ar = v.who), v.kind, v.body
from (values
  (now() - interval '12 minutes', 'يوسف إبراهيم', 'move',   'يوسف إبراهيم سلّم "رفع موقع السفير على السيرفر"'),
  (now() - interval '28 minutes', 'مريم حسن',     'move',   'مريم حسن خلّصت "إعلان وظيفة مونتير"'),
  (now() - interval '45 minutes', 'أحمد فتحي',    'status', 'أحمد فتحي راح بريك'),
  (now() - interval '70 minutes', 'سارة عبد الله','move',   'سارة عبد الله خلّصت "تعديل لوجو السفير"'),
  (now() - interval '95 minutes', 'كريم محمد',    'task',   'كريم محمد كلّف محمود سيد بمهمة: API صفحة الطلبات'),
  (now() - interval '2 hours',    'نور الدين',    'move',   'نور الدين نقل "تقرير أداء الأسبوع" لـ مراجعة'),
  (now() - interval '3 hours',    'دينا سمير',    'status', 'دينا سمير راح بريك'),
  (now() - interval '4 hours',    'طارق منصور',   'move',   'طارق منصور نقل "عرض سعر عميل النخبة" لـ مطلوب عملها')
) as v(at, who, kind, body)
where not exists (select 1 from kmhq.events);
