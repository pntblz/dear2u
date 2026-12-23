CREATE TABLE cards (
  code       TEXT PRIMARY KEY,
  design     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Every way to open a card: its random code, plus the custom link name if the sender chose one.
CREATE TABLE names (
  name TEXT PRIMARY KEY,
  code TEXT NOT NULL REFERENCES cards(code)
);
