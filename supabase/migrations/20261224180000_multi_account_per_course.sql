-- Isolamento real de contas por (cpf, curso_id) e (lower(email), curso_id).
-- Também garante o CHECK de app_profiles.curso_id aceitando UEMG (idempotente).

DO $$
DECLARE
  constraint_rec RECORD;
BEGIN
  FOR constraint_rec IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'app_profiles'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) LIKE '%curso_id%'
  LOOP
    EXECUTE format('ALTER TABLE public.app_profiles DROP CONSTRAINT %I', constraint_rec.conname);
  END LOOP;
END $$;

ALTER TABLE public.app_profiles
  ADD CONSTRAINT app_profiles_curso_id_check CHECK (
    curso_id IN (
      'eng-computacao',
      'eng-mecatronica',
      'design-moda',
      'uemg-eng-computacao'
    )
  );

DROP INDEX IF EXISTS public.idx_app_profiles_cpf;
DROP INDEX IF EXISTS public.idx_app_profiles_email_lower;

CREATE UNIQUE INDEX IF NOT EXISTS idx_app_profiles_cpf_curso
  ON public.app_profiles (cpf, curso_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_app_profiles_email_curso_lower
  ON public.app_profiles (lower(email), curso_id);

CREATE INDEX IF NOT EXISTS idx_app_profiles_cpf_lookup
  ON public.app_profiles (cpf);
