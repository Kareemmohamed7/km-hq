-- ============================================================================
-- 5) عمل مفتاح جديد لانستنكت (للتدوير لو المفتاح ضاع أو اتسرّب)
-- بيرجّع المفتاح نص صريح مرة واحدة بس، والمخزّن في الجدول hash بس.
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

create or replace function kmhq.agent_token_new(p_label text default 'instinct-hq')
returns text
language plpgsql security definer set search_path = kmhq, public as $$
declare raw text;
begin
  -- المفتاح: kmag_ + 16 بايت عشوائي (37 حرف)
  raw := 'kmag_' || encode(extensions.gen_random_bytes(16), 'hex');
  insert into kmhq.agent_tokens(label, token_hash)
  values (coalesce(nullif(trim(p_label),''),'instinct-hq'), encode(extensions.digest(raw,'sha256'),'hex'));
  return raw;   -- يترجع مرة واحدة، مش بيتخزن صريح في أي مكان
end $$;

-- الدالة دي للأدمن بس (مش مكشوفة للـ API)
revoke all on function kmhq.agent_token_new(text) from public, anon, authenticated;
