-- Виконується контейнером PostgreSQL один раз — при першому запуску з порожнім томом.
CREATE TABLE IF NOT EXISTS links (
    code        VARCHAR(32)  PRIMARY KEY,                 -- коротка частина посилання (або власний alias)
    url         TEXT         NOT NULL,                    -- оригінальне посилання
    clicks      BIGINT       NOT NULL DEFAULT 0 CHECK (clicks >= 0),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Для списку посилань, відсортованого від новіших до старіших
CREATE INDEX IF NOT EXISTS links_created_at_idx ON links (created_at DESC);
