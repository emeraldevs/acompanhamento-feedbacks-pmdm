CREATE TABLE IF NOT EXISTS relatorios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  autor TEXT NOT NULL CHECK (length(trim(autor)) BETWEEN 1 AND 120),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  periodo TEXT NOT NULL,
  total_feedbacks INTEGER NOT NULL CHECK (total_feedbacks >= 0),
  nota_media TEXT NOT NULL,
  lidos INTEGER NOT NULL CHECK (lidos >= 0),
  nao_lidos INTEGER NOT NULL CHECK (nao_lidos >= 0),
  conteudo TEXT NOT NULL CHECK (length(conteudo) <= 100000),
  CHECK (lidos + nao_lidos = total_feedbacks)
);

CREATE INDEX IF NOT EXISTS idx_relatorios_created_at
  ON relatorios (created_at DESC);
