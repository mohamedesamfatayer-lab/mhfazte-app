-- ══════════════════════════════════════════════════════════════
-- صلاحيات برنامج المكتبة + سد ثغرة "أي مستخدم يجعل نفسه مديراً"
-- يُشغَّل مرة واحدة في Supabase → SQL Editor
-- الدخول مفتوح لأي حساب جوجل، لكن بيانات المكتبة لا يراها إلا:
--   مدير المنصة (is_admin) أو من منحه المدير صلاحية مشروع "maktaba"
-- ══════════════════════════════════════════════════════════════

-- 1) دوال مساعدة (SECURITY DEFINER حتى لا تتأثر بسياسات الجداول)
CREATE OR REPLACE FUNCTION public.is_platform_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM platform_users WHERE id = auth.uid() AND is_admin = true);
$$;

CREATE OR REPLACE FUNCTION public.can_use_project(p_slug text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_platform_admin()
      OR EXISTS (SELECT 1 FROM platform_permissions
                 WHERE user_id = auth.uid() AND project_slug = p_slug);
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin()     FROM public, anon;
REVOKE ALL ON FUNCTION public.can_use_project(text)   FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin()   TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_use_project(text) TO authenticated;

-- 2) لا أحد يغيّر is_admin إلا مدير (أول مستخدم فقط يصبح مديراً تلقائياً)
CREATE OR REPLACE FUNCTION public.guard_platform_admin() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.is_admin AND EXISTS (SELECT 1 FROM platform_users) THEN
      NEW.is_admin := false;
    END IF;
  ELSIF NEW.is_admin IS DISTINCT FROM OLD.is_admin
        AND auth.uid() IS NOT NULL AND NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'only an admin can change admin status';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS guard_platform_admin ON platform_users;
CREATE TRIGGER guard_platform_admin BEFORE INSERT OR UPDATE ON platform_users
  FOR EACH ROW EXECUTE FUNCTION public.guard_platform_admin();

-- 3) جداول المكتبة: بدل "shared" (أي مستخدم) → من له صلاحية maktaba فقط
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['maktaba_settings','maktaba_categories','maktaba_products',
    'maktaba_customers','maktaba_suppliers','maktaba_invoices','maktaba_invoice_items','maktaba_expenses']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "shared" ON %I', t);
    EXECUTE format('DROP POLICY IF EXISTS "maktaba access" ON %I', t);
    EXECUTE format('CREATE POLICY "maktaba access" ON %I FOR ALL TO authenticated
                    USING (public.can_use_project(''maktaba''))
                    WITH CHECK (public.can_use_project(''maktaba''))', t);
  END LOOP;
END $$;

-- 4) فحص: من المدير ومن له صلاحية المكتبة
SELECT u.email, u.is_admin,
       EXISTS (SELECT 1 FROM platform_permissions p
               WHERE p.user_id = u.id AND p.project_slug = 'maktaba') AS has_maktaba
FROM platform_users u ORDER BY u.created_at;

-- ══════════════════════════════════════════════════════════════
-- للتراجع (يرجع الوضع القديم: أي مستخدم مسجل يرى المكتبة):
-- DO $$ DECLARE t text; BEGIN
--   FOREACH t IN ARRAY ARRAY['maktaba_settings','maktaba_categories','maktaba_products',
--     'maktaba_customers','maktaba_suppliers','maktaba_invoices','maktaba_invoice_items','maktaba_expenses']
--   LOOP
--     EXECUTE format('DROP POLICY IF EXISTS "maktaba access" ON %I', t);
--     EXECUTE format('CREATE POLICY "shared" ON %I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
--   END LOOP; END $$;
-- DROP TRIGGER IF EXISTS guard_platform_admin ON platform_users;
-- ══════════════════════════════════════════════════════════════
