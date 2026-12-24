-- Multi-instituição (UFCIMG + UEMG) e marcação manual de disciplinas já concluídas no histórico
ALTER TABLE app_profiles
  ADD COLUMN IF NOT EXISTS instituicao_id TEXT NOT NULL DEFAULT 'ufcimg-div';

UPDATE app_profiles
SET instituicao_id = 'uemg-div'
WHERE curso_id LIKE 'uemg-%' AND instituicao_id = 'ufcimg-div';

ALTER TABLE historico
  ADD COLUMN IF NOT EXISTS manual INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_historico_user_curso_disciplina
  ON historico (user_id, curso_id, LOWER(disciplina_id));
