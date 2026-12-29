-- +goose Up
CREATE TABLE server_state (
  id INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
  generation BLOB NOT NULL CHECK (length(generation) = 16)
) STRICT;

INSERT INTO server_state (id, generation) VALUES (1, randomblob(16));

-- +goose Down
DROP TABLE server_state;
