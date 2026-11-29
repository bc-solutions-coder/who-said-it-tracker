-- Full-text search over quote text and context.
-- Self-contained (stores its own copy) and keyed by quote id rather than
-- rowid, since implicit rowids on quotes are not stable across VACUUM.
CREATE VIRTUAL TABLE `quotes_fts` USING fts5(
  quote_id UNINDEXED,
  text,
  context,
  tokenize = 'unicode61 remove_diacritics 2'
);
--> statement-breakpoint
INSERT INTO `quotes_fts` (quote_id, text, context)
  SELECT id, text, coalesce(context, '') FROM `quotes`;
--> statement-breakpoint
CREATE TRIGGER `quotes_fts_ai` AFTER INSERT ON `quotes` BEGIN
  INSERT INTO `quotes_fts` (quote_id, text, context)
    VALUES (new.id, new.text, coalesce(new.context, ''));
END;
--> statement-breakpoint
CREATE TRIGGER `quotes_fts_au` AFTER UPDATE OF text, context ON `quotes` BEGIN
  DELETE FROM `quotes_fts` WHERE quote_id = old.id;
  INSERT INTO `quotes_fts` (quote_id, text, context)
    VALUES (new.id, new.text, coalesce(new.context, ''));
END;
--> statement-breakpoint
CREATE TRIGGER `quotes_fts_ad` AFTER DELETE ON `quotes` BEGIN
  DELETE FROM `quotes_fts` WHERE quote_id = old.id;
END;
