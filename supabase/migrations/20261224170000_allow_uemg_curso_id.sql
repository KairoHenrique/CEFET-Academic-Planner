-- Permite cursos UEMG em app_profiles.curso_id (remove CHECK antigo que só listava UFCIMG).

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
