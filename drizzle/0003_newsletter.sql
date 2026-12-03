-- Newsletter: double opt-in, unsubscribe, issue records.
-- Additive migration; safe to run after the pre-refresh backup.

ALTER TABLE subscribers ALTER COLUMN confirmed SET DEFAULT false;

ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending';
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS confirmation_token_hash text;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS unsubscribe_token_hash text;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS confirmed_at timestamp;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS unsubscribed_at timestamp;
ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS updated_at timestamp NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS subscribers_email_lower_unique
  ON subscribers (lower(email));

CREATE TABLE IF NOT EXISTS newsletter_issues (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  subject text NOT NULL,
  html text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  article_slugs text[],
  preview_token_hash text,
  approval_token_hash text,
  approved_at timestamp,
  sent_at timestamp,
  resend_broadcast_id text,
  recipient_count integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);