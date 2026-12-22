-- Append-only history: every save adds a revision. Nothing is overwritten.
CREATE TABLE IF NOT EXISTS demo_state_revisions (
  rev INTEGER PRIMARY KEY AUTOINCREMENT,
  data TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
