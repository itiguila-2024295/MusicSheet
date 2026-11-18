CREATE VIRTUAL TABLE songs_fts USING fts5(
  song_id UNINDEXED,
  title,
  artist,
  lyrics,
  tokenize = 'unicode61 remove_diacritics 2'
);
--> statement-breakpoint
INSERT INTO songs_fts(song_id, title, artist, lyrics)
SELECT id, title, artist, lyrics FROM songs;
--> statement-breakpoint
CREATE TRIGGER songs_fts_insert AFTER INSERT ON songs BEGIN
  INSERT INTO songs_fts(song_id, title, artist, lyrics)
  VALUES (new.id, new.title, new.artist, new.lyrics);
END;
--> statement-breakpoint
CREATE TRIGGER songs_fts_update AFTER UPDATE OF title, artist, lyrics ON songs BEGIN
  DELETE FROM songs_fts WHERE song_id = old.id;
  INSERT INTO songs_fts(song_id, title, artist, lyrics)
  VALUES (new.id, new.title, new.artist, new.lyrics);
END;
--> statement-breakpoint
CREATE TRIGGER songs_fts_delete AFTER DELETE ON songs BEGIN
  DELETE FROM songs_fts WHERE song_id = old.id;
END;
