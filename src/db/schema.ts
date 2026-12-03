import { pgTable, text, timestamp, boolean, serial, integer } from 'drizzle-orm/pg-core';

export const subscribers = pgTable('subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(), // UNIQUE constraint for duplicate prevention
  subscribedAt: timestamp('subscribed_at').defaultNow().notNull(),
  confirmed: boolean('confirmed').notNull().default(false),
  confirmationSentAt: timestamp('confirmation_sent_at'),
  confirmationToken: text('confirmation_token'), // legacy column; new code stores hashes below
  status: text('status').notNull().default('pending'), // 'pending' | 'confirmed' | 'unsubscribed'
  confirmationTokenHash: text('confirmation_token_hash'),
  unsubscribeTokenHash: text('unsubscribe_token_hash'),
  confirmedAt: timestamp('confirmed_at'),
  unsubscribedAt: timestamp('unsubscribed_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const NewsletterIssueStatus = {
  DRAFT: 'draft',
  PREVIEW_SENT: 'preview_sent',
  APPROVED: 'approved',
  SENT: 'sent',
  FAILED: 'failed',
} as const;

export type NewsletterIssueStatusType =
  typeof NewsletterIssueStatus[keyof typeof NewsletterIssueStatus];

export const newsletterIssues = pgTable('newsletter_issues', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  subject: text('subject').notNull(),
  html: text('html').notNull(),
  status: text('status').notNull().default(NewsletterIssueStatus.DRAFT),
  articleSlugs: text('article_slugs').array(),
  previewTokenHash: text('preview_token_hash'),
  approvalTokenHash: text('approval_token_hash'),
  approvedAt: timestamp('approved_at'),
  sentAt: timestamp('sent_at'),
  resendBroadcastId: text('resend_broadcast_id'),
  recipientCount: integer('recipient_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Article status enum values (Postgres doesn't have native enum in Drizzle, use text with constraint)
export const ArticleStatus = {
  DRAFT: 'draft',
  PUBLISHED: 'published'
} as const;

export type ArticleStatusType = typeof ArticleStatus[keyof typeof ArticleStatus];

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull(), // URL-safe identifier (uniqueness enforced by partial index)
  date: timestamp('date').notNull(), // Publication date
  tags: text('tags').array(), // PostgreSQL array type for tags
  excerpt: text('excerpt'), // Short description for article cards
  body: text('body').notNull(), // Full Markdown content
  image: text('image'), // Optional image URL for portfolio cards
  series: text('series'), // Optional series name
  series_order: integer('series_order'), // Position within the series
  status: text('status').notNull().default(ArticleStatus.DRAFT), // 'draft' | 'published'
  deleted_at: timestamp('deleted_at'), // Soft delete (NULL = visible, non-NULL = hidden)
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull(),
});
