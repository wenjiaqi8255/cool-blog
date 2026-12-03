-- Series metadata for multi-part article sets.
ALTER TABLE articles ADD COLUMN IF NOT EXISTS series text;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS series_order integer;
CREATE INDEX IF NOT EXISTS articles_series_order_idx ON articles (series, series_order);