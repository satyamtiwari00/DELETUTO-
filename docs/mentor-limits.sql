CREATE TABLE mentor_limits (bucket TEXT PRIMARY KEY, window_id INTEGER NOT NULL, hits INTEGER NOT NULL); CREATE INDEX mentor_expiry ON mentor_limits(window_id);
